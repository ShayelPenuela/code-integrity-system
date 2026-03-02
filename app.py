from flask import Flask
from db import get_connection
from dotenv import load_dotenv


load_dotenv()
app = Flask(__name__)

@app.route("/")
def home():
    conn = get_connection()
    return "Database connection successful"


if __name__ == "__main__":
    app.run()