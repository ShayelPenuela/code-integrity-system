from flask import Flask
from db import get_connection
from dotenv import load_dotenv


load_dotenv()
app = Flask(__name__)

@app.route("/test-db")
def test_db():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM Teacher")
    count = cursor.fetchone()[0]
    return {"teacher_count": count}

@app.route("/")
def home():
    return "Backend is running"


if __name__ == "__main__":
    app.run()