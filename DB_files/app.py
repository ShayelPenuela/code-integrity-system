from werkzeug.utils import secure_filename
from datetime import datetime
import bcrypt
from flask import Flask, request, jsonify, send_from_directory, session, send_file
from flask_cors import CORS
from dotenv import load_dotenv
import zipfile
import os
import sys
import hashlib
import hmac
import json
import time
import io
import requests
import subprocess
import threading
from pathlib import Path
from cryptography.fernet import Fernet, InvalidToken


# Ensure local DB and comparison modules resolve when importing from the repo root.
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from db import get_connection

from comparison_service import build_comparison_report, build_cross_repository_report

try:
    from engine import preprocess_submission_zip  # type: ignore
except Exception:
    preprocess_submission_zip = None  # type: ignore

load_dotenv()
app = Flask(__name__, static_folder="dist", static_url_path="")

app.secret_key = os.getenv("SECRET_KEY", "dev-secret-key")

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174",
    ).split(",")
    if origin.strip()
]

CORS(app, supports_credentials=True, origins=allowed_origins)

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

STUDENT_UPLOADS = os.path.join(BASE_DIR, "student_uploads")
os.makedirs(STUDENT_UPLOADS, exist_ok=True)

TEACHER_UPLOADS = os.path.join(BASE_DIR, "teacher_uploads")
os.makedirs(TEACHER_UPLOADS, exist_ok=True)

ASSIGNMENT_REPOS = os.path.join(TEACHER_UPLOADS, "assignment_repos")
os.makedirs(ASSIGNMENT_REPOS, exist_ok=True)

EXTERNAL_RUN_RETENTION_DAYS = int(os.getenv("EXTERNAL_RUN_RETENTION_DAYS", "3"))

def start_keep_alive():
    thread = threading.Thread(target=keep_db_alive, daemon=True)
    thread.start()

def build_submission_id(first_name: str, last_name: str, student_number: str, assignment_code: str) -> str:
    secret = (os.getenv("SUBMISSION_ID_SECRET") or "dev-secret-change-me").encode("utf-8")
    raw = f"{first_name}|{last_name}|{student_number}|{assignment_code}".encode("utf-8")
    return hmac.new(secret, raw, hashlib.sha256).hexdigest()

def get_fernet():
    key = os.getenv("SUBMISSION_ID_KEY")
    if not key:
        raise ValueError("SUBMISSION_ID_KEY is not set in the environment")
    return Fernet(key.encode("utf-8"))

def encrypt_submission_id(plain_id: str) -> str:
    f = get_fernet()
    return f.encrypt(plain_id.encode("utf-8")).decode("utf-8")

def decrypt_submission_id(encrypted_id: str) -> str:
    f = get_fernet()
    return f.decrypt(encrypted_id.encode("utf-8")).decode("utf-8")


def _source_extension_for_language(assignment_language: str) -> str:
    lang = (assignment_language or "").strip().lower()
    if lang == "java":
        return ".java"
    if lang == "c":
        return ".c"
    if lang == "cpp":
        return ".cpp"
    return ".txt"


def _resolve_assignment_language(assignment_key: str) -> str:
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT file_type
            FROM [dbo].[Assignment]
            WHERE assignment_key = ?
            """,
            (assignment_key,),
        )
        row = cursor.fetchone()
        if not row or not row[0]:
            raise ValueError("Could not determine assignment language for assignmentKey")

        file_type = str(row[0]).strip().lower()
        if file_type in {"java", "c", "cpp"}:
            return file_type
        if file_type.endswith(".java"):
            return "java"
        if file_type.endswith(".c") and not file_type.endswith(".cpp"):
            return "c"
        if file_type.endswith(".cpp"):
            return "cpp"
        raise ValueError("Could not determine assignment language for assignmentKey")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


def build_repo_zip_from_db_submissions(assignment_key: str, assignment_language: str) -> tuple[bytes, int]:
    conn = None
    cursor = None
    rows = []

    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT encrypted_id, file_data
            FROM [dbo].[Submission]
            WHERE assignment_key = ?
            ORDER BY uploaded_at
            """,
            (assignment_key,),
        )
        rows = cursor.fetchall()
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

    if not rows:
        raise ValueError("No submissions found for assignmentKey")

    source_ext = _source_extension_for_language(assignment_language)
    outer_buffer = io.BytesIO()

    with zipfile.ZipFile(outer_buffer, "w", zipfile.ZIP_DEFLATED) as outer_zip:
        for index, row in enumerate(rows, start=1):
            encrypted_id = row[0]
            file_data = row[1] or ""

            try:
                plain_submission_id = decrypt_submission_id(encrypted_id)
            except Exception:
                plain_submission_id = f"submission_{index}"

            safe_submission_id = secure_filename(plain_submission_id) or f"submission_{index}"

            inner_buffer = io.BytesIO()
            with zipfile.ZipFile(inner_buffer, "w", zipfile.ZIP_DEFLATED) as inner_zip:
                inner_zip.writestr(f"{safe_submission_id}{source_ext}", file_data)

            outer_zip.writestr(f"{safe_submission_id}.zip", inner_buffer.getvalue())

    outer_buffer.seek(0)
    return outer_buffer.getvalue(), len(rows)


def persist_external_run(teacher_id: int, assignment_key: str, payload: dict) -> None:
    conn = None
    cursor = None

    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(
            f"""
            INSERT INTO [dbo].[external_comparison_runs]
            (teacher_id, assignment_key, result_json, created_at, expires_at)
            VALUES (?, ?, ?, GETDATE(), DATEADD(day, {EXTERNAL_RUN_RETENTION_DAYS}, GETDATE()))
            """,
            (teacher_id, assignment_key, json.dumps(payload)),
        )
        conn.commit()
    except Exception as e:
        # Keep external investigations usable even if this optional table is absent.
        if conn:
            conn.rollback()
        fallback_path = os.path.join(TEACHER_UPLOADS, "external_runs_fallback.jsonl")
        fallback_record = {
            "teacher_id": teacher_id,
            "assignment_key": assignment_key,
            "created_at": datetime.utcnow().isoformat(),
            "expires_in_days": EXTERNAL_RUN_RETENTION_DAYS,
            "result": payload,
            "db_error": str(e),
        }
        with open(fallback_path, "a", encoding="utf-8") as fallback_file:
            fallback_file.write(json.dumps(fallback_record) + "\n")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


def purge_expired_external_runs() -> None:
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("""
            DELETE FROM [dbo].[external_comparison_runs]
            WHERE expires_at < GETDATE()
        """)
        conn.commit()
    except Exception:
        # Table may not exist in all environments.
        if conn:
            conn.rollback()
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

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
    submission_time_raw = request.form.get("submissionTime")
    
    missing_fields = []
    if not first_name:
        missing_fields.append("firstName")
    if not last_name:
        missing_fields.append("lastName")
    if not student_number:
        missing_fields.append("studentNumber")
    if not assignment_code:
        missing_fields.append("assignmentCode")
    if not submission_time_raw:
        missing_fields.append("submissionTime")

    if missing_fields:
        return jsonify({"error": f"Missing required fields: {', '.join(missing_fields)}"}), 400

    try:
        submission_time = datetime.fromisoformat(submission_time_raw.replace("Z", "+00:00"))
    except Exception:
        return jsonify({"error": "submissionTime must be an ISO-8601 datetime string"}), 400

    assignfilename = secure_filename(file.filename)
    if not assignfilename.lower().endswith(".zip"):
        return jsonify({"error": "Only .zip submissions are allowed"}), 400

    saved_zip_path = os.path.join(STUDENT_UPLOADS, assignfilename)
    file.save(saved_zip_path)

    processed = None
    if preprocess_submission_zip:
        try:
            processed = preprocess_submission_zip(saved_zip_path)
            if isinstance(processed, dict) and not processed.get("valid_files", []):
                return jsonify({"error": "No valid source files found in submission"}), 400
        except Exception as e:
            return jsonify({"error": f"Preprocessing failed: {str(e)}"}), 500

    

    # Do not persist plaintext identifying data.
    safe_first_name = encrypt_submission_id(first_name)
    safe_last_name = encrypt_submission_id(last_name)
    safe_student_number = encrypt_submission_id(student_number)

    submission_id = build_submission_id(
        safe_first_name or "",
        safe_last_name or "",
        safe_student_number or "",
        assignment_code or "",
    )

    conn = None
    cursor = None

    try:
        conn = get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("""
                SELECT assignment_id 
                FROM Assignment 
                WHERE assignment_key = ?
            """, (assignment_code,))

            assignment = cursor.fetchone()

            if not assignment:
                return jsonify({"error": "Invalid assignment code"}), 400

            assignment_id = assignment[0]

            cursor.execute("""
            INSERT INTO [dbo].[Submission]
            (first_name, last_name, student_number, assignment_code, assignfilename, submission_time)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (safe_first_name, safe_last_name, safe_student_number, assignment_id, assignfilename, submission_time)
            )
        except Exception:
            # Compatibility path for alternate teammate schema.
            cleaned_text = ""
            if isinstance(processed, dict):
                cleaned_text = processed.get("combined_cleaned_text", "") or ""
            submission_identifier = f"{safe_first_name}_{safe_last_name}_{safe_student_number}"
            cursor.execute("""
            INSERT INTO [dbo].[Submission]
            (assignment_key, file_data, encrypted_id, uploaded_at)
            VALUES (?, ?, ?, ?)
            """,
            (assignment_code, cleaned_text, submission_identifier, submission_time)
            )

        conn.commit()

        return jsonify({
            "message": "Upload stored successfully",
            "filename": assignfilename,
            "submission_id": submission_id,
            "preprocessed": bool(processed),
        })
    except Exception as e:
        print("DATABASE ERROR:", e)
        if conn:
            conn.rollback()

        # Fallback: keep upload usable in local/dev environments without DB.
        fallback_path = os.path.join(STUDENT_UPLOADS, "submissions_fallback.jsonl")
        fallback_record = {
            "submission_id": submission_id,
            "assignment_code": assignment_code,
            "filename": assignfilename,
            "submission_time": submission_time.isoformat(),
            "stored_in": "local_fallback",
            "preprocessed": bool(processed),
            "db_error": str(e),
        }
        with open(fallback_path, "a", encoding="utf-8") as fallback_file:
            fallback_file.write(json.dumps(fallback_record) + "\n")

        return jsonify({
            "message": "Upload received and stored locally (database unavailable)",
            "filename": assignfilename,
            "submission_id": submission_id,
            "stored_locally": True,
        }), 201
    finally:
        if cursor:
            cursor.close()
        if conn:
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
            SELECT teacher_id, email, password_hash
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

    first_name = data.get("firstName")
    last_name = data.get("lastName")
    school_email = data.get("schoolEmail")
    school = data.get("school")
    department = data.get("department")

    try:
        cursor.execute("""
        INSERT INTO [dbo].[Teacher] 
        (first_name, last_name, email, school_email, school_name, department, password_hash)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        first_name,
        last_name,
        email,
        school_email,
        school,
        department,
        password_hash
    ))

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
    if "file" not in request.files:
        return jsonify({"error": "No repository zip uploaded"}), 400

    assignment_key = request.form.get("assignmentKey")
    if not assignment_key:
        return jsonify({"error": "Missing assignmentKey"}), 400

    file = request.files["file"]

    if file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    if not file.filename.lower().endswith(".zip"):
        return jsonify({"error": "Repository must be a .zip file"}), 400

    repo_filename = secure_filename(file.filename)
    repo_zip_path = os.path.join(TEACHER_UPLOADS, repo_filename)
    file.save(repo_zip_path)

    outer_extract_dir = os.path.join(
        TEACHER_UPLOADS,
        f"extracted_{Path(repo_filename).stem}"
    )

    try:
        os.makedirs(outer_extract_dir, exist_ok=True)

        with zipfile.ZipFile(repo_zip_path, "r") as zip_ref:
            zip_ref.extractall(outer_extract_dir)

        student_zip_paths = sorted(
            str(path) for path in Path(outer_extract_dir).rglob("*.zip")
        )

        if not student_zip_paths:
            return jsonify({"error": "No student submission zip files found inside repository"}), 400

        conn = get_connection()
        cursor = conn.cursor()

        processed_submissions = []
        failed_submissions = []

        try:
            for student_zip_path in student_zip_paths:
                encrypted_id = None

                try:
                    student_zip_name = os.path.basename(student_zip_path)

                    encrypted_id = hashlib.sha256(
                        Path(student_zip_name).stem.encode("utf-8")
                    ).hexdigest()

                    processed = preprocess_submission_zip(student_zip_path)

                    if not processed["valid_files"]:
                        failed_submissions.append({
                            "encrypted_id": encrypted_id,
                            "reason": "No valid source files found"
                        })
                        continue

                    # optional duplicate check
                    cursor.execute("""
                        SELECT COUNT(*)
                        FROM [dbo].[Submission]
                        WHERE assignment_key = ? AND encrypted_id = ?
                    """, (assignment_key, encrypted_id))

                    exists = cursor.fetchone()[0]

                    if exists:
                        failed_submissions.append({
                            "encrypted_id": encrypted_id,
                            "reason": "Submission already exists for this assignment"
                        })
                        continue

                    cursor.execute("""
                        INSERT INTO [dbo].[Submission]
                        (assignment_key, file_data, encrypted_id, uploaded_at)
                        VALUES (?, ?, ?, GETDATE())
                    """, (
                        assignment_key,
                        processed["processed_code"],
                        encrypted_id
                    ))

                    processed_submissions.append({
                        "encrypted_id": encrypted_id,
                        "valid_files_count": len(processed["valid_files"])
                    })

                except Exception as inner_e:
                    failed_submissions.append({
                        "encrypted_id": encrypted_id,
                        "reason": str(inner_e)
                    })

            conn.commit()

        except Exception as e:
            conn.rollback()
            return jsonify({"error": str(e)}), 500

        finally:
            cursor.close()
            conn.close()

        return jsonify({
            "message": "Repository processed successfully",
            "assignment_key": assignment_key,
            "processed_count": len(processed_submissions),
            "failed_count": len(failed_submissions),
            "processed_submissions": processed_submissions,
            "failed_submissions": failed_submissions
        }), 200

    except zipfile.BadZipFile:
        return jsonify({"error": "Uploaded repository is not a valid zip"}), 400

    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Route into database for assignment creation. assignment_view.tsx, assignment creation tab
@app.route("/create_assignment", methods=["POST"])
def create_assignment():
    data = request.get_json()

    if not data:    
        return jsonify({"error": "Missing JSON body"}), 400

    # these three variables will be uplaoded into the DB. The rest of the table variables will be self populated
    assignment_name = data.get("assignment_name")
    assignment_key = data.get("assignment_key")
    created_at = data.get("created_at")
    file_type = data.get("file_type")
    course_code = data.get("course_code") # want to pull selectedCourse from assignments-view.tsx
    due_date = data.get("due_date")

    if not assignment_name:
        return jsonify({"error": "Please enter a name for the assignment"}), 400
    if not assignment_key:
        return jsonify({"error": "assignment_key is required"}), 400
    if not file_type:
        return jsonify({"error2": "Please select a file type"}), 400
    if not due_date:
        return jsonify({"error2": "Please select a due date"}), 400

    conn = None
    cursor = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        try:
            cursor.execute("""
                INSERT INTO [dbo].[Assignment] (assignment_name, assignment_key, created_at, file_type, course_code, due_date)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (assignment_name, assignment_key, created_at, file_type, course_code, due_date))
        except Exception:
            # Compatibility path for Assignment tables without course_code.
            cursor.execute("""
                INSERT INTO [dbo].[Assignment] (assignment_name, assignment_key, created_at, file_type, due_date)
                VALUES (?, ?, ?, ?, ?)
            """, (assignment_name, assignment_key, created_at, file_type, due_date))

        conn.commit()

        return jsonify({"message": "Assignment created"}), 201

    except Exception as e:
        if conn:
            conn.rollback()
        print("DATABASE ERROR:", e)
        fallback_path = os.path.join(TEACHER_UPLOADS, "assignments_fallback.jsonl")
        fallback_record = {
            "assignment_name": assignment_name,
            "assignment_key": assignment_key,
            "created_at": created_at,
            "file_type": file_type,
            "due_date": due_date,
            "course_code": course_code,
            "stored_in": "local_fallback",
            "db_error": str(e),
        }
        with open(fallback_path, "a", encoding="utf-8") as fallback_file:
            fallback_file.write(json.dumps(fallback_record) + "\n")

        return jsonify({
            "message": "Assignment created locally (database unavailable)",
            "stored_locally": True,
        }), 201

    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


@app.route("/comparison-report", methods=["POST"])
def comparison_report():
    # --- DEBUG: print everything received ---
    print("=== DEBUG: Incoming request ===")
    print("Form fields:", request.form.to_dict())
    print("Files:", {k: v.filename for k, v in request.files.items()})
    print("Headers:", dict(request.headers))
    print("===============================")

    try:
        test_key = os.getenv("SUBMISSION_ID_KEY")
        print("SUBMISSION_ID_KEY loaded:", bool(test_key))
        if test_key:
            Fernet(test_key.encode("utf-8"))
            print("SUBMISSION_ID_KEY is valid")
    except Exception as e:
        print("FERNET KEY ERROR:", e)

    repo_zip = request.files.get("repoZip")

    # Check assignment language
    assignment_key = (request.form.get("assignmentKey") or "").strip()
    if not assignment_key:
        return jsonify({"error": "Missing assignmentKey"}), 400

    assignment_language = (request.form.get("assignmentLanguage") or "").strip().lower()
    if assignment_language not in {"java", "c", "cpp"}:
        try:
            assignment_language = _resolve_assignment_language(assignment_key)
        except ValueError as ve:
            return jsonify({"error": str(ve)}), 400

    suppress_boilerplate = (request.form.get("suppressBoilerplate") or "false").lower() == "true"
    boilerplate_zip = request.files.get("boilerplateZip")
    boilerplate_bytes = None

    if suppress_boilerplate and boilerplate_zip and boilerplate_zip.filename:
        if not boilerplate_zip.filename.lower().endswith(".zip"):
            return jsonify({"error": "boilerplateZip must be a .zip file"}), 400
        boilerplate_bytes = boilerplate_zip.read()

    safe_assignment_key = secure_filename(assignment_key)

    repo_bytes = b""
    outer_extract_dir = ""
    ran_from_db_submissions = False

    if repo_zip and repo_zip.filename:
        if not repo_zip.filename.lower().endswith(".zip"):
            return jsonify({"error": "repoZip must be a .zip file"}), 400

        repo_bytes = repo_zip.read()
        if not repo_bytes:
            return jsonify({"error": "Uploaded repository zip is empty"}), 400

        safe_repo_filename = secure_filename(repo_zip.filename)

        # Keep a local copy for export and external-baseline comparisons.
        repo_zip_path = os.path.join(ASSIGNMENT_REPOS, f"{safe_assignment_key}.zip")
        with open(repo_zip_path, "wb") as output_file:
            output_file.write(repo_bytes)

        outer_extract_dir = os.path.join(
            TEACHER_UPLOADS,
            f"extracted_{safe_assignment_key}_{Path(safe_repo_filename).stem}"
        )
    else:
        # Official professor flow: run directly from already stored assignment submissions.
        try:
            repo_bytes, submission_count = build_repo_zip_from_db_submissions(assignment_key, assignment_language)
            ran_from_db_submissions = True
            print(f"COMPARISON REPORT: built synthetic repo zip from {submission_count} DB submissions")
        except ValueError as ve:
            return jsonify({"error": str(ve)}), 400

    conn = None
    cursor = None

    try:
        processed_submissions = []
        failed_submissions = []

        if not ran_from_db_submissions:
            os.makedirs(outer_extract_dir, exist_ok=True)

            # Unpack outer repository zip
            with zipfile.ZipFile(io.BytesIO(repo_bytes), "r") as outer_zip:
                outer_zip.extractall(outer_extract_dir)

            student_zip_paths = sorted(
                str(path) for path in Path(outer_extract_dir).rglob("*.zip")
            )

            if not student_zip_paths:
                return jsonify({"error": "No student submission zip files found inside repository"}), 400

            if preprocess_submission_zip is None:
                return jsonify({"error": "preprocess_submission_zip is not available from engine.py"}), 500

            conn = get_connection()
            cursor = conn.cursor()

            # preprocess and store each submission in DB
            for student_zip_path in student_zip_paths:
                encrypted_id = None

                try:
                    student_zip_name = os.path.basename(student_zip_path)

                    # encrypted identifier based on zip name
                    plain_submission_id = Path(student_zip_name).stem
                    encrypted_id = encrypt_submission_id(plain_submission_id)

                    processed = preprocess_submission_zip(student_zip_path)

                    if not processed or not processed.get("valid_files"):
                        failed_submissions.append({
                            "encrypted_id": encrypted_id,
                            "reason": "No valid source files found"
                        })
                        continue

                    # choose the processed text field
                    processed_code = (
                        processed.get("processed_code")
                        or processed.get("combined_cleaned_text")
                        or ""
                    )

                    if not processed_code.strip():
                        failed_submissions.append({
                            "encrypted_id": encrypted_id,
                            "reason": "Processed submission text was empty"
                        })
                        continue

                    # duplicate check
                    cursor.execute("""
                        SELECT COUNT(*)
                        FROM [dbo].[Submission]
                        WHERE assignment_key = ? AND encrypted_id = ?
                    """, (assignment_key, encrypted_id))

                    exists = cursor.fetchone()[0]

                    if exists:
                        failed_submissions.append({
                            "encrypted_id": encrypted_id,
                            "reason": "Submission already exists for this assignment"
                        })
                        continue

                    cursor.execute("""
                        INSERT INTO [dbo].[Submission]
                        (assignment_key, file_data, encrypted_id, uploaded_at)
                        VALUES (?, ?, ?, GETDATE())
                    """, (
                        assignment_key,
                        processed_code,
                        encrypted_id
                    ))

                    processed_submissions.append({
                        "encrypted_id": encrypted_id,
                        "valid_files_count": len(processed.get("valid_files", []))
                    })

                except Exception as inner_e:
                    failed_submissions.append({
                        "encrypted_id": encrypted_id,
                        "reason": str(inner_e)
                    })

            conn.commit()

        # build comparison report from uploaded repository
        payload = build_comparison_report(
            repo_bytes,
            assignment_language=assignment_language,
            boilerplate_zip_bytes=boilerplate_bytes,
            suppress_boilerplate=suppress_boilerplate,
            assignment_key=assignment_key,
            encrypt_submission_id_fn=encrypt_submission_id,
            decrypt_submission_id_fn=decrypt_submission_id,
        )

        # add repository processing summary into returned payload
        payload["processed_count"] = len(processed_submissions)
        payload["failed_count"] = len(failed_submissions)
        payload["processed_submissions"] = processed_submissions
        payload["failed_submissions"] = failed_submissions
        payload["ran_from_db_submissions"] = ran_from_db_submissions

        # save report JSON to DB
        try:
            if conn is None:
                conn = get_connection()
                cursor = conn.cursor()

            cursor.execute("""
                INSERT INTO [dbo].[comparison_reports]
                (assignment_key, result_json, created_at)
                VALUES (?, ?, GETDATE())
            """, (
                assignment_key,
                json.dumps(payload)
            ))

            conn.commit()
        except Exception:
            if conn:
                conn.rollback()

        return jsonify(payload), 200

    except zipfile.BadZipFile:
        if conn:
            conn.rollback()
        return jsonify({"error": "Invalid ZIP format"}), 400

    except ValueError as ve:
        if conn:
            conn.rollback()
        return jsonify({"error": str(ve)}), 400

    except Exception as e:
        if conn:
            conn.rollback()
        print("COMPARISON REPORT ERROR:", e)
        return jsonify({"error": f"Failed to generate comparison report: {str(e)}"}), 500

    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


@app.route("/external-comparison-report", methods=["POST"])
def external_comparison_report():
    teacher_id = session.get("teacher_id")
    if not teacher_id:
        return jsonify({"error": "Authentication required"}), 401

    if "externalRepoZip" not in request.files:
        return jsonify({"error": "Missing externalRepoZip file"}), 400

    external_repo_zip = request.files["externalRepoZip"]
    if not external_repo_zip.filename or not external_repo_zip.filename.lower().endswith(".zip"):
        return jsonify({"error": "externalRepoZip must be a .zip file"}), 400

    compare_mode_raw = (request.form.get("compareAgainstAssignment") or "").strip().lower()
    compare_against_assignment = compare_mode_raw in {"true", "1", "yes", "on"}
    target_assignment_key = (request.form.get("targetAssignmentKey") or "").strip()
    assignment_language = (request.form.get("assignmentLanguage") or "").strip().lower()

    # Be lenient with stale or cached clients: if language is provided but target key is missing,
    # treat the request as external-only instead of failing with Missing targetAssignmentKey.
    if compare_against_assignment and not target_assignment_key and assignment_language in {"java", "c", "cpp"}:
        compare_against_assignment = False

    if compare_against_assignment:
        if not target_assignment_key:
            return jsonify({"error": "Missing targetAssignmentKey"}), 400
        if assignment_language not in {"java", "c", "cpp"}:
            try:
                assignment_language = _resolve_assignment_language(target_assignment_key)
            except ValueError as ve:
                return jsonify({"error": str(ve)}), 400
    else:
        if assignment_language not in {"java", "c", "cpp"}:
            return jsonify({"error": "assignmentLanguage must be one of: java, c, cpp"}), 400

    suppress_boilerplate = (request.form.get("suppressBoilerplate") or "false").lower() == "true"
    boilerplate_zip = request.files.get("boilerplateZip")
    boilerplate_bytes = None

    if suppress_boilerplate and boilerplate_zip and boilerplate_zip.filename:
        if not boilerplate_zip.filename.lower().endswith(".zip"):
            return jsonify({"error": "boilerplateZip must be a .zip file"}), 400
        boilerplate_bytes = boilerplate_zip.read()

    external_repo_bytes = external_repo_zip.read()
    if not external_repo_bytes:
        return jsonify({"error": "Uploaded external repository zip is empty"}), 400

    try:
        if compare_against_assignment:
            safe_target_key = secure_filename(target_assignment_key)
            baseline_repo_path = os.path.join(ASSIGNMENT_REPOS, f"{safe_target_key}.zip")
            if os.path.exists(baseline_repo_path):
                with open(baseline_repo_path, "rb") as baseline_file:
                    baseline_repo_bytes = baseline_file.read()
            else:
                try:
                    baseline_repo_bytes, _count = build_repo_zip_from_db_submissions(target_assignment_key, assignment_language)
                except ValueError:
                    return jsonify({"error": "No repository or submissions found for targetAssignmentKey"}), 404

            payload = build_cross_repository_report(
                external_repo_zip_bytes=external_repo_bytes,
                baseline_repo_zip_bytes=baseline_repo_bytes,
                assignment_language=assignment_language,
                boilerplate_zip_bytes=boilerplate_bytes,
                suppress_boilerplate=suppress_boilerplate,
                assignment_key=target_assignment_key,
                encrypt_submission_id_fn=encrypt_submission_id,
                decrypt_submission_id_fn=decrypt_submission_id,
            )
            payload["comparison_mode"] = "external_vs_assignment"
            payload["allow_repo_download"] = False
            payload["target_assignment_key"] = target_assignment_key
            payload["retention_days"] = EXTERNAL_RUN_RETENTION_DAYS
            persist_external_run(int(teacher_id), target_assignment_key, payload)
        else:
            payload = build_comparison_report(
                external_repo_bytes,
                assignment_language=assignment_language,
                boilerplate_zip_bytes=boilerplate_bytes,
                suppress_boilerplate=suppress_boilerplate,
                assignment_key="",
                encrypt_submission_id_fn=encrypt_submission_id,
                decrypt_submission_id_fn=decrypt_submission_id,
            )
            payload["comparison_mode"] = "external_only"
            payload["allow_repo_download"] = False
            payload["retention_days"] = EXTERNAL_RUN_RETENTION_DAYS

        return jsonify(payload), 200
    except zipfile.BadZipFile:
        return jsonify({"error": "Invalid ZIP format"}), 400
    except ValueError as ve:
        return jsonify({"error": str(ve)}), 400
    except Exception as e:
        print("EXTERNAL COMPARISON ERROR:", e)
        return jsonify({"error": "Failed to generate external comparison report"}), 500


@app.route("/export-repository", methods=["GET"])
def export_repository():
    assignment_key = (request.args.get("assignmentKey") or "").strip()
    if not assignment_key:
        return jsonify({"error": "assignmentKey is required"}), 400

    conn = None
    cursor = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT encrypted_id, file_data
            FROM [dbo].[Submission]
            WHERE assignment_key = ?
            ORDER BY uploaded_at
        """, (assignment_key,))

        rows = cursor.fetchall()

        if not rows:
            return jsonify({"error": "No submissions found for assignmentKey"}), 404

        outer_buffer = io.BytesIO()

        with zipfile.ZipFile(outer_buffer, "w", zipfile.ZIP_DEFLATED) as outer_zip:
            for row in rows:
                encrypted_id = row[0]
                file_data = row[1] or ""

                try:
                    plain_submission_id = decrypt_submission_id(encrypted_id)
                except Exception:
                    plain_submission_id = "unknown_submission"

                safe_submission_id = secure_filename(plain_submission_id) or "submission"

                inner_buffer = io.BytesIO()
                with zipfile.ZipFile(inner_buffer, "w", zipfile.ZIP_DEFLATED) as inner_zip:
                    inner_zip.writestr(f"{safe_submission_id}.txt", file_data)

                outer_zip.writestr(f"{safe_submission_id}.zip", inner_buffer.getvalue())

        outer_buffer.seek(0)

        return send_file(
            outer_buffer,
            as_attachment=True,
            download_name=f"{secure_filename(assignment_key)}_repository.zip",
            mimetype="application/zip",
        )

    except Exception as e:
        print("EXPORT REPOSITORY ERROR:", e)
        return jsonify({"error": f"Failed to export repository: {str(e)}"}), 500

    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.route("/assignments", methods=["GET"])
def get_assignments():
    course_code = request.args.get("course_code")

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            SELECT assignment_id, assignment_name, assignment_key, file_type, created_at, due_date
            FROM [dbo].[Assignment]
            WHERE course_code = ?
        """, (course_code,))

        rows = cursor.fetchall()

        assignments = []
        for row in rows:
            assignments.append({
                "assignment_id": row[0],
                "assignment_name": row[1],
                "assignment_key": row[2],
                "file_type": row[3],
                "created_at": row[4].isoformat() if row[4] else None,
                "due_date": row[5]
            })

        return jsonify(assignments), 200

    except Exception as e:
        print("DATABASE ERROR:", e)
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        conn.close()

@app.route("/create_course", methods=["POST"])
def create_course():
    data = request.json

    course_name = data["course_name"]
    course_code = data["course_code"]
    semester = data["semester"]
    year = data["year"]

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
    INSERT INTO [dbo].[Course] (course_code, course_name, semester, year)
    OUTPUT INSERTED.course_id
    VALUES (?, ?, ?, ?)
""", (course_code, course_name, semester, year))

    course_id = cursor.fetchone()[0]
    conn.commit()

    return jsonify({"course_id": course_id})

@app.route("/get_courses", methods=["GET"])
def get_courses():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT course_id, course_code, course_name, semester, year FROM [dbo].[Course]")

    rows = cursor.fetchall()

    courses = []
    for row in rows:
        courses.append({
            "id": str(row[0]),              # still needed internally
            "code": row[1],                # ✅ ADD THIS
            "name": row[2],
            "semester": row[3],
            "year": str(row[4]),
            "instructor": "N/A"
        })

    return jsonify(courses)

@app.route("/my_courses", methods=["GET"])
def my_courses():
    teacher_id = session.get("teacher_id")

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT c.course_id, c.course_code, c.course_name, c.semester, c.year
        FROM Course c
        JOIN TeacherCourse tc ON tc.course_id = c.course_id
        WHERE tc.teacher_id = ? AND tc.is_active = 1
    """, (teacher_id,))

    rows = cursor.fetchall()

    return jsonify([
        {
            "id": r[0],
            "code": r[1],
            "name": r[2],
            "semester": r[3],
            "year": r[4],
        }
        for r in rows
    ])

def keep_db_alive():
    while True:
        try:
            conn = get_connection()
            cursor = conn.cursor()
            cursor.execute("SELECT 1")
            cursor.close()
            conn.close()
            print("DB keep-alive ping sent")
        except Exception as e:
            print("Keep-alive failed:", e)

        purge_expired_external_runs()

        time.sleep(300)  # every 5 minutes

@app.route("/available_courses", methods=["GET"])
def available_courses():
    teacher_id = session.get("teacher_id")

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT c.course_id, c.course_code, c.course_name
        FROM Course c
        WHERE c.course_id NOT IN (
            SELECT course_id
            FROM TeacherCourse
            WHERE teacher_id = ? AND is_active = 1
        )
    """, (teacher_id,))

    rows = cursor.fetchall()

    return jsonify([
        {
            "id": r[0],
            "code": r[1],
            "name": r[2],
        }
        for r in rows
    ])

@app.route("/join_course", methods=["POST"])
def join_course():
    teacher_id = session.get("teacher_id")
    data = request.get_json()
    course_id = data["course_id"]

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        MERGE TeacherCourse AS target
        USING (SELECT ? AS teacher_id, ? AS course_id) AS source
        ON target.teacher_id = source.teacher_id AND target.course_id = source.course_id
        WHEN MATCHED THEN
            UPDATE SET is_active = 1, left_at = NULL
        WHEN NOT MATCHED THEN
            INSERT (teacher_id, course_id, is_active, joined_at)
            VALUES (?, ?, 1, GETDATE());
    """, (teacher_id, course_id, teacher_id, course_id))

    conn.commit()

    return jsonify({"message": "Joined course"})

@app.route("/leave_course", methods=["POST"])
def leave_course():
    teacher_id = session.get("teacher_id")
    data = request.get_json()
    course_id = data["course_id"]

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        UPDATE TeacherCourse
        SET is_active = 0, left_at = GETDATE()
        WHERE teacher_id = ? AND course_id = ?
    """, (teacher_id, course_id))

    conn.commit()

    return jsonify({"message": "Left course"})

def update_azure_firewall():
    if (os.getenv("AZURE_FIREWALL_AUTO_UPDATE", "false").strip().lower() != "true"):
        print("Azure firewall auto-update disabled")
        return

    az_cmd = os.getenv(
        "AZ_CLI_PATH",
        "C:/Program Files/Microsoft SDKs/Azure/CLI2/wbin/az.cmd",
    )

    if not os.path.exists(az_cmd):
        print(f"Azure CLI not found at: {az_cmd}. Skipping firewall update.")
        return

    ip = requests.get("https://api.ipify.org").text.strip()
    print("IP updating...")

    try:
        subprocess.run([
            az_cmd, "sql", "server", "firewall-rule", "create",
            "--resource-group", "container",
            "--server", "comp-engine-server",
            "--name", "AutoAllowMyIP",
            "--start-ip-address", ip,
            "--end-ip-address", ip
        ], check=False)
    except Exception as e:
        print(f"Azure firewall update failed: {e}")

if __name__ == "__main__":
    start_keep_alive()
    update_azure_firewall()
    app.run(host="0.0.0.0", port=5000)