import zipfile # Imports the zipfile module to allow reading files directly from a compressed archive
import re # Imports the regular expression module, which is essential for stripping comments and identifying tokens
import hashlib # Imports the hashlib module to generate unique, anonymous identifiers for each file
import itertools # Imports itertools to easily generate all unique pairs of files for comparison without redundancy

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

def generate_ngrams(tokens, ngram_size=5): # Defines a function to accept ngram_size, defaulting to 5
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

def compare_all_in_zip(zip_repository_path, output_text_file, ngram_size=5): # Defines the new batch comparison function
    # Initializes a dictionary to store the n-grams for each file to avoid processing the same file twice
    file_data = {} 
    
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
                tokens = extract_tokens(archived_content) 
                # Generates a set of n-grams from the file's tokens
                ngrams = generate_ngrams(tokens, ngram_size) 
                # Generates an anonymous identifier for the file to comply with confidentiality rules
                anon_id = anonymize_identifier(archived_filename) 
                
                # Stores the generated n-gram set in the dictionary using the anonymized ID as the key
                file_data[anon_id] = ngrams 
                
    # Extracts a list of all the anonymized file IDs we just processed and stored
    file_ids = list(file_data.keys()) 
    # Initializes an empty list to store the final comparison results
    results = [] 
    
    # Iterates through every unique pair of file IDs using itertools.combinations (e.g., pairs A-B, A-C, B-C)
    for id1, id2 in itertools.combinations(file_ids, 2): 
        # Calculates the Jaccard similarity index between the two files' n-gram sets
        sim_index = calculate_similarity_index(file_data[id1], file_data[id2]) 
        # Converts the raw 0.0-1.0 index into a clean 0-100 percentage
        similarity_percentage = sim_index * 100 
        # Appends a tuple containing both IDs and their similarity percentage to the results list
        results.append((id1, id2, similarity_percentage)) 
        
    # Sorts the final results list in descending order based on the similarity percentage (highest matches first)
    results.sort(key=lambda x: x[2], reverse=True) 
    
    # Opens the specified output text file in write mode ('w') to generate the report
    with open(output_text_file, 'w', encoding='utf-8') as out_file: 
        # Writes a header title to the text file
        out_file.write("--- All-to-All File Comparison Results ---\n") 
        # Writes the total number of files processed to the text file
        out_file.write(f"Total files analyzed: {len(file_ids)}\n") 
        # Writes the total number of unique pairwise comparisons made
        out_file.write(f"Total comparisons made: {len(results)}\n\n") 
        
        # Iterates through the sorted results list
        for id1, id2, perc in results: 
            # Writes the formatted result string to the file, showing the two IDs and their percentage match
            out_file.write(f"File [{id1}] vs File [{id2}] -> Similarity: {perc:.2f}%\n") 
            
    # Returns the raw results list to the main program, just in case it is needed for further logic
    return results 

# Example usage block (guarded to only run if the script is executed directly)
if __name__ == "__main__": 
    # Defines a dummy path for the repository zip file containing all student submissions
    repository = "all_submissions.zip" 
    # Defines the filename for the output text report
    output_report = "comparison_results.txt" 
    
    # Prints a placeholder message indicating execution has started
    print(f"Running engine to compare all files in {repository}...") 
    # In a real scenario, you would execute the function here:
    # compare_all_in_zip(repository, output_report)
    # print(f"Analysis complete. Results saved to {output_report}")