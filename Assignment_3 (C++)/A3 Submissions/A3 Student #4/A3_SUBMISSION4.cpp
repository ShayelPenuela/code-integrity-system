//0% Plagiarism compared to orginal
#include <iostream>
#include <string>
#include <sstream>
#include <vector>
#include <algorithm>
#include <cctype>

struct TextStatistics {
    std::string original;
    int wordCount;
    std::vector<std::pair<char, int>> frequencies;
    char mostFrequentChar;
    int mostFrequentCount;
};

TextStatistics analyzeText(const std::string& text) {
    TextStatistics stats;
    stats.original = text;

    // Count words by splitting on whitespace
    std::istringstream iss(text);
    std::string word;
    stats.wordCount = 0;
    while (iss >> word) {
        ++stats.wordCount;
    }

    // Frequency array for all possible ASCII characters (0–255)
    std::vector<int> freq(256, 0);

    // Count non‑space characters, case‑insensitive
    for (unsigned char ch : text) {
        if (!std::isspace(ch)) {
            unsigned char lower = std::tolower(ch);
            freq[lower]++;
        }
    }

    // Build list of (character, count) pairs
    for (int i = 0; i < 256; ++i) {
        if (freq[i] > 0) {
            stats.frequencies.emplace_back(static_cast<char>(i), freq[i]);
        }
    }

    // Find the most frequent character using std::max_element
    auto maxIt = std::max_element(stats.frequencies.begin(), stats.frequencies.end(),
        [](const std::pair<char, int>& a, const std::pair<char, int>& b) {
            return a.second < b.second;
        });

    if (maxIt != stats.frequencies.end()) {
        stats.mostFrequentChar = maxIt->first;
        stats.mostFrequentCount = maxIt->second;
    } else {
        stats.mostFrequentChar = '\0';
        stats.mostFrequentCount = 0;
    }

    return stats;
}

int main() {
    std::string input;
    std::cout << "Enter a line: ";
    std::getline(std::cin, input);

    TextStatistics result = analyzeText(input);

    std::cout << "\n========== STATISTICS ==========\n";
    std::cout << "Input: \"" << result.original << "\"\n";
    std::cout << "Word count: " << result.wordCount << "\n";
    std::cout << "Character frequencies (case‑insensitive, excluding spaces):\n";
    for (const auto& p : result.frequencies) {
        std::cout << "  '" << p.first << "' : " << p.second << "\n";
    }
    if (result.mostFrequentChar != '\0') {
        std::cout << "\nMost common character: '" << result.mostFrequentChar
                  << "' (appears " << result.mostFrequentCount << " times)\n";
    }

    return 0;
}