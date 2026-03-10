import zipfile # Imports the zipfile module to allow reading files directly from a compressed archive
import re # Imports the regular expression module, essential for stripping comments and identifying tokens
import itertools # Imports itertools to easily generate all unique pairs of files for comparison
import os # Imports the OS module to extract the clean filename

def get_real_identifier(filepath): # Defines a function to return the actual filename
    # Uses os.path.basename to strip away any internal zip folder structure, leaving just the file name itself
    return os.path.basename(filepath) 

def extract_tokens(source_code): # Defines a function to clean the source code and extract meaningful tokens
    # Uses regex to find and remove multi-line block comments (/* ... */)
    code_no_block_comments = re.sub(r'/\*.*?\*/', '', source_code, flags=re.DOTALL) 
    # Uses regex to find and remove single-line comments (// ...)
    code_no_comments = re.sub(r'//.*', '', code_no_block_comments) 
    # Uses regex to find all alphanumeric sequences (words/variables/keywords), ignoring punctuation
    tokens = re.findall(r'\b\w+\b', code_no_comments) 
    # Converts all tokens to lowercase to ensure the comparison is case-insensitive
    lowercase_tokens = [token.lower() for token in tokens] 
    # Returns the final list of normalized tokens
    return lowercase_tokens 

def generate_ngrams(tokens, ngram_size=5): # Defines a function to group tokens into n-grams
    # Initializes an empty list to store the generated token sequences
    ngrams = [] 
    # Iterates through the token list to build sequences
    for i in range(len(tokens) - ngram_size + 1): 
        # Slices the list to grab a sequence of tokens
        sequence = tokens[i:i+ngram_size] 
        # Joins the sequence of tokens into a single space-separated string
        ngram_string = " ".join(sequence) 
        # Appends the resulting n-gram string to our master list
        ngrams.append(ngram_string) 
    # Converts the list to a mathematical set to remove duplicates
    return set(ngrams) 

def calculate_similarity_index(set_a, set_b): # Defines a function to calculate the Jaccard similarity
    # Checks if both sets are empty to avoid division by zero errors
    if not set_a and not set_b: return 0.0 
    # Calculates the mathematical intersection (shared items)
    intersection = set_a.intersection(set_b) 
    # Calculates the mathematical union (total unique items)
    union = set_a.union(set_b) 
    # Divides shared items by total items for the index score
    return len(intersection) / len(union) 

def find_highly_similar_lines(lines_a, lines_b, threshold=0.80): # Defines a new function to compare files line-by-line
    # Initializes an empty list to hold the tuple data for matching lines
    line_matches = [] 
    # Iterates through every line in the first file, keeping track of the line number (i)
    for i, line_a in enumerate(lines_a): 
        # Extracts tokens specifically for this single line
        tokens_a = set(extract_tokens(line_a)) 
        # Ignores lines with fewer than 3 tokens (like single brackets '}' or simple returns) to reduce noise
        if len(tokens_a) < 3: continue 
        
        # Iterates through every line in the second file, keeping track of the line number (j)
        for j, line_b in enumerate(lines_b): 
            # Extracts tokens specifically for this single line
            tokens_b = set(extract_tokens(line_b)) 
            # Ignores short, noisy lines
            if len(tokens_b) < 3: continue 
            
            # Calculates the similarity of just these two lines
            sim = calculate_similarity_index(tokens_a, tokens_b) 
            
            # If the similarity between the two lines is strictly greater than our target (80%)
            if sim > threshold: 
                # Appends the line numbers (offset by +1 since lists start at 0) and the percentage score
                line_matches.append((i+1, j+1, sim * 100)) 
                
    # Returns the list of all found line matches
    return line_matches 

def compare_all_in_zip(zip_repository_path, output_text_file, ngram_size=5): # Main batch comparison function
    # Dictionary to store n-grams and raw lines for each file
    file_data = {} 
    
    # Opens the zip archive
    with zipfile.ZipFile(zip_repository_path, 'r') as archive: 
        # Iterates through files in the zip
        for archived_filename in archive.namelist(): 
            if archived_filename.endswith(('.c', '.cpp', '.java')): 
                with archive.open(archived_filename) as archived_file: 
                    # Reads file content
                    archived_content = archived_file.read().decode('utf-8', errors='ignore') 
                    
                # Extracts overarching tokens and ngrams for the whole file comparison
                tokens = extract_tokens(archived_content) 
                ngrams = generate_ngrams(tokens, ngram_size) 
                
                # Splits the raw content into a list of individual lines for the line-by-line comparison
                lines = archived_content.splitlines() 
                
                # Retrieves the actual filename
                real_id = get_real_identifier(archived_filename) 
                
                # Stores BOTH the ngrams and the list of lines under the real ID
                file_data[real_id] = {'ngrams': ngrams, 'lines': lines} 
                
    # Gets all real file IDs
    file_ids = list(file_data.keys()) 
    # List for final results
    results = [] 
    
    # Compares every unique pair
    for id1, id2 in itertools.combinations(file_ids, 2): 
        # Calculates overall Jaccard similarity index
        sim_index = calculate_similarity_index(file_data[id1]['ngrams'], file_data[id2]['ngrams']) 
        similarity_percentage = sim_index * 100 
        
        # Calls our new function to find exactly which lines matched above 80%
        matching_lines = find_highly_similar_lines(file_data[id1]['lines'], file_data[id2]['lines'])
        
        # Appends the IDs, overall score, and line matches to the results
        results.append((id1, id2, similarity_percentage, matching_lines)) 
        
    # Sorts the results list descending based on overall similarity
    results.sort(key=lambda x: x[2], reverse=True) 
    
    # Writes the detailed output text report
    with open(output_text_file, 'w', encoding='utf-8') as out_file: 
        out_file.write("--- Detailed Similarity & Academic Integrity Report ---\n") 
        out_file.write(f"Total files analyzed: {len(file_ids)}\n") 
        out_file.write(f"Total comparisons made: {len(results)}\n\n") 
        
        # Iterates through the sorted results
        for id1, id2, perc, matching_lines in results: 
            # Writes the overall comparison header
            out_file.write(f"File [{id1}] vs File [{id2}] -> Overall Similarity: {perc:.2f}%\n") 
            
            # If the engine found any lines with >80% similarity between these two files
            if matching_lines: 
                out_file.write("    -> High Similarity Lines Flagged (>80% match):\n") 
                # Loops through the flagged lines
                for line1, line2, line_perc in matching_lines: 
                    # Prints the exact line numbers and their specific percentage match
                    out_file.write(f"       Line {line1} in [{id1}] matches Line {line2} in [{id2}] ({line_perc:.2f}%)\n") 
            out_file.write("\n") # Adds a blank line for readability between pairs
            
    return results