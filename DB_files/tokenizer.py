import re
from typing import List, Tuple, Optional

JAVA_KEYWORDS = {
    'abstract','assert','boolean','break','byte','case','catch','char','class','const','continue','default','do','double','else','enum','extends','final','finally','float','for','goto','if','implements','import','instanceof','int','interface','long','native','new','package','private','protected','public','return','short','static','strictfp','super','switch','synchronized','this','throw','throws','transient','try','void','volatile','while','true','false','null'
}
C_KEYWORDS = {
    'auto','break','case','char','const','continue','default','do','double','else','enum','extern','float','for','goto','if','inline','int','long','register','restrict','return','short','signed','sizeof','static','struct','switch','typedef','union','unsigned','void','volatile','while',
    '_Alignas','_Alignof','_Atomic','_Bool','_Complex','_Generic','_Imaginary','_Noreturn','_Static_assert','_Thread_local'
}
CPP_KEYWORDS = C_KEYWORDS | {
    'asm','bool','catch','class','const_cast','delete','dynamic_cast','explicit','export','friend','mutable','namespace','new','operator','private','protected','public','reinterpret_cast','static_cast','template','this','throw','try','typeid','typename','using','virtual','wchar_t','override','final','nullptr'
}

LANGUAGE_KEYWORDS = {
    'java': JAVA_KEYWORDS,
    'c': C_KEYWORDS,
    'cpp': CPP_KEYWORDS,
}

_STR_DQ = re.compile(r'"(?:\\.|[^"\\])*"', re.S)
_STR_SQ = re.compile(r"'(?:\\.|[^'\\])'", re.S)
_BLOCK_COMMENTS = re.compile(r'/\*.*?\*/', re.S)
_LINE_COMMENTS = re.compile(r'//.*')
_CPP_DIRECTIVE = re.compile(r'^[ \t]*#.*$', re.M)
_TOKEN_RE = re.compile(r'[A-Za-z_][A-Za-z0-9_]*|\d+\.\d+|\d+')


def preprocess_source(text: str, lang: Optional[str]) -> str:
    """Remove comments, strings/chars, (optionally) preprocessor lines; normalize whitespace.
    Also supports region markers to exclude boilerplate: any text between EXCLUDE-START and EXCLUDE-END is removed.
    Markers can be placed inside comments as // EXCLUDE-START ... // EXCLUDE-END or /* EXCLUDE-START */ ... /* EXCLUDE-END */.
    """
    # normalize newlines
    text = text.replace('\r\n', '\n').replace('\r', '\n')
    # remove EXCLUDE markers (boilerplate regions)
    text = re.sub(r'EXCLUDE-START[\s\S]*?EXCLUDE-END', ' ', text, flags=re.S)
    text = re.sub(r'/\*\s*EXCLUDE-START\s*\*/[\s\S]*?/\*\s*EXCLUDE-END\s*\*/', ' ', text, flags=re.S)
    text = re.sub(r'//\s*EXCLUDE-START[\s\S]*?//\s*EXCLUDE-END', ' ', text, flags=re.S)
    text = _BLOCK_COMMENTS.sub(' ', text)
    text = _LINE_COMMENTS.sub('', text)
    if lang in {'c','cpp'}:
        text = _CPP_DIRECTIVE.sub(' ', text)
    text = _STR_DQ.sub(' "STR" ', text)
    text = _STR_SQ.sub(' ' , text)
    # collapse whitespace a bit but keep line structure
    text = re.sub(r'[\t\f\v]+', ' ', text)
    return text


def tokenize(text: str, lang: Optional[str]) -> Tuple[List[str], List[Tuple[int, int, int]]]:
    """Tokenize to identifiers/keywords/numbers; normalize identifiers; return tokens and (line,col) positions."""
    keywords = LANGUAGE_KEYWORDS.get(lang or '', set())
    id_map = {}
    next_id = 1
    # precompute newline indices for O(log n) line lookup
    nl_positions = [i for i, ch in enumerate(text) if ch == '\n']
    def line_col(pos: int) -> Tuple[int,int]:
        # 1-based line/col
        import bisect
        line_idx = bisect.bisect_right(nl_positions, pos)
        line_start = (nl_positions[line_idx-1] + 1) if line_idx > 0 else 0
        return (line_idx + 1, pos - line_start + 1)

    tokens: List[str] = []
    positions: List[Tuple[int,int,int]] = []
    for m in _TOKEN_RE.finditer(text):
        raw = m.group(0)
        low = raw.lower()
        if low[0].isalpha() or low[0] == '_':
            if low in keywords:
                tok = low
            else:
                if low not in id_map:
                    id_map[low] = f'ID_{next_id}'
                    next_id += 1
                tok = id_map[low]
        else:
            tok = low  # numbers stay
        tokens.append(tok)
        ln, col = line_col(m.start())
        positions.append((len(tokens)-1, ln, col))
    return tokens, positions





