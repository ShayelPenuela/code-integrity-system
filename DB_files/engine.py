import zipfile # Imports the zipfile module to allow reading files directly from a compressed archive
import re # Imports the regular expression module, which is essential for stripping comments and identifying tokens
import hashlib # Imports the hashlib module to generate unique, anonymous identifiers for each file
import itertools
import json
import os
import fnmatch
import math
from collections import Counter
import tokenizer
import html
from pathlib import Path
import language
import tempfile
from typing import Set, List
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
def build_ngram_index(tokens, n):
    """Return (set_of_ngrams, dict: ngram -> list of start token indexes)."""
    spans = {}
    for i in range(0, len(tokens) - n + 1):
        g = " ".join(tokens[i:i+n])
        spans.setdefault(g, []).append(i)
    return set(spans.keys()), spans
def lines_from_spans(positions, starts, n):
    """Map n-gram start positions to preprocessed line numbers. positions: list of (token_idx, line, col)."""
    line_set = set()
    for s in starts:
        for k in range(s, s+n):
            if 0 <= k < len(positions):
                _idx, ln, _col = positions[k]
                line_set.add(ln)
    return line_set
def render_code_html(text, match_lines, boiler_lines, title):
    """Render a <pre> block with line numbers and highlights."""
    lines = text.split('\\n')
    out = [f'<div class="code-panel"><div class="code-title">{__import__("html").escape(title)}</div><pre>']
    for i, line in enumerate(lines, start=1):
        cls = []
        if i in match_lines:
            cls.append('match')
        if i in boiler_lines:
            cls.append('boiler')
        class_attr = f' class="{" ".join(cls)}"' if cls else ''
        out.append(f'<span{class_attr}><em>{i:4}</em> {__import__("html").escape(line)}</span>')
    out.append('</pre></div>')
    return "\n".join(out)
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


def _load_explicit_boilergrams(base_dir: Path, files: List[str]) -> Set[str]:
    grams: Set[str] = set()
    for rel in files:
        try:
            p = base_dir / rel
            if not p.exists():
                continue
            b = p.read_bytes()
            lang = language.detect_language(str(p), b)
            text = b.decode('utf-8', errors='ignore')
            pre = tokenizer.preprocess_source(text, lang)
            toks, _pos = tokenizer.tokenize(pre, lang)
            grams |= generate_ngrams(toks, 5)
        except Exception:
            continue
    return grams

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


def compare_all_in_zip(zip_repository_path, output_text_file, ngram_size=5, use_new_tokenizer=False): # Defines the new batch comparison function
    # Initializes a dictionary to store the n-grams for each file to avoid processing the same file twice
    file_data = {} 
    # Load assignment configuration if present
    config = {}
    try:
        cfg_path = os.path.join(os.path.dirname(__file__), 'assignment.json')
        if os.path.exists(cfg_path):
            # Use utf-8-sig to tolerate BOM in JSON files authored on Windows
            with open(cfg_path, 'r', encoding='utf-8-sig') as fh:
                config = json.load(fh)
    except Exception:
        config = {}
    lang_cfg = (config.get('language') or '').lower()
    exclude_files = set(config.get('exclude_files', []))
    exclude_globs = list(config.get('exclude_globs', []))
    suppress_common = bool(config.get('suppress_common_ngrams', False))
    common_thresh = float(config.get('common_ngram_threshold', 0.8))
    explicit_files = list(config.get('boilerplate_files', []))
    suppress_explicit = bool(config.get('suppress_boilerplate_files', False))
    allowed_by_lang = {
        'java': ('.java',),
        'c': ('.c', '.h'),
        'cpp': ('.cpp', '.cc', '.cxx', '.hpp', '.hxx', '.hh', '.h'),
    }
    default_exts = ('.c', '.cpp', '.java')
    allowed_exts = allowed_by_lang.get(lang_cfg, default_exts)
    excluded_count = 0
    
        # Load explicit boilerplate n-grams (outside the ZIP)
    base_dir = Path(__file__).parent
    explicit_grams: Set[str] = set()
    if suppress_explicit and explicit_files:
        explicit_grams = _load_explicit_boilergrams(base_dir, explicit_files)

# Opens the provided zip file repository in read-only mode
    with zipfile.ZipFile(zip_repository_path, 'r') as archive: 
        # Iterates through every file name contained within the zip archive
        for archived_filename in archive.namelist():            # Enforce allowed extensions (optionally from assignment.json)
            if not archived_filename.endswith(allowed_exts):
                continue
            # Skip explicit excludes before reading
            base = os.path.basename(archived_filename)
            skip = base in exclude_files or any(fnmatch.fnmatch(archived_filename, pat) for pat in exclude_globs)
            if skip:
                excluded_count += 1
                continue
            # Opens the specific source code file from within the zip archive
            with archive.open(archived_filename) as archived_file:
                archived_bytes = archived_file.read()
                archived_content = archived_bytes.decode('utf-8', errors='ignore')
            
            # Extracts the raw tokens from the archived file's source code
            if use_new_tokenizer:
                lang = language.detect_language(archived_filename, archived_bytes)
                pre = tokenizer.preprocess_source(archived_content, lang)
                tokens, _positions = tokenizer.tokenize(pre, lang)
            else:
                tokens = extract_tokens(archived_content)
            # Generates a set of n-grams from the file's tokens
            ngrams = generate_ngrams(tokens, ngram_size)
            # Optionally suppress explicit boilerplate n-grams
            if suppress_explicit and explicit_grams:
                ngrams = ngrams - explicit_grams
            # Generates an anonymous identifier for the file to comply with confidentiality rules
            anon_id = anonymize_identifier(archived_filename) 
            
            # Stores the generated n-gram set in the dictionary using the anonymized ID as the key
            file_data[anon_id] = ngrams 
            
                
    # Optionally suppress cohort-common n-grams as boilerplate
    if suppress_common and len(file_data) > 1:
        df = Counter()
        for _id, grams in file_data.items():
            for g in grams:
                df[g] += 1
        cutoff = math.ceil(len(file_data) * common_thresh)
        common_set = {g for g, cnt in df.items() if cnt >= cutoff}
        for _id in list(file_data.keys()):
            file_data[_id] = file_data[_id] - common_set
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
        # Writes a short guide header explaining how to read the report (kept concise)
        out_file.write(
            "NOTE: How to read this report\n"
            "- This file lists pairwise similarity after tokenization and boilerplate suppression (see assignment.json).\n"
            "- \"Boilerplate suppression\" shows cohort-common removal and its threshold.\n"
            "- \"Explicit boilerplate files\" shows how many instructor skeleton files were loaded and how many n-grams they contributed.\n"
            "- File IDs are anonymized MD5 hashes of relative paths.\n\n"
        )
        # Writes the main header
        out_file.write("--- All-to-All File Comparison Results ---\n") 
        # Writes the total number of files processed to the text file
        out_file.write(f"Total files analyzed: {len(file_ids)}\n") 
        # Writes the total number of unique pairwise comparisons made
        out_file.write(f"Total comparisons made: {len(results)}\n")
        out_file.write(f"Boilerplate suppression (cohort-common): {'ENABLED' if suppress_common else 'disabled'} (threshold={common_thresh})\n")
        if suppress_explicit:
            out_file.write(f"Explicit boilerplate files: {len(explicit_files)} (ngrams={len(explicit_grams)})\n")
        else:
            out_file.write("Explicit boilerplate files: disabled\n")
        out_file.write(f"Excluded by config: {excluded_count}\n\n") 
        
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



