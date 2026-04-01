import hashlib
import io
import itertools
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple
from datetime import datetime, timezone

import sys

# Allow importing tokenizer/language from repository root.
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.append(str(ROOT_DIR))

import language  # type: ignore
import tokenizer  # type: ignore


ALLOWED_EXTENSIONS = {
    "java": (".java",),
    "c": (".c", ".h"),
    "cpp": (".cpp", ".cc", ".cxx", ".hpp", ".hxx", ".hh", ".h"),
}


@dataclass
class StudentFile:
    path: str
    content: str
    tokens: List[str]
    positions: List[Tuple[int, int, int]]
    grams: Set[str]
    spans: Dict[str, List[int]]


@dataclass
class StudentSubmission:
    student_id: str
    hash_id: str
    files: List[StudentFile]


def _hash_identity(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()[:12]


def _build_ngram_index(tokens: List[str], n: int) -> Tuple[Set[str], Dict[str, List[int]]]:
    spans: Dict[str, List[int]] = {}
    for i in range(0, len(tokens) - n + 1):
        g = " ".join(tokens[i : i + n])
        spans.setdefault(g, []).append(i)
    return set(spans.keys()), spans


def _lines_from_starts(
    positions: List[Tuple[int, int, int]], starts: List[int], n: int
) -> Set[int]:
    lines: Set[int] = set()
    for s in starts:
        for k in range(s, s + n):
            if 0 <= k < len(positions):
                _idx, ln, _col = positions[k]
                lines.add(ln)
    return lines


def _segments_from_lines(lines: Set[int]) -> List[Tuple[int, int]]:
    if not lines:
        return []
    ordered = sorted(lines)
    segments: List[Tuple[int, int]] = []
    start = ordered[0]
    prev = ordered[0]
    for line in ordered[1:]:
        if line == prev + 1:
            prev = line
            continue
        segments.append((start, prev))
        start = line
        prev = line
    segments.append((start, prev))
    return segments


def _map_segments_to_blocks(
    lines_left: Set[int], lines_right: Set[int]
) -> Tuple[Dict[int, int], Dict[int, int], List[Dict[str, Dict[str, int]]]]:
    left_segments = _segments_from_lines(lines_left)
    right_segments = _segments_from_lines(lines_right)

    left_map: Dict[int, int] = {}
    right_map: Dict[int, int] = {}
    blocks: List[Dict[str, Dict[str, int]]] = []

    pair_count = min(len(left_segments), len(right_segments))
    for idx in range(pair_count):
        block_id = idx + 1
        l_start, l_end = left_segments[idx]
        r_start, r_end = right_segments[idx]

        for ln in range(l_start, l_end + 1):
            left_map[ln] = block_id
        for ln in range(r_start, r_end + 1):
            right_map[ln] = block_id

        blocks.append(
            {
                "block_id": block_id,
                "left": {"start": l_start, "end": l_end},
                "right": {"start": r_start, "end": r_end},
            }
        )

    return left_map, right_map, blocks


def _parse_student_zip(student_name: str, student_zip_bytes: bytes, lang: str, n: int) -> StudentSubmission:
    files: List[StudentFile] = []
    allowed = ALLOWED_EXTENSIONS[lang]

    with zipfile.ZipFile(io.BytesIO(student_zip_bytes), "r") as student_zip:
        for member in student_zip.namelist():
            if member.endswith("/"):
                continue
            if not member.lower().endswith(allowed):
                continue

            raw = student_zip.read(member)
            detected = language.detect_language(member, raw)
            if detected and detected != lang:
                continue

            text = raw.decode("utf-8", errors="ignore")
            pre = tokenizer.preprocess_source(text, lang)
            tokens, positions = tokenizer.tokenize(pre, lang)
            grams, spans = _build_ngram_index(tokens, n)
            files.append(
                StudentFile(
                    path=member,
                    content=pre,
                    tokens=tokens,
                    positions=positions,
                    grams=grams,
                    spans=spans,
                )
            )

    return StudentSubmission(
        student_id=student_name,
        hash_id=_hash_identity(student_name),
        files=files,
    )


def _collect_source_grams_from_zip_bytes(zip_bytes: bytes, lang: str, n: int) -> Set[str]:
    grams: Set[str] = set()
    allowed = ALLOWED_EXTENSIONS[lang]

    with zipfile.ZipFile(io.BytesIO(zip_bytes), "r") as archive:
        for member in archive.namelist():
            if member.endswith("/"):
                continue

            data = archive.read(member)

            # Support either a plain source zip or nested zips.
            if member.lower().endswith(".zip"):
                try:
                    grams |= _collect_source_grams_from_zip_bytes(data, lang, n)
                except zipfile.BadZipFile:
                    continue
                continue

            if not member.lower().endswith(allowed):
                continue

            detected = language.detect_language(member, data)
            if detected and detected != lang:
                continue

            text = data.decode("utf-8", errors="ignore")
            pre = tokenizer.preprocess_source(text, lang)
            tokens, _positions = tokenizer.tokenize(pre, lang)
            gset, _spans = _build_ngram_index(tokens, n)
            grams |= gset

    return grams


def build_comparison_report(
    repo_zip_bytes: bytes,
    assignment_language: str,
    ngram_size: int = 5,
    boilerplate_zip_bytes: Optional[bytes] = None,
    suppress_boilerplate: bool = False,
    assignment_key: Optional[str] = None,
) -> Dict:
    lang = (assignment_language or "").lower().strip()
    if lang not in ALLOWED_EXTENSIONS:
        raise ValueError("assignment_language must be one of: java, c, cpp")

    submissions: List[StudentSubmission] = []
    skipped_entries = 0
    skipped_invalid_student_zips = 0
    skipped_empty_submissions = 0
    explicit_boiler_grams: Set[str] = set()

    if suppress_boilerplate and boilerplate_zip_bytes:
        try:
            explicit_boiler_grams = _collect_source_grams_from_zip_bytes(
                boilerplate_zip_bytes, lang, ngram_size
            )
        except zipfile.BadZipFile:
            # Ignore malformed boilerplate zip and continue without explicit suppression.
            explicit_boiler_grams = set()

    with zipfile.ZipFile(io.BytesIO(repo_zip_bytes), "r") as outer_zip:
        for member in outer_zip.namelist():
            if member.endswith("/"):
                continue
            if not member.lower().endswith(".zip"):
                skipped_entries += 1
                continue

            student_zip_bytes = outer_zip.read(member)
            student_name = Path(member).stem
            try:
                submission = _parse_student_zip(student_name, student_zip_bytes, lang, ngram_size)
            except zipfile.BadZipFile:
                skipped_invalid_student_zips += 1
                continue
            if explicit_boiler_grams:
                for f in submission.files:
                    f.grams = f.grams - explicit_boiler_grams
            if submission.files:
                submissions.append(submission)
            else:
                skipped_empty_submissions += 1

    # Aggregate per-student fingerprints across all files.
    student_grams: Dict[str, Set[str]] = {}
    for sub in submissions:
        merged: Set[str] = set()
        for f in sub.files:
            merged |= f.grams
        student_grams[sub.hash_id] = merged

    pairs: List[Dict] = []
    id_to_sub = {s.hash_id: s for s in submissions}

    for left_id, right_id in itertools.combinations(student_grams.keys(), 2):
        left_set = student_grams[left_id]
        right_set = student_grams[right_id]
        inter = left_set & right_set
        union = left_set | right_set
        overall_similarity = (len(inter) / len(union) * 100.0) if union else 0.0

        left_sub = id_to_sub[left_id]
        right_sub = id_to_sub[right_id]

        matched_file_pairs: List[Dict] = []
        for left_file in left_sub.files:
            for right_file in right_sub.files:
                inter_file = left_file.grams & right_file.grams
                union_file = left_file.grams | right_file.grams
                file_similarity = (len(inter_file) / len(union_file) * 100.0) if union_file else 0.0
                if file_similarity <= 0:
                    continue

                lines_left: Set[int] = set()
                lines_right: Set[int] = set()
                for g in inter_file:
                    starts_l = left_file.spans.get(g, [])
                    starts_r = right_file.spans.get(g, [])
                    lines_left |= _lines_from_starts(left_file.positions, starts_l, ngram_size)
                    lines_right |= _lines_from_starts(right_file.positions, starts_r, ngram_size)

                left_map, right_map, blocks = _map_segments_to_blocks(lines_left, lines_right)
                if not blocks:
                    continue

                matched_file_pairs.append(
                    {
                        "file_a": left_file.path,
                        "file_b": right_file.path,
                        "similarity": round(file_similarity, 2),
                        "block_count": len(blocks),
                        "matched_blocks": blocks,
                        "left": {
                            "content": left_file.content,
                            "line_block_map": {str(k): v for k, v in left_map.items()},
                        },
                        "right": {
                            "content": right_file.content,
                            "line_block_map": {str(k): v for k, v in right_map.items()},
                        },
                    }
                )

        matched_file_pairs.sort(key=lambda x: x["similarity"], reverse=True)

        pairs.append(
            {
                "pair_id": f"{left_id}__{right_id}",
                "student_a": {
                    "hash_id": left_id,
                    "real_id": left_sub.student_id,
                },
                "student_b": {
                    "hash_id": right_id,
                    "real_id": right_sub.student_id,
                },
                "similarity": round(overall_similarity, 2),
                "matched_file_pairs": matched_file_pairs[:12],
            }
        )

    pairs.sort(key=lambda x: x["similarity"], reverse=True)

    return {
        "assignment_key": assignment_key or "",
        "assignment_language": lang,
        "total_students": len(submissions),
        "skipped_non_zip_entries": skipped_entries,
        "skipped_invalid_student_zips": skipped_invalid_student_zips,
        "skipped_empty_submissions": skipped_empty_submissions,
        "suppress_boilerplate": suppress_boilerplate,
        "boilerplate_ngrams_removed": len(explicit_boiler_grams),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "pairs": pairs,
    }
