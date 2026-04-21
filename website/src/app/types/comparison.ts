export interface MatchedBlock {
  block_id: number;
  left: { start: number; end: number };
  right: { start: number; end: number };
}

export interface MatchedFilePair {
  file_a: string;
  file_b: string;
  similarity: number;
  fingerprint_similarity: number;
  risk_score: number;
  risk_breakdown: {
    similarity_component: number;
    fingerprint_component: number;
    structure_component: number;
    structure_signal: number;
    risk_score: number;
  };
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
  fingerprint_similarity: number;
  risk_score: number;
  risk_breakdown: {
    similarity_component: number;
    fingerprint_component: number;
    structure_component: number;
    structure_signal: number;
    risk_score: number;
  };
  matched_file_pairs: MatchedFilePair[];
}

export interface ComparisonReport {
  assignment_key: string;
  assignment_language: "java" | "c" | "cpp";
  total_students: number;
  external_total_students?: number;
  baseline_total_students?: number;
  skipped_non_zip_entries: number;
  skipped_invalid_student_zips?: number;
  skipped_empty_submissions?: number;
  suppress_boilerplate: boolean;
  boilerplate_ngrams_removed: number;
  comparison_mode?: "internal" | "external_vs_assignment" | "external_only";
  allow_repo_download?: boolean;
  target_assignment_key?: string;
  retention_days?: number;
  generated_at: string;
  pairs: ComparisonPair[];
}
