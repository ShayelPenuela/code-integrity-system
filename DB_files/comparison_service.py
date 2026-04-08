import hashlib
import io
import itertools
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple
from datetime import datetime, timezone
from collections import deque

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
    fingerprints: Set[int]


@dataclass
class StudentSubmission:
    student_id: str      # encrypted submission id
    hash_id: str         # display-safe hashed preview of encrypted id
    files: List[StudentFile]


# def _hash_identity(value: str) -> str:
#     return hashlib.sha256(value.encode("utf-8")).hexdigest()[:12]
def _hash_display_id(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()[:12]


def _build_ngram_index(tokens: List[str], n: int) -> Tuple[Set[str], Dict[str, List[int]]]:
    spans: Dict[str, List[int]] = {}
    for i in range(0, len(tokens) - n + 1):
        g = " ".join(tokens[i : i + n])
        spans.setdefault(g, []).append(i)
    return set(spans.keys()), spans


def _iter_source_entries_from_zip_bytes(
    zip_bytes: bytes,
    lang: str,
    prefix: str = "",
) -> List[Tuple[str, bytes]]:
    """Recursively extract source files from zip bytes, including nested zips."""
    entries: List[Tuple[str, bytes]] = []
    allowed = ALLOWED_EXTENSIONS[lang]

    with zipfile.ZipFile(io.BytesIO(zip_bytes), "r") as archive:
        for member in archive.namelist():
            if member.endswith("/"):
                continue

            data = archive.read(member)
            display_member = f"{prefix}{member}" if prefix else member

            if member.lower().endswith(".zip"):
                try:
                    nested = _iter_source_entries_from_zip_bytes(
                        data,
                        lang,
                        prefix=f"{display_member}::",
                    )
                    entries.extend(nested)
                except zipfile.BadZipFile:
                    continue
                continue

            if not member.lower().endswith(allowed):
                continue

            detected = language.detect_language(member, data)
            if detected and detected != lang:
                continue

            entries.append((display_member, data))

    return entries


def _parse_source_entries(
    encrypted_student_id: str,
    source_entries: List[Tuple[str, bytes]],
    lang: str,
    n: int,
    winnow_window_size: int,
) -> StudentSubmission:
    files: List[StudentFile] = []

    for member, raw in source_entries:
        text = raw.decode("utf-8", errors="ignore")
        pre = tokenizer.preprocess_source(text, lang)
        tokens, positions = tokenizer.tokenize(pre, lang)
        grams, spans = _build_ngram_index(tokens, n)
        fingerprints = _winnow_fingerprints(tokens, n, winnow_window_size)
        files.append(
            StudentFile(
                path=member,
                content=pre,
                tokens=tokens,
                positions=positions,
                grams=grams,
                spans=spans,
                fingerprints=fingerprints,
            )
        )

    return StudentSubmission(
        student_id=encrypted_student_id,
        hash_id=_hash_display_id(encrypted_student_id),
        files=files,
    )


def _hash_text_u64(value: str) -> int:
    digest = hashlib.sha1(value.encode("utf-8")).digest()
    return int.from_bytes(digest[:8], "big", signed=False)


def _winnow_fingerprints(tokens: List[str], k: int, window_size: int) -> Set[int]:
    if k <= 0 or window_size <= 0 or len(tokens) < k:
        return set()

    kgram_hashes: List[int] = []
    for i in range(0, len(tokens) - k + 1):
        kgram_hashes.append(_hash_text_u64(" ".join(tokens[i : i + k])))

    if not kgram_hashes:
        return set()

    if len(kgram_hashes) <= window_size:
        return {min(kgram_hashes)}

    fingerprints: Set[int] = set()
    window: deque[Tuple[int, int]] = deque()

    for i, h in enumerate(kgram_hashes):
        while window and window[-1][0] >= h:
            window.pop()
        window.append((h, i))

        if window and window[0][1] <= i - window_size:
            window.popleft()

        if i >= window_size - 1 and window:
            fingerprints.add(window[0][0])

    return fingerprints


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


def _multi_signal_risk_score(
    similarity: float,
    fingerprint_similarity: float,
    block_count: int,
    matched_file_count: int,
    strongest_file_similarity: float = 0.0,
    strong_file_match_count: int = 0,
) -> float:
    structure_signal = min(100.0, (block_count * 6.0) + (matched_file_count * 8.0))
    strongest_file_signal = min(
        100.0,
        (strongest_file_similarity * 0.9) + (strong_file_match_count * 10.0),
    )
    risk_score = (
        (0.30 * similarity)
        + (0.20 * fingerprint_similarity)
        + (0.15 * structure_signal)
        + (0.35 * strongest_file_signal)
    )
    return round(min(100.0, risk_score), 2)


def _multi_signal_risk_breakdown(
    similarity: float,
    fingerprint_similarity: float,
    block_count: int,
    matched_file_count: int,
    strongest_file_similarity: float = 0.0,
    strong_file_match_count: int = 0,
) -> Dict[str, float]:
    structure_signal = min(100.0, (block_count * 6.0) + (matched_file_count * 8.0))
    strongest_file_signal = min(
        100.0,
        (strongest_file_similarity * 0.9) + (strong_file_match_count * 10.0),
    )
    similarity_component = 0.30 * similarity
    fingerprint_component = 0.20 * fingerprint_similarity
    structure_component = 0.15 * structure_signal
    strongest_file_component = 0.35 * strongest_file_signal
    return {
        "similarity_component": round(similarity_component, 2),
        "fingerprint_component": round(fingerprint_component, 2),
        "structure_component": round(structure_component, 2),
        "structure_signal": round(structure_signal, 2),
        "strongest_file_component": round(strongest_file_component, 2),
        "strongest_file_signal": round(strongest_file_signal, 2),
        "risk_score": round(
            min(
                100.0,
                similarity_component
                + fingerprint_component
                + structure_component
                + strongest_file_component,
            ),
            2,
        ),
    }


def _parse_student_zip(
    encrypted_student_id: str,
    student_zip_bytes: bytes,
    lang: str,
    n: int,
    winnow_window_size: int,
) -> StudentSubmission:
    source_entries = _iter_source_entries_from_zip_bytes(student_zip_bytes, lang)
    return _parse_source_entries(
        encrypted_student_id,
        source_entries,
        lang,
        n,
        winnow_window_size,
    )


def _collect_source_grams_from_zip_bytes(zip_bytes: bytes, lang: str, n: int) -> Set[str]:
    grams: Set[str] = set()

    for _member, data in _iter_source_entries_from_zip_bytes(zip_bytes, lang):
        text = data.decode("utf-8", errors="ignore")
        pre = tokenizer.preprocess_source(text, lang)
        tokens, _positions = tokenizer.tokenize(pre, lang)
        gset, _spans = _build_ngram_index(tokens, n)
        grams |= gset

    return grams


def _collect_source_fingerprints_from_zip_bytes(
    zip_bytes: bytes, lang: str, n: int, winnow_window_size: int
) -> Set[int]:
    fingerprints: Set[int] = set()

    for _member, data in _iter_source_entries_from_zip_bytes(zip_bytes, lang):
        text = data.decode("utf-8", errors="ignore")
        pre = tokenizer.preprocess_source(text, lang)
        tokens, _positions = tokenizer.tokenize(pre, lang)
        fingerprints |= _winnow_fingerprints(tokens, n, winnow_window_size)

    return fingerprints


def _parse_outer_repo_submissions(
    repo_zip_bytes: bytes,
    lang: str,
    ngram_size: int,
    winnow_window_size: int,
    explicit_boiler_grams: Set[str],
    explicit_boiler_fingerprints: Set[int],
    encrypt_submission_id_fn=None,
) -> Tuple[List[StudentSubmission], int, int, int]:
    submissions: List[StudentSubmission] = []
    skipped_entries = 0
    skipped_invalid_student_zips = 0
    skipped_empty_submissions = 0
    grouped_plain_sources: Dict[str, List[Tuple[str, bytes]]] = {}

    def _group_key_for_member(member_path: str) -> str:
        norm = member_path.replace("\\", "/").strip("/")
        if not norm:
            return "root_submission"
        parts = [p for p in norm.split("/") if p]
        if len(parts) >= 2:
            return parts[0]
        return Path(parts[0]).stem or "root_submission"

    def _unique_submission_id(base_id: str) -> str:
        candidate = base_id
        suffix = 2
        existing_ids = {s.student_id for s in submissions}
        while candidate in existing_ids:
            candidate = f"{base_id}_{suffix}"
            suffix += 1
        return candidate

    with zipfile.ZipFile(io.BytesIO(repo_zip_bytes), "r") as outer_zip:
        for member in outer_zip.namelist():
            if member.endswith("/"):
                continue
            if member.lower().endswith(".zip"):
                student_zip_bytes = outer_zip.read(member)
                plain_student_id = Path(member).stem
                plain_student_id = _unique_submission_id(plain_student_id)

                if encrypt_submission_id_fn is not None:
                    encrypted_student_id = encrypt_submission_id_fn(plain_student_id)
                else:
                    encrypted_student_id = plain_student_id

                try:
                    submission = _parse_student_zip(
                        encrypted_student_id,
                        student_zip_bytes,
                        lang,
                        ngram_size,
                        winnow_window_size,
                    )
                except zipfile.BadZipFile:
                    skipped_invalid_student_zips += 1
                    continue

                if explicit_boiler_grams:
                    for f in submission.files:
                        f.grams = f.grams - explicit_boiler_grams
                if explicit_boiler_fingerprints:
                    for f in submission.files:
                        f.fingerprints = f.fingerprints - explicit_boiler_fingerprints

                if submission.files:
                    submissions.append(submission)
                else:
                    skipped_empty_submissions += 1
                continue

            lower_member = member.lower()
            if lower_member.endswith(ALLOWED_EXTENSIONS[lang]):
                source_bytes = outer_zip.read(member)
                detected = language.detect_language(member, source_bytes)
                if detected and detected != lang:
                    skipped_entries += 1
                    continue
                grouped_plain_sources.setdefault(_group_key_for_member(member), []).append(
                    (member, source_bytes)
                )
                continue

            skipped_entries += 1

    for plain_student_id, source_entries in grouped_plain_sources.items():
        unique_id = _unique_submission_id(plain_student_id)
        if encrypt_submission_id_fn is not None:
            encrypted_student_id = encrypt_submission_id_fn(unique_id)
        else:
            encrypted_student_id = unique_id

        submission = _parse_source_entries(
            encrypted_student_id,
            source_entries,
            lang,
            ngram_size,
            winnow_window_size,
        )

        if explicit_boiler_grams:
            for f in submission.files:
                f.grams = f.grams - explicit_boiler_grams
        if explicit_boiler_fingerprints:
            for f in submission.files:
                f.fingerprints = f.fingerprints - explicit_boiler_fingerprints

        if submission.files:
            submissions.append(submission)
        else:
            skipped_empty_submissions += 1

    return submissions, skipped_entries, skipped_invalid_student_zips, skipped_empty_submissions


def build_comparison_report(
    repo_zip_bytes: bytes,
    assignment_language: str,
    ngram_size: int = 5,
    winnow_window_size: int = 4,
    boilerplate_zip_bytes: Optional[bytes] = None,
    suppress_boilerplate: bool = False,
    assignment_key: Optional[str] = None,
    encrypt_submission_id_fn=None,
    decrypt_submission_id_fn=None,
) -> Dict:
    lang = (assignment_language or "").lower().strip()
    if lang not in ALLOWED_EXTENSIONS:
        raise ValueError("assignment_language must be one of: java, c, cpp")

    submissions: List[StudentSubmission] = []
    skipped_entries = 0
    skipped_invalid_student_zips = 0
    skipped_empty_submissions = 0
    explicit_boiler_grams: Set[str] = set()
    explicit_boiler_fingerprints: Set[int] = set()

    if suppress_boilerplate and boilerplate_zip_bytes:
        try:
            explicit_boiler_grams = _collect_source_grams_from_zip_bytes(
                boilerplate_zip_bytes, lang, ngram_size
            )
            explicit_boiler_fingerprints = _collect_source_fingerprints_from_zip_bytes(
                boilerplate_zip_bytes, lang, ngram_size, winnow_window_size
            )
        except zipfile.BadZipFile:
            # Ignore malformed boilerplate zip and continue without explicit suppression.
            explicit_boiler_grams = set()
            explicit_boiler_fingerprints = set()

    submissions, skipped_entries, skipped_invalid_student_zips, skipped_empty_submissions = _parse_outer_repo_submissions(
        repo_zip_bytes,
        lang,
        ngram_size,
        winnow_window_size,
        explicit_boiler_grams,
        explicit_boiler_fingerprints,
        encrypt_submission_id_fn=encrypt_submission_id_fn,
    )

    # Aggregate per-student fingerprints across all files.
    student_grams: Dict[str, Set[str]] = {}
    student_fingerprints: Dict[str, Set[int]] = {}
    for sub in submissions:
        merged: Set[str] = set()
        merged_fp: Set[int] = set()
        for f in sub.files:
            merged |= f.grams
            merged_fp |= f.fingerprints
        student_grams[sub.hash_id] = merged
        student_fingerprints[sub.hash_id] = merged_fp

    pairs: List[Dict] = []
    id_to_sub = {s.hash_id: s for s in submissions}

    for left_id, right_id in itertools.combinations(student_grams.keys(), 2):
        left_set = student_grams[left_id]
        right_set = student_grams[right_id]
        inter = left_set & right_set
        union = left_set | right_set
        overall_similarity = (len(inter) / len(union) * 100.0) if union else 0.0

        left_fp = student_fingerprints.get(left_id, set())
        right_fp = student_fingerprints.get(right_id, set())
        inter_fp = left_fp & right_fp
        union_fp = left_fp | right_fp
        overall_fingerprint_similarity = (len(inter_fp) / len(union_fp) * 100.0) if union_fp else 0.0

        left_sub = id_to_sub[left_id]
        right_sub = id_to_sub[right_id]

        matched_file_pairs: List[Dict] = []
        for left_file in left_sub.files:
            for right_file in right_sub.files:
                inter_file = left_file.grams & right_file.grams
                union_file = left_file.grams | right_file.grams
                file_similarity = (len(inter_file) / len(union_file) * 100.0) if union_file else 0.0
                inter_file_fp = left_file.fingerprints & right_file.fingerprints
                union_file_fp = left_file.fingerprints | right_file.fingerprints
                file_fingerprint_similarity = (
                    len(inter_file_fp) / len(union_file_fp) * 100.0
                ) if union_file_fp else 0.0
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
                        "left_gram_count": len(left_file.grams),
                        "right_gram_count": len(right_file.grams),
                        "union_gram_count": len(union_file),
                        "similarity": round(file_similarity, 2),
                        "fingerprint_similarity": round(file_fingerprint_similarity, 2),
                        "risk_score": _multi_signal_risk_score(
                            file_similarity,
                            file_fingerprint_similarity,
                            len(blocks),
                            1,
                        ),
                        "risk_breakdown": _multi_signal_risk_breakdown(
                            file_similarity,
                            file_fingerprint_similarity,
                            len(blocks),
                            1,
                        ),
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

        matched_file_pairs.sort(key=lambda x: x["risk_score"], reverse=True)
        pair_block_count = sum(file_pair["block_count"] for file_pair in matched_file_pairs)
        substantial_file_pairs = [
            fp for fp in matched_file_pairs if fp.get("union_gram_count", 0) >= 20
        ]
        strongest_file_similarity = max(
            (file_pair["similarity"] for file_pair in substantial_file_pairs),
            default=0.0,
        )
        strong_file_match_count = sum(
            1 for file_pair in substantial_file_pairs if file_pair["similarity"] >= 70.0
        )
        pair_risk_score = _multi_signal_risk_score(
            overall_similarity,
            overall_fingerprint_similarity,
            pair_block_count,
            len(matched_file_pairs),
            strongest_file_similarity,
            strong_file_match_count,
        )

        # Proper decryption logic here
        left_real_id = left_sub.student_id
        right_real_id = right_sub.student_id
        if decrypt_submission_id_fn is not None:
            try:
                left_real_id = decrypt_submission_id_fn(left_sub.student_id)
            except Exception:
                left_real_id = "[decryption failed]"
            try:
                right_real_id = decrypt_submission_id_fn(right_sub.student_id)
            except Exception:
                right_real_id = "[decryption failed]"

        pairs.append(
            {
                "pair_id": f"{left_id}__{right_id}",
                "student_a": {
                    "hash_id": left_sub.hash_id,
                    "real_id": left_real_id,
                },
                "student_b": {
                    "hash_id": right_sub.hash_id,
                    "real_id": right_real_id,
                },
                "similarity": round(overall_similarity, 2),
                "fingerprint_similarity": round(overall_fingerprint_similarity, 2),
                "risk_score": pair_risk_score,
                "risk_breakdown": _multi_signal_risk_breakdown(
                    overall_similarity,
                    overall_fingerprint_similarity,
                    pair_block_count,
                    len(matched_file_pairs),
                    strongest_file_similarity,
                    strong_file_match_count,
                ),
                "matched_file_pairs": matched_file_pairs[:12],
            }
        )
    pairs.sort(key=lambda x: x["risk_score"], reverse=True)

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


def build_cross_repository_report(
    external_repo_zip_bytes: bytes,
    baseline_repo_zip_bytes: bytes,
    assignment_language: str,
    ngram_size: int = 5,
    winnow_window_size: int = 4,
    boilerplate_zip_bytes: Optional[bytes] = None,
    suppress_boilerplate: bool = False,
    assignment_key: Optional[str] = None,
    encrypt_submission_id_fn=None,
    decrypt_submission_id_fn=None,
) -> Dict:
    lang = (assignment_language or "").lower().strip()
    if lang not in ALLOWED_EXTENSIONS:
        raise ValueError("assignment_language must be one of: java, c, cpp")

    explicit_boiler_grams: Set[str] = set()
    explicit_boiler_fingerprints: Set[int] = set()

    if suppress_boilerplate and boilerplate_zip_bytes:
        try:
            explicit_boiler_grams = _collect_source_grams_from_zip_bytes(
                boilerplate_zip_bytes, lang, ngram_size
            )
            explicit_boiler_fingerprints = _collect_source_fingerprints_from_zip_bytes(
                boilerplate_zip_bytes, lang, ngram_size, winnow_window_size
            )
        except zipfile.BadZipFile:
            explicit_boiler_grams = set()
            explicit_boiler_fingerprints = set()

    external_submissions, ext_skipped_non_zip, ext_skipped_invalid, ext_skipped_empty = _parse_outer_repo_submissions(
        external_repo_zip_bytes,
        lang,
        ngram_size,
        winnow_window_size,
        explicit_boiler_grams,
        explicit_boiler_fingerprints,
        encrypt_submission_id_fn=encrypt_submission_id_fn,
    )
    baseline_submissions, base_skipped_non_zip, base_skipped_invalid, base_skipped_empty = _parse_outer_repo_submissions(
        baseline_repo_zip_bytes,
        lang,
        ngram_size,
        winnow_window_size,
        explicit_boiler_grams,
        explicit_boiler_fingerprints,
        encrypt_submission_id_fn=encrypt_submission_id_fn,
    )

    pairs: List[Dict] = []

    for left_sub in external_submissions:
        left_grams: Set[str] = set()
        left_fp: Set[int] = set()
        for f in left_sub.files:
            left_grams |= f.grams
            left_fp |= f.fingerprints

        for right_sub in baseline_submissions:
            right_grams: Set[str] = set()
            right_fp: Set[int] = set()
            for f in right_sub.files:
                right_grams |= f.grams
                right_fp |= f.fingerprints

            inter = left_grams & right_grams
            union = left_grams | right_grams
            overall_similarity = (len(inter) / len(union) * 100.0) if union else 0.0

            inter_fp = left_fp & right_fp
            union_fp = left_fp | right_fp
            overall_fingerprint_similarity = (len(inter_fp) / len(union_fp) * 100.0) if union_fp else 0.0

            matched_file_pairs: List[Dict] = []
            for left_file in left_sub.files:
                for right_file in right_sub.files:
                    inter_file = left_file.grams & right_file.grams
                    union_file = left_file.grams | right_file.grams
                    file_similarity = (len(inter_file) / len(union_file) * 100.0) if union_file else 0.0
                    if file_similarity <= 0:
                        continue

                    inter_file_fp = left_file.fingerprints & right_file.fingerprints
                    union_file_fp = left_file.fingerprints | right_file.fingerprints
                    file_fingerprint_similarity = (
                        len(inter_file_fp) / len(union_file_fp) * 100.0
                    ) if union_file_fp else 0.0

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
                            "left_gram_count": len(left_file.grams),
                            "right_gram_count": len(right_file.grams),
                            "union_gram_count": len(union_file),
                            "similarity": round(file_similarity, 2),
                            "fingerprint_similarity": round(file_fingerprint_similarity, 2),
                            "risk_score": _multi_signal_risk_score(
                                file_similarity,
                                file_fingerprint_similarity,
                                len(blocks),
                                1,
                            ),
                            "risk_breakdown": _multi_signal_risk_breakdown(
                                file_similarity,
                                file_fingerprint_similarity,
                                len(blocks),
                                1,
                            ),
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

            matched_file_pairs.sort(key=lambda x: x["risk_score"], reverse=True)
            pair_block_count = sum(file_pair["block_count"] for file_pair in matched_file_pairs)
            substantial_file_pairs = [
                fp for fp in matched_file_pairs if fp.get("union_gram_count", 0) >= 20
            ]
            strongest_file_similarity = max(
                (file_pair["similarity"] for file_pair in substantial_file_pairs),
                default=0.0,
            )
            strong_file_match_count = sum(
                1 for file_pair in substantial_file_pairs if file_pair["similarity"] >= 70.0
            )

            left_real_id = left_sub.student_id
            right_real_id = right_sub.student_id
            if decrypt_submission_id_fn is not None:
                try:
                    left_real_id = decrypt_submission_id_fn(left_sub.student_id)
                except Exception:
                    left_real_id = "[decryption failed]"
                try:
                    right_real_id = decrypt_submission_id_fn(right_sub.student_id)
                except Exception:
                    right_real_id = "[decryption failed]"

            pair_risk_score = _multi_signal_risk_score(
                overall_similarity,
                overall_fingerprint_similarity,
                pair_block_count,
                len(matched_file_pairs),
                strongest_file_similarity,
                strong_file_match_count,
            )

            pairs.append(
                {
                    "pair_id": f"external_{left_sub.hash_id}__assignment_{right_sub.hash_id}",
                    "student_a": {
                        "hash_id": left_sub.hash_id,
                        "real_id": left_real_id,
                    },
                    "student_b": {
                        "hash_id": right_sub.hash_id,
                        "real_id": right_real_id,
                    },
                    "similarity": round(overall_similarity, 2),
                    "fingerprint_similarity": round(overall_fingerprint_similarity, 2),
                    "risk_score": pair_risk_score,
                    "risk_breakdown": _multi_signal_risk_breakdown(
                        overall_similarity,
                        overall_fingerprint_similarity,
                        pair_block_count,
                        len(matched_file_pairs),
                        strongest_file_similarity,
                        strong_file_match_count,
                    ),
                    "matched_file_pairs": matched_file_pairs[:12],
                }
            )

    pairs.sort(key=lambda x: x["risk_score"], reverse=True)

    return {
        "assignment_key": assignment_key or "",
        "assignment_language": lang,
        "total_students": len(external_submissions) + len(baseline_submissions),
        "external_total_students": len(external_submissions),
        "baseline_total_students": len(baseline_submissions),
        "skipped_non_zip_entries": ext_skipped_non_zip + base_skipped_non_zip,
        "skipped_invalid_student_zips": ext_skipped_invalid + base_skipped_invalid,
        "skipped_empty_submissions": ext_skipped_empty + base_skipped_empty,
        "suppress_boilerplate": suppress_boilerplate,
        "boilerplate_ngrams_removed": len(explicit_boiler_grams),
        "comparison_mode": "external_vs_assignment",
        "allow_repo_download": False,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "pairs": pairs,
    }