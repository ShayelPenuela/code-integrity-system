//60% plagiarism compared to orginal
#include <iostream>
#include <string>
#include <cctype>

using namespace std;

int countWords(const string& s) {
    int wc = 0;
    bool inWord = false;
    for (size_t i = 0; i < s.length(); ++i) {
        if (isspace(s[i])) {
            inWord = false;
        } else if (!inWord) {
            inWord = true;
            ++wc;
        }
    }
    return wc;
}

int main() {
    string text;
    cout << "Enter text: ";
    getline(cin, text);

    // Frequency array for all ASCII characters (0-127)
    int freq[128] = {0};

    // Count characters (case-insensitive, ignore spaces)
    for (char c : text) {
        if (!isspace(c)) {
            char lower = tolower(c);
            freq[static_cast<int>(lower)]++;
        }
    }

    int words = countWords(text);

    cout << "\n--- Analysis ---\n";
    cout << "Original: \"" << text << "\"\n";
    cout << "Words: " << words << "\n";
    cout << "Character frequencies (case-insensitive, ignoring spaces):\n";

    char mostFreqChar = '\0';
    int maxFreq = 0;

    // Output frequencies and simultaneously find the maximum
    for (int i = 0; i < 128; ++i) {
        if (freq[i] > 0) {
            char ch = static_cast<char>(i);
            cout << "'" << ch << "' : " << freq[i] << "\n";
            if (freq[i] > maxFreq) {
                maxFreq = freq[i];
                mostFreqChar = ch;
            }
        }
    }

    if (mostFreqChar != '\0') {
        cout << "\nMost frequent: '" << mostFreqChar
             << "' (" << maxFreq << " times)\n";
    }

    return 0;
}