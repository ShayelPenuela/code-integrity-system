import os # Imports the os module to handle file paths, directories, and checking for existence
import zipfile # Imports the zipfile module to create the repository archive required by the engine
import engine # Imports your custom engine.py script so we can access its comparison logic

def get_files_from_uploads(folder_name="Uploads"): # Defines a function to read files from a specific folder
    # Checks if the 'Uploads' folder exists in the current directory
    if not os.path.exists(folder_name): 
        # Creates the folder if it does not exist so the user has a place to put their files
        os.makedirs(folder_name) 
        # Prints a helpful message telling the user to add files and run the script again
        print(f"Created '{folder_name}' directory. Please add your source files to it and run this script again.") 
        # Returns an empty list since there are no files yet
        return [] 
        
    # Initializes an empty list to store the valid file paths we find
    file_list = [] 
    # Iterates over every item inside the 'Uploads' folder
    for filename in os.listdir(folder_name): 
        # Checks if the file is a C, C++, or Java file to ignore unrelated documents
        if filename.endswith(('.c', '.cpp', '.java')): 
            # Constructs the full relative path (e.g., 'Uploads/student_A.java') and adds it to the list
            file_list.append(os.path.join(folder_name, filename)) 
            
    # Returns the list of valid file paths
    return file_list 

def build_repository(file_list, zip_name="test_submissions.zip"): # Defines a function to bundle the test files
    # Opens a new zip archive file in write mode ('w')
    with zipfile.ZipFile(zip_name, 'w') as zipf: 
        # Iterates through the provided list of file paths
        for file_path in file_list: 
            # Writes the file into the zip. 'arcname' strips the 'Uploads/' prefix so the zip is clean inside
            zipf.write(file_path, arcname=os.path.basename(file_path)) 
    # Returns the name of the created zip file for reference
    return zip_name 

def run_demo(): # Defines the main function that orchestrates the entire sequence
    # Defines the name of the folder we want to pull from
    upload_dir = "Uploads" 
    
    # Calls our function to get all valid code files from the Uploads folder
    files_to_test = get_files_from_uploads(upload_dir) 
    
    # Checks if there are enough files to actually run a comparison
    if len(files_to_test) < 2: 
        # Stops the script if there are less than 2 files, as you can't compare a file to nothing
        print(f"Not enough files in '{upload_dir}' to compare. Please add at least two code files.") 
        return 
        
    # Defines the name for the repository zip file we are about to create
    repo_filename = "test_submissions.zip" 
    # Defines the exact name for the output text report that the engine will generate
    report_filename = "final_similarity_report.txt" 
    
    # Prints a status message to the console to let the user know what is happening
    print(f"Bundling {len(files_to_test)} files from '{upload_dir}' into {repo_filename}...") 
    
    # Calls the build function to zip the specified files into the repository archive
    build_repository(files_to_test, repo_filename) 
    
    # Prints a status message indicating the main engine comparison is starting
    print("Running the batch comparison engine with line-by-line analysis...") 
    
    # Calls the batch comparison function from engine.py, passing the zip file and the desired text report name
    engine.compare_all_in_zip(repo_filename, report_filename) 
    
    # Prints a status message indicating the analysis successfully finished
    print(f"Analysis complete! Reading results directly from {report_filename}:\n") 
    
    # Opens the newly generated text report in read mode ('r') so we can display it instantly
    with open(report_filename, 'r') as report: 
        # Reads the entire content of the text file and prints it to the console
        print(report.read()) 
        
    # Note: We do not clean up the Uploads folder so the user doesn't lose their original files!

# Standard Python boilerplate to ensure the script only executes if run directly
if __name__ == "__main__": 
    # Calls the main demo sequence
    run_demo()