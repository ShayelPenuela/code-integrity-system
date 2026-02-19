import zipfile # Imports the zipfile module to allow reading files directly from a compressed archive
import re # Imports the regular expression module, which is essential for stripping comments and identifying tokens
import hashlib # Imports the hashlib module to generate unique, anonymous identifiers for each file

def anonymize_identifier(filename): # Defines a function that takes a filename and returns an anonymized string
    # Creates an MD5 hash object
    hash_object = hashlib.md5() 
    # Encodes the filename string into bytes and feeds it to the hash object
    hash_object.update(filename.encode('utf-8')) 
    # Returns the hexadecimal representation of the hash, ensuring the original name is hidden
    return hash_object.hexdigest() 

def extract_tokens(source_code): # Defines a function to clean the source code and extract meaningful tokens
    # Uses regex to find and remove multi-line block comments (/* ... */) common in C, C++, and Java
    code_no_block_comments = re.sub(r'/\*.*?\*/', '', source_code, flags=re.DOTALL) 
    # Uses regex to find and remove single-line comments (// ...) common in the required languages
    code_no_comments = re.sub(r'//.*', '', code_no_block_comments) 
    # Uses regex to find all alphanumeric sequences (words/variables/keywords), ignoring punctuation and whitespace
    tokens = re.findall(r'\b\w+\b', code_no_comments) 
    # Converts all tokens to lowercase to ensure the comparison is case-insensitive
    lowercase_tokens = [token.lower() for token in tokens] 
    # Returns the final list of normalized tokens
    return lowercase_tokens 

def generate_ngrams(tokens, ngram_size=5): # Redefined function to accept ngram_size, defaulting to 5 instead of 3
    # Initializes an empty list to store the generated token sequences
    ngrams = [] 
    # Iterates through the token list, stopping so it doesn't go out of bounds based on the custom size
    for i in range(len(tokens) - ngram_size + 1): 
        # Slices the list to grab a sequence of tokens exactly matching the ngram_size
        sequence = tokens[i:i+ngram_size] 
        # Joins the sequence of tokens into a single space-separated string for easy hashing/comparison
        ngram_string = " ".join(sequence) 
        # Appends the resulting n-gram string to our master list
        ngrams.append(ngram_string) 
    # Converts the list to a mathematical set to remove duplicates and prepare for intersection math
    return set(ngrams) 

def compare_against_zip(target_file_path, zip_repository_path, ngram_size=5): # Added ngram_size as an argument to the main engine function
    # Reads the target file from the local file system in read-only mode
    with open(target_file_path, 'r', encoding='utf-8') as f: 
        # Reads the entire content of the target file into a string variable
        target_content = f.read() 
        
    # Extracts the raw tokens from the target file's source code
    target_tokens = extract_tokens(target_content) 
    # Generates n-grams from the target tokens, explicitly passing our custom ngram_size down
    target_ngrams = generate_ngrams(target_tokens, ngram_size) 
    
    # Initializes an empty list to store the final similarity results
    results = [] 
    
    # Opens the provided zip file repository in read-only mode
    with zipfile.ZipFile(zip_repository_path, 'r') as archive: 
        # Iterates through every file name contained within the zip archive
        for archived_filename in archive.namelist(): 
            # Checks if the current file has a C, C++, or Java extension to ignore unrelated files
            if archived_filename.endswith(('.c', '.cpp', '.java')): 
                # Opens the specific source code file from within the zip archive
                with archive.open(archived_filename) as archived_file: 
                    # Reads and decodes the byte content of the archived file into a UTF-8 string
                    archived_content = archived_file.read().decode('utf-8', errors='ignore') 
                    
                # Extracts the raw tokens from the archived file's source code
                archived_tokens = extract_tokens(archived_content) 
                # Generates n-grams for the archived file, explicitly passing the custom ngram_size down
                archived_ngrams = generate_ngrams(archived_tokens, ngram_size) 
                
                # Calculates the mathematical Jaccard similarity index between the two n-gram sets
                sim_index = calculate_similarity_index(target_ngrams, archived_ngrams) 
                
                # Generates an anonymous identifier to maintain confidentiality regulations
                anon_id = anonymize_identifier(archived_filename) 
                
                # Appends a dictionary containing the anonymous ID and the similarity score to the results list
                results.append({'anonymized_id': anon_id, 'similarity_index': sim_index}) 
                
    # Sorts the final results list in descending order based on the similarity index
    results.sort(key=lambda x: x['similarity_index'], reverse=True) 
    # Returns the final, sorted list of similarity analyses
    return results

def calculate_similarity_index(set_a, set_b): # Defines a function to calculate the Jaccard similarity between two sets
    # Checks if both sets are empty to avoid division by zero errors
    if not set_a and not set_b: 
        # Returns 0.0 similarity if neither file contained any usable tokens
        return 0.0 
    # Calculates the mathematical intersection (shared n-grams) between the two sets
    intersection = set_a.intersection(set_b) 
    # Calculates the mathematical union (total unique n-grams) of both sets combined
    union = set_a.union(set_b) 
    # Divides the number of shared n-grams by the total number of unique n-grams
    similarity = len(intersection) / len(union) 
    # Returns the final similarity index as a float between 0.0 and 1.0
    return similarity 


# Example usage block (guarded to only run if the script is executed directly)
if __name__ == "__main__": 
    # Defines a dummy path for the target submission file
    target = "student_submission.java" 
    # Defines a dummy path for the repository zip file
    repository = "previous_years_repo.zip" 
    # Prints a placeholder message indicating execution has started
    print("Running engine...") 
    # In the real scenario, you would call compare_against_zip(target, repository) here and print the results
