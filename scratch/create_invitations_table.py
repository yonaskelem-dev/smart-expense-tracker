import sys
import os

backend_path = r"c:\Users\yonas\OneDrive\Desktop\smart-expense-tracker\backend"
if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

from app.database import engine, Base
import app.models

print("Creating database tables if not existing...")
Base.metadata.create_all(bind=engine)
print("Table creation complete!")

from sqlalchemy import text
with engine.connect() as conn:
    tables = conn.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'")).fetchall()
    print("Tables in DB:", [t[0] for t in tables])
