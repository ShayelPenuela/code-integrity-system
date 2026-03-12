import os # Imports the os module, allowing the script to handle file paths and file deletion
import zipfile # Imports the zipfile module to create the repository archive required by the engine
import engine # Imports your custom engine.py script so we can access its comparison logic
import ast
from pathlib import Path
import html_report
import argparse


def generate_sample_files(): # Defines a function to create temporary sample code files for the test run
    # Creates a dictionary where keys are the dummy filenames and values are the raw source code
    samples = { 
        # A basic Java file to act as our baseline
        'student_A.java': "public class MathUtils {\n public int add(int a, int b) {\n return a + b;\n }\n}", 
        # A Java file highly similar to student_A (only variable names changed)
        'student_B.java': "public class MathUtils {\n public int add(int x, int y) {\n return x + y;\n }\n}", 
        # A Java file partially similar to student_A (different method, but similar structure)
        'student_C.java': "public class MathUtils {\n public int multiply(int a, int b) {\n return a * b;\n }\n}", 
        # A completely different C++ file to test language handling and ensure a 0% match
        'student_D.cpp': "#include <iostream>\n int main() {\n std::cout << \"Hello\";\n return 0;\n }" 
    } 
    
    # Iterates through the dictionary's key-value pairs to physically create the files
    for filename, content in samples.items(): 
        # Opens each file in write mode ('w'), creating it if it doesn't exist
        with open(filename, 'w') as f: 
            # Writes the sample code string into the newly created file
            f.write(content) 
            
    # Returns a list containing just the filenames (keys) so we know what to zip later
    return list(samples.keys()) 

def build_repository(file_list, zip_name="test_submissions.zip"): # Defines a function to bundle the test files
    # Opens a new zip archive file in write mode ('w')
    with zipfile.ZipFile(zip_name, 'w') as zipf: 
        # Iterates through the provided list of filenames
        for file in file_list: 
            # Writes each individual file into the zip archive
            zipf.write(file) 
    # Returns the name of the created zip file for reference
    return zip_name 

def cleanup_samples(file_list): # Defines a function to delete the temporary sample files after the test
    # Iterates through the list of generated sample filenames
    for file in file_list: 
        # Checks if the file actually exists on the disk to prevent crash errors
        if os.path.exists(file): 
            # Uses the os module to delete the file, keeping the directory clean
            os.remove(file) 

def _load_path_list(files_list_path: str):
    """Load a Python list of relative file paths, allowing '#' comments.

    We strip blank lines and lines that start with '#', then literal_eval the rest.
    This lets you document your lists without breaking the runner.
    """
    text = Path(files_list_path).read_text(encoding='utf-8-sig')
    lines = []
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith('#'):
            continue
        lines.append(line)
    filtered = "\n".join(lines)
    try:
        data = ast.literal_eval(filtered)
    except Exception as e:
        raise ValueError(f"Failed to parse {files_list_path}. Keep it as a Python list of quoted paths. Error: {e}")
    if not isinstance(data, list):
        raise ValueError("Files list must evaluate to a Python list of strings.")
    return data


def run_demo(files_list_path='assignment4_files_list.txt', html_out_dir='html_report'): # Defines the main function that orchestrates the entire test sequence
    
    # =========================================================================================
    # ADD YOUR OWN FILES HERE:
    # To test your own real assignments instead of the auto-generated ones:
    # 1. Place your .java, .cpp, or .c files in the same folder as this script.
    # 2. Comment out the 'files_to_test = generate_sample_files()' line below.
    # 3. Uncomment the line below and add your exact filenames to the list.
    #
    files_to_test = _load_path_list(files_list_path)
    using_samples = False
    # =========================================================================================
    
    # Generates the fake sample files and stores their names in a list (Comment this out if using your own files)
    #files_to_test = generate_sample_files()
    # Defines the name for the repository zip file we are about to create
    repo_filename = "test_submissions.zip" 
    # Defines the exact name for the output text report that the engine will generate
    report_filename = "final_similarity_report.txt" 
    
    # Prints a status message to the console to let the user know what is happening
    print(f"Bundling {len(files_to_test)} files into {repo_filename}...") 
    
    # Calls the build function to zip the specified files into the repository archive
    build_repository(files_to_test, repo_filename) 
    
    # Prints a status message indicating the main engine comparison is starting
    print("Running the N-to-N batch comparison engine...") 
    
    # Calls the batch comparison function from engine.py, passing the zip file and the desired text report name
    engine.compare_all_in_zip(repo_filename, report_filename, use_new_tokenizer=True) 
    
    # Prints a status message indicating the analysis successfully finished
    print(f"Analysis complete! Reading results directly from {report_filename}:\n") 
    
    # Opens the newly generated text report in read mode ('r') so we can display it instantly
    with open(report_filename, 'r') as report: 
        # Reads the entire content of the text file and prints it to the console
        print(report.read()) 
        # Generate HTML side-by-side report
        print("Generating HTML side-by-side report...")
        html_index = html_report.generate(files_to_test, out_dir=html_out_dir, top_n=50, min_similarity=0.0)
        print(f"HTML report saved to {html_index}")
        
    # Calls the cleanup function to delete the raw .java and .cpp sample files from the disk
    if using_samples:
        cleanup_samples(files_to_test)
    # (Note: We intentionally do NOT delete the .zip or the .txt report, so you can inspect them manually after the script finishes)

# Standard Python boilerplate to ensure the script only executes if run directly (not if imported)
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="N-to-N similarity demo runner")
    parser.add_argument("--files-list", default="assignment4_files_list.txt", help="Path to a file containing a Python list of relative source file paths")
    parser.add_argument("--out-dir", default="html_report", help="Output directory for the HTML side-by-side report")
    args = parser.parse_args()
    run_demo(files_list_path=args.files_list, html_out_dir=args.out_dir)
