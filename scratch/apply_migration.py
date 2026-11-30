import sys
import os

backend_path = r"c:\Users\yonas\OneDrive\Desktop\smart-expense-tracker\backend"
sys.path.insert(0, backend_path)

from alembic.config import Config
from alembic import command
from app.database import engine
from sqlalchemy import inspect

ini_path = os.path.join(backend_path, "alembic.ini")
cfg = Config(ini_path)
cfg.set_main_option("script_location", os.path.join(backend_path, "alembic"))

print("Running Alembic upgrade head...")
command.upgrade(cfg, "head")
print("Upgrade complete!")

insp = inspect(engine)
cols = insp.get_columns("group_invitations")
print("Verified group_invitations columns:", [c["name"] for c in cols])
