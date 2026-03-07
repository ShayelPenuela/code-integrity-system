# Multipart File Upload Implementation Guide

## What is a Multipart Request?

A **multipart request** (specifically `multipart/form-data`) is the standard HTTP method for uploading files to a server. It differs from regular form submissions by encoding file data in a special format that servers can parse.

### Key Characteristics

1. **Content-Type**: `multipart/form-data; boundary=----WebKitFormBoundary...`
2. **Request Body**: Contains multiple parts separated by boundaries
3. **Each Part**: Can contain text fields or binary file data
4. **Metadata**: Includes filename, content type, and field names

### Example Multipart Request

```http
POST /api/upload HTTP/1.1
Host: your-server.com
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary7MA4YWxkTrZu0gW

------WebKitFormBoundary7MA4YWxkTrZu0gW
Content-Disposition: form-data; name="file"; filename="assignment.zip"
Content-Type: application/zip

[Binary file data here]
------WebKitFormBoundary7MA4YWxkTrZu0gW
Content-Disposition: form-data; name="firstName"

John
------WebKitFormBoundary7MA4YWxkTrZu0gW
Content-Disposition: form-data; name="lastName"

Doe
------WebKitFormBoundary7MA4YWxkTrZu0gW--
```

---

## Implementation in This Project

### Current Setup

This project now includes a complete multipart upload implementation:

1. **Upload Utility** (`/src/app/utils/file-upload.ts`)
   - Three upload functions: XMLHttpRequest, Fetch API, and Mock
   - Progress tracking capability
   - Proper error handling
   - TypeScript type safety

2. **Student View** (`/src/app/components/student-view.tsx`)
   - Uses the mock upload function for testing
   - Shows upload progress
   - Displays success/error messages
   - Resets form after successful upload

### How It Works

```typescript
// 1. Create FormData object
const formData = new FormData();

// 2. Append file
formData.append('file', fileObject);

// 3. Append form fields
formData.append('firstName', 'John');
formData.append('lastName', 'Doe');

// 4. Send request (browser automatically sets Content-Type)
fetch('YOUR_API_URL', {
  method: 'POST',
  body: formData,
  // DO NOT set Content-Type header - browser does this automatically
});
```

---

## Connecting to a Real Backend

### Step 1: Replace Mock Function

In `/src/app/components/student-view.tsx`, change line 38:

```typescript
// Current (mock):
const result = await mockUploadStudentAssignment(

// Change to (real upload):
const result = await uploadStudentAssignment(
```

Then update the import:

```typescript
import { uploadStudentAssignment } from '../utils/file-upload';
```

### Step 2: Configure Backend Endpoint

In `/src/app/utils/file-upload.ts`, update the endpoint URL:

```typescript
// Line 98 and line 149
const uploadEndpoint = 'https://your-backend.com/api/upload';
```

### Step 3: Add Authentication (Optional)

If your backend requires authentication, uncomment these lines in `file-upload.ts`:

```typescript
const token = localStorage.getItem('authToken');
if (token) {
  xhr.setRequestHeader('Authorization', `Bearer ${token}`);
}
```

---

## Backend Implementation Examples

### Node.js (Express + Multer)

```javascript
const express = require('express');
const multer = require('multer');
const path = require('path');

const app = express();

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    // Only accept .zip files
    if (path.extname(file.originalname) === '.zip') {
      cb(null, true);
    } else {
      cb(new Error('Only .zip files are allowed'));
    }
  }
});

// Upload endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    const { firstName, lastName, studentNumber, assignmentCode } = req.body;
    const file = req.file;

    // Validate data
    if (!file || !firstName || !lastName || !studentNumber || !assignmentCode) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Save to database, process file, etc.
    console.log('File uploaded:', {
      filename: file.filename,
      size: file.size,
      student: `${firstName} ${lastName}`,
      studentNumber,
      assignmentCode
    });

    res.json({
      success: true,
      message: 'Assignment uploaded successfully',
      data: {
        submissionId: `SUB-${Date.now()}`,
        filename: file.originalname,
        uploadedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

### Python (Flask)

```python
from flask import Flask, request, jsonify
from werkzeug.utils import secure_filename
import os
from datetime import datetime

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max

ALLOWED_EXTENSIONS = {'zip'}

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/api/upload', methods=['POST'])
def upload_file():
    try:
        # Check if file is present
        if 'file' not in request.files:
            return jsonify({
                'success': False,
                'message': 'No file provided'
            }), 400

        file = request.files['file']
        
        # Validate file
        if file.filename == '' or not allowed_file(file.filename):
            return jsonify({
                'success': False,
                'message': 'Invalid file type. Only .zip files allowed'
            }), 400

        # Get form data
        first_name = request.form.get('firstName')
        last_name = request.form.get('lastName')
        student_number = request.form.get('studentNumber')
        assignment_code = request.form.get('assignmentCode')

        # Validate form data
        if not all([first_name, last_name, student_number, assignment_code]):
            return jsonify({
                'success': False,
                'message': 'Missing required fields'
            }), 400

        # Save file
        filename = secure_filename(file.filename)
        unique_filename = f"{datetime.now().timestamp()}-{filename}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        file.save(filepath)

        # Process and save to database
        submission_id = f"SUB-{int(datetime.now().timestamp())}"
        
        return jsonify({
            'success': True,
            'message': 'Assignment uploaded successfully',
            'data': {
                'submissionId': submission_id,
                'filename': filename,
                'uploadedAt': datetime.now().isoformat()
            }
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

if __name__ == '__main__':
    os.makedirs('uploads', exist_ok=True)
    app.run(debug=True, port=3000)
```

### PHP (Laravel)

```php
<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class UploadController extends Controller
{
    public function upload(Request $request)
    {
        try {
            // Validate request
            $validated = $request->validate([
                'file' => 'required|file|mimes:zip|max:16384', // 16MB max
                'firstName' => 'required|string',
                'lastName' => 'required|string',
                'studentNumber' => 'required|string',
                'assignmentCode' => 'required|string',
            ]);

            // Get uploaded file
            $file = $request->file('file');
            
            // Generate unique filename
            $filename = time() . '-' . $file->getClientOriginalName();
            
            // Store file
            $path = $file->storeAs('uploads', $filename);

            // Save to database
            $submissionId = 'SUB-' . time();

            return response()->json([
                'success' => true,
                'message' => 'Assignment uploaded successfully',
                'data' => [
                    'submissionId' => $submissionId,
                    'filename' => $file->getClientOriginalName(),
                    'uploadedAt' => now()->toISOString(),
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }
}
```

---

## Testing the Upload

### 1. Using the Mock Function (Current)

The app currently uses `mockUploadStudentAssignment` which simulates an upload without sending data to a server. This is perfect for:
- Development and testing
- Demonstrating UI/UX
- Testing without a backend

### 2. Testing with a Real Backend

Once you have a backend running:

1. Update the endpoint URL in `file-upload.ts`
2. Switch from mock to real upload function
3. Test with the browser's Network tab to see the multipart request

### 3. Inspecting the Request

Open Chrome DevTools → Network tab → Submit a file → Click the request:

**Headers:**
```
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary...
```

**Form Data (Preview):**
```
file: (binary)
firstName: John
lastName: Doe
studentNumber: 12345
assignmentCode: ABC123
```

---

## Common Issues and Solutions

### ❌ Issue 1: "Content-Type is not multipart/form-data"

**Wrong:**
```typescript
fetch(url, {
  method: 'POST',
  headers: {
    'Content-Type': 'multipart/form-data' // ❌ Missing boundary!
  },
  body: formData
});
```

**Correct:**
```typescript
fetch(url, {
  method: 'POST',
  body: formData // ✅ Browser sets Content-Type automatically
});
```

### ❌ Issue 2: "File is empty on server"

Make sure the FormData key matches what your backend expects:

```typescript
formData.append('file', file); // Backend must expect 'file'
```

### ❌ Issue 3: CORS Errors

Your backend needs CORS headers:

```javascript
// Express.js
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});
```

### ❌ Issue 4: File Size Limit

Configure both frontend and backend:

**Frontend:**
```typescript
if (file.size > 16 * 1024 * 1024) { // 16MB
  alert('File too large!');
  return;
}
```

**Backend (Express):**
```javascript
app.use(express.json({ limit: '16mb' }));
app.use(express.urlencoded({ limit: '16mb', extended: true }));
```

---

## Advanced Features

### Add File Validation

```typescript
const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
  const file = event.target.files?.[0];
  if (!file) return;

  // Check file type
  if (!file.name.endsWith('.zip')) {
    alert('Only .zip files are allowed');
    return;
  }

  // Check file size (16MB max)
  const maxSize = 16 * 1024 * 1024;
  if (file.size > maxSize) {
    alert('File size must be less than 16MB');
    return;
  }

  setSelectedFile(file);
};
```

### Add Drag and Drop

```typescript
const handleDrop = (e: React.DragEvent) => {
  e.preventDefault();
  const file = e.dataTransfer.files[0];
  if (file && file.name.endsWith('.zip')) {
    setSelectedFile(file);
  }
};

// In JSX:
<div
  onDrop={handleDrop}
  onDragOver={(e) => e.preventDefault()}
  className="border-2 border-dashed..."
>
```

### Add Upload Cancellation

```typescript
let uploadController: AbortController;

const handleSubmit = async () => {
  uploadController = new AbortController();
  
  await fetch(url, {
    method: 'POST',
    body: formData,
    signal: uploadController.signal
  });
};

const handleCancel = () => {
  uploadController?.abort();
};
```

---

## Summary

**What you have now:**
- ✅ Complete multipart upload implementation
- ✅ Progress tracking
- ✅ Error handling
- ✅ Mock function for testing
- ✅ TypeScript type safety

**To connect to a real backend:**
1. Replace `mockUploadStudentAssignment` with `uploadStudentAssignment`
2. Update the endpoint URL in `file-upload.ts`
3. Implement the backend endpoint (see examples above)
4. Test and deploy!

The multipart request is already properly configured. The browser will automatically:
- Set the correct `Content-Type` header with boundary
- Encode the file as binary data
- Format all fields according to multipart/form-data spec

Your backend just needs to accept the multipart request and parse it using the appropriate library for your platform (Multer, Werkzeug, etc.).
