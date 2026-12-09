import smtplib
import os
from dotenv import load_dotenv

load_dotenv()

email = os.getenv("SMTP_EMAIL")
password = os.getenv("SMTP_PASSWORD")

print(f"Trying with: {email}")

try:
    with smtplib.SMTP('smtp.gmail.com', 587) as server:
        server.starttls()
        server.login(email, password)
        print("✅ Login Successful! Port 587 works.")
except Exception as e:
    print(f"❌ Port 587 Failed: {e}")