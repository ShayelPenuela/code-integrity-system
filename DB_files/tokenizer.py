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


def _consume_quoted_literal(text: str, start: int, quote: str) -> Tuple[int, str]:
    """Consume a normal quoted literal and return (next_index, placeholder)."""
    i = start + 1
    escaped = False
    newline_count = 0
    n = len(text)
    while i < n:
        ch = text[i]
        if ch == '\n':
            newline_count += 1
        if escaped:
            escaped = False
            i += 1
            continue
        if ch == '\\':
            escaped = True
            i += 1
            continue
        if ch == quote:
            i += 1
            break
        i += 1

    # Keep line structure stable for downstream line mapping.
    return i, ' "STR" ' + ('\n' * newline_count)


def _consume_java_text_block(text: str, start: int) -> Tuple[int, str]:
    """Consume Java text block (\"\"\" ... \"\"\") and return (next_index, placeholder)."""
    i = start + 3
    n = len(text)
    newline_count = 0
    while i < n:
        if text.startswith('"""', i):
            i += 3
            break
        if text[i] == '\n':
            newline_count += 1
        i += 1
    return i, ' "STR" ' + ('\n' * newline_count)


def _consume_cpp_raw_string(text: str, start: int) -> Optional[Tuple[int, str]]:
    """Consume C++ raw string literal R"delim(... )delim" if present."""
    n = len(text)
    if start + 2 >= n or text[start] != 'R' or text[start + 1] != '"':
        return None

    i = start + 2
    delim_chars = []
    while i < n and text[i] != '(':
        ch = text[i]
        if ch in {' ', '\\', ')', '"', '\n', '\r', '\t'}:
            return None
        delim_chars.append(ch)
        i += 1
    if i >= n or text[i] != '(':
        return None

    delim = ''.join(delim_chars)
    i += 1
    close_marker = ')' + delim + '"'
    close_idx = text.find(close_marker, i)
    if close_idx == -1:
        body = text[i:]
        newline_count = body.count('\n')
        return n, ' "STR" ' + ('\n' * newline_count)

    body = text[i:close_idx]
    newline_count = body.count('\n')
    return close_idx + len(close_marker), ' "STR" ' + ('\n' * newline_count)


def _strip_comments_and_literals(text: str, lang: Optional[str]) -> str:
    """Strip comments safely and normalize literals while preserving line breaks."""
    out: List[str] = []
    i = 0
    n = len(text)

    while i < n:
        ch = text[i]
        nxt = text[i + 1] if i + 1 < n else ''

        if ch == '/' and nxt == '/':
            out.append('  ')
            i += 2
            while i < n and text[i] != '\n':
                out.append(' ')
                i += 1
            continue

        if ch == '/' and nxt == '*':
            out.append('  ')
            i += 2
            while i < n:
                if i + 1 < n and text[i] == '*' and text[i + 1] == '/':
                    out.append('  ')
                    i += 2
                    break
                out.append('\n' if text[i] == '\n' else ' ')
                i += 1
            continue

        if lang == 'java' and text.startswith('"""', i):
            next_i, repl = _consume_java_text_block(text, i)
            out.append(repl)
            i = next_i
            continue

        if lang == 'cpp' and ch == 'R':
            raw = _consume_cpp_raw_string(text, i)
            if raw is not None:
                next_i, repl = raw
                out.append(repl)
                i = next_i
                continue

        if ch == '"':
            next_i, repl = _consume_quoted_literal(text, i, '"')
            out.append(repl)
            i = next_i
            continue

        if ch == "'":
            next_i, repl = _consume_quoted_literal(text, i, "'")
            out.append(repl)
            i = next_i
            continue

        out.append(ch)
        i += 1

    return ''.join(out)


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
    text = _strip_comments_and_literals(text, lang)
    if lang in {'c','cpp'}:
        text = _CPP_DIRECTIVE.sub(' ', text)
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





