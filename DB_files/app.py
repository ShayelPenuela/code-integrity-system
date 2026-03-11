from werkzeug.utils import secure_filename
from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from db import get_connection
from dotenv import load_dotenv
import os


load_dotenv()
app = Flask(__name__,static_folder="dist",static_url_path="")
CORS(app)


UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route("/")
def home():
    return send_from_directory(app.static_folder, "index.html")

@app.route("/upload", methods=["POST"])
def upload_file():

    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]

    if file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    first_name = request.form.get("firstName")
    last_name = request.form.get("lastName")
    student_number = request.form.get("studentNumber")
    assignment_code = request.form.get("assignmentCode")
    submission_time = request.form.get("submissionTime")
    submission_time = datetime.fromisoformat(submission_time.replace("Z", "+00:00"))
    assignfilename = secure_filename(file.filename)
    file.save(os.path.join(UPLOAD_FOLDER, assignfilename))
    
    
    conn = get_connection()
    cursor = conn.cursor()
    
    print(first_name, last_name, student_number, assignment_code, assignfilename, submission_time)
    try:
        cursor.execute("""
        INSERT INTO [dbo].[Submission]
        (first_name, last_name, student_number, assignment_code, assignfilename, submission_time)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (first_name, last_name, student_number, assignment_code, assignfilename, submission_time)
        )

        conn.commit()

        return jsonify({
            "message": "Upload stored successfully",
            "filename": assignfilename
        })
    except Exception as e:
        print("DATABASE ERROR:", e)
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()



if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)