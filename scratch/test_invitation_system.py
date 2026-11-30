import sys
backend_path = r"c:\Users\yonas\OneDrive\Desktop\smart-expense-tracker\backend"
sys.path.insert(0, backend_path)

from app.core.email_validator import validate_legitimate_email

# 1. Test unit email validation
print("=== TESTING EMAIL VALIDATION LOGIC ===")
assert validate_legitimate_email("user@gmail.com")[0] is True, "user@gmail.com should be valid"
assert validate_legitimate_email("john.doe@company.org")[0] is True, "john.doe@company.org should be valid"
assert validate_legitimate_email("student@university.edu")[0] is True, "student@university.edu should be valid"

v_123, msg_123 = validate_legitimate_email("user@123.com")
assert v_123 is False, f"user@123.com should be rejected, got: {msg_123}"
print(f"✓ Rejected user@123.com: {msg_123}")

v_rand, msg_rand = validate_legitimate_email("user@abc.xyzrandom")
assert v_rand is False, f"user@abc.xyzrandom should be rejected, got: {msg_rand}"
print(f"✓ Rejected user@abc.xyzrandom: {msg_rand}")

print("All email validation test cases passed!")
