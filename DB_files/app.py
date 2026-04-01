from werkzeug.utils import secure_filename
from datetime import datetime
import bcrypt
from flask import Flask, request, jsonify, send_from_directory, session
from flask_cors import CORS
from db import get_connection
from dotenv import load_dotenv
import os
import zipfile
import tempfile
from pathlib import Path

load_dotenv()
app = Flask(__name__,static_folder="dist",static_url_path="")
CORS(app)

STUDENT_UPLOADS = "student_uploads"
os.makedirs(STUDENT_UPLOADS, exist_ok=True)

TEACHER_UPLOADS = "teacher_uploads"
os.makedirs(TEACHER_UPLOADS, exist_ok=True)

@app.route("/")
def home():
    return send_from_directory(app.static_folder, "index.html")

# Route into database for assignment submission. student-view.tsx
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

    if not assignfilename.lower().endswith(".zip"):
        return jsonify({"error": "Only .zip submissions are allowed"}), 400



    file.save(os.path.join(STUDENT_UPLOADS, assignfilename))



    # preprocess BEFORE database insert
    try:
        processed = preprocess_submission_zip(saved_zip_path)
    except Exception as e:
        return jsonify({"error": f"Preprocessing failed: {str(e)}"}), 500

    if not processed["valid_files"]:
        return jsonify({"error": "No valid source files found in submission"}), 400

    # later: replace this with encrypted identifier
    submission_identifier = f"{first_name}_{last_name}_{student_number}"
    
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



# Route into database for teacher login. teacher-portal.tsx
@app.route("/login", methods=["POST"])
def login():
    data = request.get_json()

    if not data:
        return jsonify({"error": "Missing JSON body"}), 400

    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            SELECT id, email, password_hash
            FROM [dbo].[Teacher]
            WHERE email = ?
        """, (email,))

        teacher = cursor.fetchone()

        if teacher is None:
            return jsonify({"error": "Invalid email or password"}), 401

        teacher_id = teacher[0]
        stored_hash = teacher[2]

        if isinstance(stored_hash, str):
            stored_hash = stored_hash.encode("utf-8")

        if bcrypt.checkpw(password.encode("utf-8"), stored_hash):
            session["teacher_id"] = teacher_id
            session["teacher_email"] = teacher[1]

            return jsonify({
                "message": "Login successful",
                "teacher_id": teacher_id
            }), 200

        return jsonify({"error": "Invalid email or password"}), 401

    except Exception as e:
        print("DATABASE ERROR:", e)
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        conn.close()

# Route into database for teacher registration. teacher-registration.tsx
@app.route("/register", methods=["POST"])
def register():
    data = request.get_json()

    if not data:
        return jsonify({"error": "Missing JSON body"}), 400

    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    password_hash = bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt()
    ).decode("utf-8")

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            INSERT INTO [dbo].[Teacher] (email, password_hash)
            VALUES (?, ?)
        """, (email, password_hash))

        conn.commit()

        return jsonify({"message": "Teacher registered successfully"}), 201

    except Exception as e:
        conn.rollback()
        print("DATABASE ERROR:", e)
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        conn.close()

# Route into database for teacher-uploaded .zip files for plagiarism detection. plagiarism-view.tsx
@app.route("/plagiarism-upload", methods=["POST"])
def plagiarism_upload():
    if "files" not in request.files:
        return jsonify({"error": "No files uploaded"}), 400

    files = request.files.getlist("files")

    uploaded_filenames = []

    for file in files:
        if file.filename == "":
            continue

        if not file.filename.lower().endswith(".zip"):
            return jsonify({
                "error": f"{file.filename} is not a .zip file"
            }), 400

        filename = secure_filename(file.filename)
        file.save(os.path.join(TEACHER_UPLOADS, filename))
        uploaded_filenames.append(filename)

    return jsonify({
        "message": "Files uploaded successfully",
        "files": uploaded_filenames
    }), 200

# Route into database for assignment creation. assignment_view.tsx, assignment creation tab
@app.route("/create_assignment", methods=["POST"])
def create_assignment():
    data = request.get_json()

    if not data:
        return jsonify({"error": "Missing JSON body"}), 400

    # these three variables will be uplaoded into the DB. The rest of the table variables will be self populated
    assignment_name = data.get("assignment_name")
    file_type = data.get("file_type")
    course_id = data.get("course_name") # want to pull selectedCourse from assignments-view.tsx

    if not assignment_name:
        return jsonify({"error": "Please enter a name for the assignment"}), 400
    if not file_type:
        return jsonify({"error2": "Please select a file type"}), 400

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            INSERT INTO [dbo].[Assignment] (assignment_name, file_type)
            VALUES (?, ?)
        """, (assignment_name, file_type))

        conn.commit()

        return jsonify({"message": "Assignment created"}), 201

    except Exception as e:
        conn.rollback()
        print("DATABASE ERROR:", e)
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        conn.close()




def preprocess_submission_zip(zip_path):
    config = {}
    try:
        cfg_path = os.path.join(os.path.dirname(__file__), 'assignment.json')
        if os.path.exists(cfg_path):
            with open(cfg_path, 'r', encoding='utf-8-sig') as fh:
                config = json.load(fh)
    except Exception:
        config = {}

    lang_cfg = (config.get('language') or '').lower()
    allowed_by_lang = {
        'java': ('.java',),
        'c': ('.c', '.h'),
        'cpp': ('.cpp', '.cc', '.cxx', '.hpp', '.hxx', '.hh', '.h'),
    }
    default_exts = ('.c', '.cpp', '.java')
    allowed_exts = allowed_by_lang.get(lang_cfg, default_exts)

    valid_files = []
    cleaned_units = []

    with zipfile.ZipFile(zip_path, 'r') as archive:
        for archived_filename in archive.namelist():
            if not archived_filename.endswith(allowed_exts):
                continue

            with archive.open(archived_filename) as archived_file:
                archived_bytes = archived_file.read()
                archived_content = archived_bytes.decode('utf-8', errors='ignore')

            lang = language.detect_language(archived_filename, archived_bytes)
            pre = tokenizer.preprocess_source(archived_content, lang)
            tokens, _positions = tokenizer.tokenize(pre, lang)

            valid_files.append(archived_filename)
            cleaned_units.append({
                "filename": archived_filename,
                "token_count": len(tokens),
                "cleaned_text": pre
            })

    combined_cleaned_text = "\n\n".join(
        unit["cleaned_text"] for unit in cleaned_units
    )

    return {
        "valid_files": valid_files,
        "cleaned_units": cleaned_units,
        "combined_cleaned_text": combined_cleaned_text
    }

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)