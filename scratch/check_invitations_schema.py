import sys
backend_path = r"c:\Users\yonas\OneDrive\Desktop\smart-expense-tracker\backend"
sys.path.insert(0, backend_path)

from app.database import engine
from sqlalchemy import text, inspect

insp = inspect(engine)
if "group_invitations" in insp.get_table_names():
    cols = insp.get_columns("group_invitations")
    print("Columns in group_invitations:", [c["name"] for c in cols])
else:
    print("group_invitations table does not exist")
