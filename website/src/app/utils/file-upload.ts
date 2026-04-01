/**
 * File Upload Utility
 * Handles multipart/form-data file uploads to a backend server
 */

export interface UploadResponse {
  success: boolean;
  message: string;
  data?: any;
}

export interface StudentSubmissionData {
  file: File;
  firstName: string;
  lastName: string;
  studentNumber: string;
  assignmentCode: string;
}

function getUploadEndpoint(): string {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();
  if (baseUrl) {
    return `${baseUrl.replace(/\/$/, '')}/upload`;
  }
  return 'http://localhost:5000/upload';
}

/**
 * Uploads a student assignment using multipart/form-data
 * 
 * This function demonstrates proper multipart file upload:
 * 1. Creates a FormData object to hold file and form fields
 * 2. Appends the file and all metadata
 * 3. Sends as multipart/form-data (browser sets Content-Type automatically)
 * 4. Includes proper error handling
 * 
 * @param submissionData - The student's submission data including file and form fields
 * @param onProgress - Optional callback for upload progress (0-100)
 * @returns Promise with upload response
 */
export async function uploadStudentAssignment(
  submissionData: StudentSubmissionData,
  onProgress?: (progress: number) => void
): Promise<UploadResponse> {
  try {
    // Create FormData object - this automatically sets Content-Type to multipart/form-data
    const formData = new FormData();
    
    // Append the file (this is the binary data)
    formData.append('file', submissionData.file);
    
    // Append all text fields
    formData.append('firstName', submissionData.firstName);
    formData.append('lastName', submissionData.lastName);
    formData.append('studentNumber', submissionData.studentNumber);
    formData.append('assignmentCode', submissionData.assignmentCode);
    
    // Add timestamp
    formData.append('submissionTime', new Date().toISOString());

    // Create XMLHttpRequest for progress tracking
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      // Track upload progress
      if (onProgress) {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const percentComplete = (e.loaded / e.total) * 100;
            onProgress(Math.round(percentComplete));
          }
        });
      }

      // Handle completion
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText);
            resolve({
              success: true,
              message: 'Assignment uploaded successfully',
              data: response,
            });
          } catch (error) {
            resolve({
              success: true,
              message: 'Assignment uploaded successfully',
              data: { status: xhr.status },
            });
          }
        } else {
          resolve({
            success: false,
            message: `Upload failed with status ${xhr.status}`,
          });
        }
      });

      // Handle errors
      xhr.addEventListener('error', () => {
        reject({
          success: false,
          message: 'Network error occurred during upload',
        });
      });

      xhr.addEventListener('abort', () => {
        reject({
          success: false,
          message: 'Upload was cancelled',
        });
      });

      // IMPORTANT: Replace this URL with your actual backend endpoint
      // Examples:
      // - Local development: 'http://localhost:3000/api/upload'
      // - Production: 'https://your-domain.com/api/upload'
      const uploadEndpoint = getUploadEndpoint();

      // Open connection
      xhr.open('POST', uploadEndpoint, true);

      // DO NOT set Content-Type header manually!
      // The browser automatically sets it to 'multipart/form-data' with boundary
      // xhr.setRequestHeader('Content-Type', 'multipart/form-data'); // ❌ WRONG!

      // Optional: Add authentication token if needed
      // const token = localStorage.getItem('authToken');
      // if (token) {
      //   xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      // }

      // Send the request
      xhr.send(formData);
    });
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Alternative implementation using fetch API (simpler but no progress tracking)
 */
export async function uploadStudentAssignmentFetch(
  submissionData: StudentSubmissionData
): Promise<UploadResponse> {
  try {
    const formData = new FormData();
    formData.append('file', submissionData.file);
    formData.append('firstName', submissionData.firstName);
    formData.append('lastName', submissionData.lastName);
    formData.append('studentNumber', submissionData.studentNumber);
    formData.append('assignmentCode', submissionData.assignmentCode);
    formData.append('submissionTime', new Date().toISOString());

    // IMPORTANT: Replace with your actual backend endpoint
    const uploadEndpoint = getUploadEndpoint();

    const response = await fetch(uploadEndpoint, {
      method: "POST",
      body: formData,
      // DO NOT set Content-Type header - browser sets it automatically with boundary
      // headers: {
      //   'Content-Type': 'multipart/form-data', // ❌ WRONG!
      // },
    });

    if (response.ok) {
      const data = await response.json();
      return {
        success: true,
        message: 'Assignment uploaded successfully',
        data,
      };
    } else {
      return {
        success: false,
        message: `Upload failed with status ${response.status}`,
      };
    }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Mock upload function for development/testing
 * Simulates a server upload without actually sending data
 */
export async function mockUploadStudentAssignment(
  submissionData: StudentSubmissionData,
  onProgress?: (progress: number) => void
): Promise<UploadResponse> {
  // Simulate upload progress
  if (onProgress) {
    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 100));
      onProgress(i);
    }
  } else {
    // Just wait a bit to simulate upload
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Simulate successful response
  return {
    success: true,
    message: 'Assignmensdsdsdsdst uploaded successfully (mock)',
    data: {
      submissionId: `SUB-${Date.now()}`,
      fileName: submissionData.file.name,
      fileSize: submissionData.file.size,
      studentName: `${submissionData.firstName} ${submissionData.lastName}`,
      studentNumber: submissionData.studentNumber,
      assignmentCode: submissionData.assignmentCode,
      submissionTime: new Date().toISOString(),
    },
  };
}
