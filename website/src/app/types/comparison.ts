export interface MatchedBlock {
  block_id: number;
  left: { start: number; end: number };
  right: { start: number; end: number };
}

export interface MatchedFilePair {
  file_a: string;
  file_b: string;
  similarity: number;
  block_count: number;
  matched_blocks: MatchedBlock[];
  left: {
    content: string;
    line_block_map: Record<string, number>;
  };
  right: {
    content: string;
    line_block_map: Record<string, number>;
  };
}

export interface StudentRef {
  hash_id: string;
  real_id: string;
}

export interface ComparisonPair {
  pair_id: string;
  student_a: StudentRef;
  student_b: StudentRef;
  similarity: number;
  matched_file_pairs: MatchedFilePair[];
}

export interface ComparisonReport {
  assignment_key: string;
  assignment_language: "java" | "c" | "cpp";
  total_students: number;
  skipped_non_zip_entries: number;
  suppress_boilerplate: boolean;
  boilerplate_ngrams_removed: number;
  generated_at: string;
  pairs: ComparisonPair[];
}
