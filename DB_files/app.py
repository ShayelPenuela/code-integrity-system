from flask import Flask
from db import get_connection
from dotenv import load_dotenv


load_dotenv()
app = Flask(__name__)


@app.route("/")
def home():
    return "Backend is running"

@app.route("/test-db")
def test_db():
    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "INSERT INTO [dbo].[Teacher] (id, email, password_hash) VALUES (?, ?, ?)",
            ("2" "teacher2232@example.com", "hash2422")
        )
        conn.commit()
        return {"message": "Query succeeded"}
    except Exception as e:
        conn.rollback()
        return {"error": str(e)}, 500
    finally:
        cursor.close()
        conn.close()


if __name__ == "__main__":
    app.run()