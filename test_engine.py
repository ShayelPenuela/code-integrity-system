import zipfile # Imports the zipfile library to allow the script to create the required repository archive
import os # Imports the os library to handle file paths and the deletion of the zip file after the test
import engine # Imports the custom comparison engine we created previously (must be saved as engine.py)

def prepare_repository(): # Defines a function to bundle our sample files into a zip archive
    # Opens a new zip archive named repository.zip in write mode ('w')
    with zipfile.ZipFile('repository.zip', 'w') as zipf: # Creates a context manager for the zip file
        # Writes the similar Java file into the zip archive
        zipf.write('repo_match.java') # Adds repo_match.java to the zip
        # Writes the completely different C++ file into the zip archive
        zipf.write('repo_different.cpp') # Adds repo_different.cpp to the zip
    # Prints a confirmation message to the console
    print("Created repository.zip containing past submissions.") # Outputs status to the user

def run_test(): # Defines the main function to execute the engine test
    # Defines a string variable holding the name of the target file we want to check
    target_file = 'target_submission.java' # Assigns the target filename
    # Defines a string variable holding the name of the zip repository
    repo_zip = 'repository.zip' # Assigns the repository filename
    
    # Prints a message indicating the engine is starting its analysis
    print(f"Comparing '{target_file}' against '{repo_zip}'...") # Outputs status to the user
    
    # Calls the compare_against_zip function from our engine.py file and stores the returned list
    results = engine.compare_against_zip(target_file, repo_zip) # Executes the core comparison logic
    
    # Prints a header for the final output
    print("\n--- Final Analysis Results ---") # Outputs a visual separator
    
    # Initiates a loop to iterate through every dictionary in the results list
    for result in results: # Loops through each analyzed file's result
        # Extracts the anonymized identifier from the current result dictionary
        anon_id = result['anonymized_id'] # Gets the hash string
        # Extracts the similarity index (a float) from the current result dictionary
        sim_score = result['similarity_index'] # Gets the float score
        # Prints the anonymized ID and the similarity score formatted to two decimal places
        print(f"ID: {anon_id} | Similarity: {sim_score:.2f}") # Outputs the formatted result row
        
def cleanup(): # Defines a function to remove the zip file created for the test
    # Checks if the repository.zip file exists in the current directory
    if os.path.exists('repository.zip'): # Validates the file path
        # Deletes the repository.zip file using the os library
        os.remove('repository.zip') # Removes the file from the disk
        # Prints a confirmation message that the cleanup was successful
        print("\nCleaned up repository.zip file.") # Outputs status to the user

# The standard Python boilerplate to ensure the script only runs when executed directly
if __name__ == "__main__": # Checks the execution context
    # Calls the function to create the zip file
    prepare_repository() # Executes the preparation phase
    # Calls the function to run the engine and print results
    run_test() # Executes the testing phase
    # Calls the function to delete the zip file
    cleanup() # Executes the cleanup phase
