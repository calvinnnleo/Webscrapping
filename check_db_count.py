import os
from sqlalchemy import create_engine, text

# Local DB connection string from previous sessions
db_url = "postgresql://postgres:6969@localhost:5432/webscrap"
try:
    engine = create_engine(db_url)
    with engine.connect() as conn:
        print("--- Total Articles ---")
        res = conn.execute(text("SELECT COUNT(*) FROM articles"))
        print(f"Total: {res.scalar()}")
        
        print("\n--- Articles by Source ---")
        res = conn.execute(text("SELECT source_name, COUNT(*) FROM articles GROUP BY source_name ORDER BY count DESC"))
        for row in res.fetchall():
            print(f"{row[0]}: {row[1]}")
except Exception as e:
    print(f"Error connecting using password 6969: {e}")
    # Try alternate password
    db_url = "postgresql://postgres:12345@localhost:5432/webscrap"
    try:
        engine = create_engine(db_url)
        with engine.connect() as conn:
            print("--- Total Articles ---")
            res = conn.execute(text("SELECT COUNT(*) FROM articles"))
            print(f"Total: {res.scalar()}")
            
            print("\n--- Articles by Source ---")
            res = conn.execute(text("SELECT source_name, COUNT(*) FROM articles GROUP BY source_name ORDER BY count DESC"))
            for row in res.fetchall():
                print(f"{row[0]}: {row[1]}")
    except Exception as e2:
         print(f"Error connecting using password 12345: {e2}")
