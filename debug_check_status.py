from scraper.llm.db import get_session
from sqlalchemy import text

session = get_session()
ids = [498, 473, 463, 453]
# simple loop to avoid sql binding issues in quick debug script
for aid in ids:
    query = text(f"SELECT id, summary_status, summary_json FROM articles WHERE id = {aid}")
    result = session.execute(query)
    row = result.fetchone()
    if row:
        status = row[1]
        summary_start = str(row[2])[:50] if row[2] else "None"
        print(f"ID: {row[0]}, Status: {status}, Summary: {summary_start}...")
    else:
        print(f"ID: {aid} not found")
