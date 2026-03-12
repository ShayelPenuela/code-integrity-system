import os
import json
import math
from pathlib import Path
from typing import List, Dict, Tuple, Set
import tokenizer
import language

# ---------- helpers ----------

def build_ngram_index(tokens: List[str], n: int) -> Tuple[Set[str], Dict[str, List[int]]]:
    spans: Dict[str, List[int]] = {}
    for i in range(0, len(tokens) - n + 1):
        g = " ".join(tokens[i:i+n])
        spans.setdefault(g, []).append(i)
    return set(spans.keys()), spans

def lines_from_spans(positions: List[Tuple[int,int,int]], starts: List[int], n: int) -> Set[int]:
    line_set: Set[int] = set()
    for s in starts:
        for k in range(s, s+n):
            if 0 <= k < len(positions):
                _idx, ln, _col = positions[k]
                line_set.add(ln)
    return line_set

def render_code_html(text: str, match_lines: Set[int], boiler_lines: Set[int], boiler_exp_lines: Set[int], title: str) -> str:
    import html
    lines = text.split('\n')
    out = [f'<div class="code-panel"><div class="code-title">{html.escape(title)}</div><pre>']
    for i, line in enumerate(lines, start=1):
        cls = []
        if i in match_lines:
            cls.append('match')
        if i in boiler_lines:
            cls.append('boiler')
        if i in boiler_exp_lines:
            cls.append('boiler-exp')
        class_attr = f' class="{" ".join(cls)}"' if cls else ''
        out.append(f'<span{class_attr}><em>{i:4}</em> {html.escape(line)}</span>')
    out.append('</pre></div>')
    return '\n'.join(out)

# ---------- core ----------

def generate(files: List[str], out_dir: str = 'html_report', ngram_size: int = 5, top_n: int = 50, min_similarity: float = 0.0) -> Path:
    # load config for language and boilerplate threshold
    cfg: Dict = {}
    cfg_path = Path(__file__).with_name('assignment.json')
    if cfg_path.exists():
        # Use utf-8-sig to tolerate BOM in JSON files authored on Windows
        cfg = json.loads(cfg_path.read_text(encoding='utf-8-sig'))
    lang_cfg = (cfg.get('language') or '').lower()
    suppress_common = bool(cfg.get('suppress_common_ngrams', False))
    common_thresh = float(cfg.get('common_ngram_threshold', 0.8))

    # build file info
    file_info: Dict[str, Dict] = {}
    for rel in files:
        p = Path(rel)
        b = p.read_bytes()
        name = str(rel)
        lang = language.detect_language(name, b)
        if lang_cfg and lang_cfg != lang:
            # skip file types that don't match assignment language
            continue
        original = b.decode('utf-8', errors='ignore')
        pre = tokenizer.preprocess_source(original, lang)
        tokens, positions = tokenizer.tokenize(pre, lang)
        grams, spans = build_ngram_index(tokens, ngram_size)
        file_info[name] = {
            'name': name,
            'lang': lang,
            'original': original,
            'pre': pre,
            'tokens': tokens,
            'positions': positions,
            'grams': grams,
            'spans': spans,
        }

    # compute cohort-common n-grams
    common_set: Set[str] = set()
    if suppress_common and len(file_info) > 1:
        from collections import Counter
        df = Counter()
        for info in file_info.values():
            for g in info['grams']:
                df[g] += 1
        cutoff = math.ceil(len(file_info) * common_thresh)
        common_set = {g for g, c in df.items() if c >= cutoff}

    # compute boiler lines per file
    boiler_lines_by_file: Dict[str, Set[int]] = {}
    for name, info in file_info.items():
        bl: Set[int] = set()
        for g in common_set:
            starts = info['spans'].get(g)
            if starts:
                bl |= lines_from_spans(info['positions'], starts, n=ngram_size)
        boiler_lines_by_file[name] = bl

    
    # explicit boilerplate from files listed in assignment.json
    explicit_files = list(cfg.get('boilerplate_files', []))
    suppress_explicit = bool(cfg.get('suppress_boilerplate_files', False))
    explicit_set: Set[str] = set()
    base = Path(__file__).parent
    if suppress_explicit and explicit_files:
        for rel in explicit_files:
            try:
                bp = base / rel
                if not bp.exists():
                    continue
                bb = bp.read_bytes()
                langb = language.detect_language(str(bp), bb)
                preb = tokenizer.preprocess_source(bb.decode('utf-8', errors='ignore'), langb)
                toksb, _posb = tokenizer.tokenize(preb, langb)
                gset, _ = build_ngram_index(toksb, ngram_size)
                explicit_set |= gset
            except Exception:
                pass
    boiler_exp_lines_by_file: Dict[str, Set[int]] = {n:set() for n in file_info}
    if explicit_set:
        for name, info in file_info.items():
            elines: Set[int] = set()
            for g in explicit_set:
                starts = info['spans'].get(g)
                if starts:
                    elines |= lines_from_spans(info['positions'], starts, n=ngram_size)
            boiler_exp_lines_by_file[name] = elines
# pairwise similarity
    names = list(file_info.keys())
    pairs: List[Tuple[str,str,float,Set[str]]] = []
    for i in range(len(names)):
        for j in range(i+1, len(names)):
            a = names[i]; b = names[j]
            A = file_info[a]['grams'] - common_set if suppress_common else file_info[a]['grams']
            B = file_info[b]['grams'] - common_set if suppress_common else file_info[b]['grams']
            inter = A & B
            union = A | B
            sim = (len(inter)/len(union) * 100.0) if union else 0.0
            pairs.append((a,b,sim,inter))

    pairs.sort(key=lambda x: x[2], reverse=True)
    if min_similarity > 0:
        pairs = [p for p in pairs if p[2] >= min_similarity]
    if top_n and len(pairs) > top_n:
        pairs = pairs[:top_n]

    # render HTML
    out_path = Path(out_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    idx = out_path / 'index.html'

    css = '''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Similarity Report</title>
<style>
body{font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Arial,sans-serif;margin:16px;background:#0b0c10;color:#e8e8e8}
h1,h2,h3{color:#e8e8e8}
a{color:#86c5ff}
.meta{opacity:.8;margin-bottom:12px}
.pair{margin:24px 0;padding:12px;border:1px solid #2b2f36;border-radius:8px;background:#11151a}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.code-panel{border:1px solid #2b2f36;border-radius:6px;overflow:auto;background:#0e1217}
.code-title{padding:6px 10px;border-bottom:1px solid #2b2f36;background:#0b1016;font-weight:600}
pre{margin:0;padding:8px 10px;line-height:1.35}
pre span{display:block;white-space:pre}
pre span em{color:#6b778d;font-style:normal;width:3rem;display:inline-block;margin-right:8px;text-align:right}
pre span.match{background:#2a3b1e}
pre span.boiler{background:#2b2b2b}
pre span.boiler-exp{background:#3a2b2b}
pre span.match.boiler{background:linear-gradient(90deg,#2a3b1e 0,#2a3b1e 60%,#2b2b2b 60%,#2b2b2b 100%)}
.legend{font-size:.9em;opacity:.9;margin:8px 0}
.summary-table{width:100%;border-collapse:collapse;margin-top:8px}
.summary-table th,.summary-table td{border-bottom:1px solid #2b2f36;padding:6px 8px;text-align:left}
.pill{display:inline-block;padding:2px 6px;border-radius:999px;background:#1f2937}
</style></head><body>'''

    parts = [css, '<h1>Similarity Report</h1>']
    parts.append(f'<div class="meta">Boilerplate suppression: {"ENABLED" if suppress_common else "disabled"} (threshold={common_thresh})</div>')
    parts.append('<div class="legend">Legend: <span class="pill">green row</span> = lines in matched n-grams; <span class="pill">gray row</span> = cohort-common boilerplate; <span class="pill">maroon row</span> = explicit boilerplate from instructor files.</div>')

    parts.append('<h2>Top Pairs</h2>')
    parts.append('<table class="summary-table"><thead><tr><th>#</th><th>File A</th><th>File B</th><th>Similarity</th></tr></thead><tbody>')
    for i,(a,b,sim,_) in enumerate(pairs, start=1):
        parts.append(f'<tr><td>{i}</td><td>{a}</td><td>{b}</td><td>{sim:.2f}%</td></tr>')
    parts.append('</tbody></table>')

    for i,(a,b,sim,inter) in enumerate(pairs, start=1):
        fa = file_info[a]; fb = file_info[b]
        match_a = set(); match_b = set()
        for g in inter:
            sa = fa['spans'].get(g) or []
            sb = fb['spans'].get(g) or []
            match_a |= lines_from_spans(fa['positions'], sa, n=ngram_size)
            match_b |= lines_from_spans(fb['positions'], sb, n=ngram_size)
        left = render_code_html(fa['pre'], match_a, boiler_lines_by_file[a], boiler_exp_lines_by_file[a], f"{a} (A)")
        right = render_code_html(fb['pre'], match_b, boiler_lines_by_file[b], boiler_exp_lines_by_file[b], f"{b} (B)")
        parts.append(f'<div class="pair"><h3>{i}. {a} âŸ· {b} â€” {sim:.2f}%</h3>')
        parts.append('<div class="grid">')
        parts.append(left)
        parts.append(right)
        parts.append('</div></div>')

    parts.append('</body></html>')
    idx.write_text('\n'.join(parts), encoding='utf-8')
    return idx



