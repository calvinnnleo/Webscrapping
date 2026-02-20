import psycopg2

# Example connection to PostgreSQL (DBeaver can connect to the same DB)
def get_connection():
    conn = psycopg2.connect(
        dbname="your_db_name",
        user="your_db_user",
        password="your_db_password",
        host="localhost",  # or your DB host
        port=5432           # default PostgreSQL port
    )
    return conn

if __name__ == "__main__":
    try:
        conn = get_connection()
        print("Connection successful!")
        conn.close()
    except Exception as e:
        print(f"Connection failed: {e}")

# To use with DBeaver: simply use the same credentials in DBeaver's PostgreSQL connection dialog.
