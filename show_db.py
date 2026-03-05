import sys
import json
from datetime import datetime
from sqlalchemy import create_engine, inspect, text

def json_serial(obj):
    if isinstance(obj, datetime):
        return obj.isoformat()
    raise TypeError(f"Type {type(obj)} not serializable")

engine = create_engine('postgresql://postgres:12345@localhost:5432/webscrap')
inspector = inspect(engine)

data = {}
for table_name in inspector.get_table_names():
    with engine.connect() as conn:
        count = conn.execute(text(f'SELECT count(*) FROM {table_name}')).scalar()
        
        # Get up to 3 rows
        rows_proxy = conn.execute(text(f'SELECT * FROM {table_name} LIMIT 3'))
        rows = [dict(mapping) for mapping in [row._mapping for row in rows_proxy]]
        
        data[table_name] = {
            'total_rows': count,
            'columns': [col['name'] for col in inspector.get_columns(table_name)],
            'sample_data': rows
        }

print(json.dumps(data, indent=2, default=json_serial))
