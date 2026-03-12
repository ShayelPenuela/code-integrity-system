from typing import Optional

EXT_LANG = {
    '.java': 'java',
    '.c': 'c',
    '.cpp': 'cpp', '.cc': 'cpp', '.cxx': 'cpp',
    '.hpp': 'cpp', '.hxx': 'cpp', '.hh': 'cpp',
    '.h': 'c',
}

def detect_language(name: str, content_bytes: bytes) -> Optional[str]:
    lower = name.lower()
    for ext, lang in EXT_LANG.items():
        if lower.endswith(ext):
            return lang
    # very light heuristics as fallback
    sample = content_bytes[:2048].decode('utf-8', errors='ignore')
    if 'public class' in sample or 'System.out.println' in sample:
        return 'java'
    if '#include' in sample or 'using namespace' in sample:
        return 'cpp'
    return None
