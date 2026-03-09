from werkzeug.utils import secure_filename
from flask import Flask, request, jsonify
from flask_cors import CORS
from db import get_connection
from dotenv import load_dotenv
import os


load_dotenv()
app = Flask(__name__)
CORS(app)


UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route("/")
def home():
    return "Backend is running"


@app.route("/test-db")
def test_db():
    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("SELECT 1")
        return {"message": "Database connection successful"}
    except Exception as e:
        return {"error": str(e)}, 500
    finally:
        cursor.close()
        conn.close()


@app.route("/upload", methods=["POST"])
def upload_file():

    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]
    filename = secure_filename(file.filename)

    file_path = os.path.join(UPLOAD_FOLDER, filename)
    file.save(file_path)

    return jsonify({
        "message": "File uploaded successfully",
        "filename": filename
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)