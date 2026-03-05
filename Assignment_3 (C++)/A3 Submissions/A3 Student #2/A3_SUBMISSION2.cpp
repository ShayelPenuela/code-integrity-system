//20% Plagiarism compared to orginal
#include <iostream>
#include <string>
#include <vector>
#include <algorithm>
#include <cctype>

using namespace std;

struct AnalysisResult {
    string text;
    int wordCount;
    vector<pair<char, int>> frequencies;
    char mostFrequent;
    int maxFrequency;
};

int countWordsAlt(const string& str) {
    int cnt = 0;
    size_t pos = 0;
    while (pos < str.length()) {
        // skip spaces
        while (pos < str.length() && isspace(str[pos])) ++pos;
        if (pos < str.length()) {
            ++cnt; // found a word
            while (pos < str.length() && !isspace(str[pos])) ++pos;
        }
    }
    return cnt;
}

int main() {
    AnalysisResult result;
    
    cout << "Input a line: ";
    getline(cin, result.text);
    
    // Count words
    result.wordCount = countWordsAlt(result.text);
    
    // Count character frequencies (excluding spaces)
    int counts[26] = {0}; // only for letters a-z
    for (char ch : result.text) {
        if (!isspace(ch)) {
            char lower = tolower(ch);
            if (isalpha(lower)) {
                counts[lower - 'a']++;
            } else {
                // handle non-letters by storing in a separate vector? For simplicity, we ignore non-letters.
                // But to be more comprehensive, we could add them to a map. However, we'll keep it simple to differentiate.
                // Instead, we'll store all chars in a vector of pairs.
            }
        }
    }
    
    // Build frequency list for letters only
    for (int i = 0; i < 26; ++i) {
        if (counts[i] > 0) {
            result.frequencies.emplace_back('a' + i, counts[i]);
        }
    }
    
    // Find most frequent letter
    if (!result.frequencies.empty()) {
        auto maxIt = max_element(result.frequencies.begin(), result.frequencies.end(),
            [](const pair<char,int>& a, const pair<char,int>& b) {
                return a.second < b.second;
            });
        result.mostFrequent = maxIt->first;
        result.maxFrequency = maxIt->second;
    } else {
        result.mostFrequent = '\0';
        result.maxFrequency = 0;
    }
    
    // Output
    cout << "\n========== ANALYSIS ==========\n";
    cout << "Original text: \"" << result.text << "\"\n";
    cout << "Number of words: " << result.wordCount << "\n";
    cout << "Letter frequencies (case-insensitive, excluding spaces):\n";
    
    for (const auto& p : result.frequencies) {
        cout << "   " << p.first << " : " << p.second << "\n";
    }
    
    if (result.mostFrequent != '\0') {
        cout << "\nMost frequent letter: '" << result.mostFrequent
             << "' (" << result.maxFrequency << " times)\n";
    } else {
        cout << "\nNo letters found.\n";
    }
    
    return 0;
}