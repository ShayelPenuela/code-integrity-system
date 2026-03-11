// Parsed plagiarism data from the similarity report
// Maps file pairs to their matching line numbers
// Data extracted exactly from final_similarity_report.txt
// NOTE: Matches are based on CODE CONTENT, ignoring whitespace/indentation differences
// Lines may have different indentation but are flagged as matching by the plagiarism detector

export interface LineMatch {
  line: number;
  matchingLines: { file: string; line: number }[];
}

export interface FilePairMatches {
  file1: string;
  file2: string;
  similarity: number;
  matches: {
    [lineNumber: number]: number[]; // line in file1 -> array of matching lines in file2
  };
}

// All plagiarism matches extracted from the similarity report
// Including ALL matches, even boilerplate like "public static void main(String[] args) {"
export const PLAGIARISM_MATCHES: FilePairMatches[] = [
  // File [CounterSimulation.java] vs File [StoreSimulation.java] -> Overall Similarity: 6.80%
  {
    file1: 'CounterSimulation.java',
    file2: 'StoreSimulation.java',
    similarity: 6.80,
    matches: {
      2: [2],      // import java.util.Random;
      6: [6],      // private int currentServing = 1;
      41: [42, 64],  // public void run() {
      61: [42, 64],  // public void run() {
      74: [49, 77, 101],  // } catch (InterruptedException e) {
      82: [85],    // public static void main(String[] args) {
      93: [98],    // Thread.sleep(10000);
      96: [49, 77, 101],  // } catch (InterruptedException e) {
    }
  },
  // File [Bakery.java] vs File [StoreSimulation.java] -> Overall Similarity: 6.22%
  {
    file1: 'Bakery.java',
    file2: 'StoreSimulation.java',
    similarity: 6.22,
    matches: {
      1: [2],      // import java.util.Random;
      10: [11],    // System.out.println(Thread.currentThread().getName() +
      41: [42, 64],  // public void run() {
      48: [49, 77, 101],  // } catch (InterruptedException e) {
      63: [42, 64],  // public void run() {
      74: [75],    // Thread.sleep(500);
      76: [49, 77, 101],  // } catch (InterruptedException e) {
      84: [85],    // public static void main(String[] args) {
      97: [98],    // Thread.sleep(10000);
      100: [49, 77, 101],  // } catch (InterruptedException e) {
    }
  },
  // File [Bakery.java] vs File [CounterSimulation.java] -> Overall Similarity: 3.66%
  {
    file1: 'Bakery.java',
    file2: 'CounterSimulation.java',
    similarity: 3.66,
    matches: {
      1: [2],      // import java.util.Random;
      41: [41, 61],  // public void run() {
      48: [74, 96],  // } catch (InterruptedException e) {
      63: [41, 61],  // public void run() {
      76: [74, 96],  // } catch (InterruptedException e) {
      84: [82],    // public static void main(String[] args) {
      97: [93],    // Thread.sleep(10000);
      100: [74, 96],  // } catch (InterruptedException e) {
    }
  },
  // File [Bakery.java] vs File [ModernBakery.java] -> Overall Similarity: 1.71%
  {
    file1: 'Bakery.java',
    file2: 'ModernBakery.java',
    similarity: 1.71,
    matches: {
      48: [36, 57],  // } catch (InterruptedException e) {
      76: [36, 57],  // } catch (InterruptedException e) {
      84: [16],    // public static void main(String[] args) {
      90: [42],    // for (int i = 0; i < 5; i++) {
      97: [53],    // Thread.sleep(10000);
      100: [36, 57],  // } catch (InterruptedException e) {
    }
  },
  // File [ModernBakery.java] vs File [ReactiveBakery.java] -> Overall Similarity: 1.12%
  {
    file1: 'ModernBakery.java',
    file2: 'ReactiveBakery.java',
    similarity: 1.12,
    matches: {
      16: [10],    // public static void main(String[] args) {
      36: [43],    // } catch (InterruptedException e) {
      57: [43],    // } catch (InterruptedException e) {
    }
  },
  // File [CounterSimulation.java] vs File [ModernBakery.java] -> Overall Similarity: 0.85%
  {
    file1: 'CounterSimulation.java',
    file2: 'ModernBakery.java',
    similarity: 0.85,
    matches: {
      74: [36, 57],  // } catch (InterruptedException e) {
      82: [16],    // public static void main(String[] args) {
      93: [53],    // Thread.sleep(10000);
      96: [36, 57],  // } catch (InterruptedException e) {
    }
  },
  // File [ModernBakery.java] vs File [StoreSimulation.java] -> Overall Similarity: 0.85%
  {
    file1: 'ModernBakery.java',
    file2: 'StoreSimulation.java',
    similarity: 0.85,
    matches: {
      16: [85],    // public static void main(String[] args) {
      36: [49, 77, 101],  // } catch (InterruptedException e) {
      53: [98],    // Thread.sleep(10000);
      57: [49, 77, 101],  // } catch (InterruptedException e) {
    }
  },
  // File [CounterSimulation.java] vs File [ReactiveBakery.java] -> Overall Similarity: 0.60%
  {
    file1: 'CounterSimulation.java',
    file2: 'ReactiveBakery.java',
    similarity: 0.60,
    matches: {
      74: [43],    // } catch (InterruptedException e) {
      82: [10],    // public static void main(String[] args) {
      96: [43],    // } catch (InterruptedException e) {
    }
  },
  // File [ReactiveBakery.java] vs File [StoreSimulation.java] -> Overall Similarity: 0.59%
  {
    file1: 'ReactiveBakery.java',
    file2: 'StoreSimulation.java',
    similarity: 0.59,
    matches: {
      10: [85],    // public static void main(String[] args) {
      43: [49, 77, 101],  // } catch (InterruptedException e) {
    }
  },
  // File [Bakery.java] vs File [ReactiveBakery.java] -> Overall Similarity: 0.59%
  {
    file1: 'Bakery.java',
    file2: 'ReactiveBakery.java',
    similarity: 0.59,
    matches: {
      48: [43],    // } catch (InterruptedException e) {
      76: [43],    // } catch (InterruptedException e) {
      84: [10],    // public static void main(String[] args) {
      100: [43],    // } catch (InterruptedException e) {
    }
  },
];

/**
 * Get plagiarism matches for a specific file pair
 */
export function getFilePairMatches(file1: string, file2: string): FilePairMatches | null {
  // Extract just the filename from full paths like "Student 1 - Bakery.java"
  const extractFilename = (fullPath: string) => {
    const parts = fullPath.split(' - ');
    return parts.length > 1 ? parts[1] : fullPath;
  };

  const filename1 = extractFilename(file1);
  const filename2 = extractFilename(file2);

  // Check both directions since matches can be listed either way
  const match = PLAGIARISM_MATCHES.find(m => 
    (m.file1 === filename1 && m.file2 === filename2) ||
    (m.file1 === filename2 && m.file2 === filename1)
  );

  if (!match) return null;

  // If files are in reverse order, swap the matches
  if (match.file1 === filename2 && match.file2 === filename1) {
    const reversedMatches: { [lineNumber: number]: number[] } = {};
    
    // Reverse the mapping
    Object.entries(match.matches).forEach(([line1Str, lines2]) => {
      const line1 = parseInt(line1Str);
      lines2.forEach(line2 => {
        if (!reversedMatches[line2]) {
          reversedMatches[line2] = [];
        }
        reversedMatches[line2].push(line1);
      });
    });

    return {
      file1: filename1,
      file2: filename2,
      similarity: match.similarity,
      matches: reversedMatches
    };
  }

  return match;
}

/**
 * Get all plagiarized line numbers for a specific file in a comparison
 */
export function getPlagiarizedLines(file: string, otherFile: string): number[] {
  const matches = getFilePairMatches(file, otherFile);
  if (!matches) return [];

  return Object.keys(matches.matches).map(Number);
}

/**
 * Get matching lines in the other file for a specific line
 */
export function getMatchingLines(file: string, otherFile: string, lineNumber: number): number[] {
  const matches = getFilePairMatches(file, otherFile);
  if (!matches) return [];

  return matches.matches[lineNumber] || [];
}

/**
 * Get the similarity score between two files
 * Returns 100 if files are identical, otherwise returns the score from the report
 */
export function getSimilarityScore(file1: string, file2: string): number | null {
  // Extract just the filename from full paths like "Student 1 - Bakery.java"
  const extractFilename = (fullPath: string) => {
    const parts = fullPath.split(' - ');
    return parts.length > 1 ? parts[1] : fullPath;
  };

  const filename1 = extractFilename(file1);
  const filename2 = extractFilename(file2);

  // If comparing the same file, return 100%
  if (filename1 === filename2) {
    return 100;
  }

  // Find the match in the report
  const match = PLAGIARISM_MATCHES.find(m => 
    (m.file1 === filename1 && m.file2 === filename2) ||
    (m.file1 === filename2 && m.file2 === filename1)
  );

  return match ? match.similarity : null;
}
