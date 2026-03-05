#include <iostream>
#include <string>
#include <cctype>
#include <map>

using namespace std;

int wordCounter(const string& str) {
    int cnt = 0;
    bool inWord = false;
    
    for (char ch : str) {
        if (isspace(ch)) {
            inWord = false;
        } else if (!inWord) {
            inWord = true;
            cnt++;
        }
    }
    return cnt;
}

int main() {
    string inputText;
    map<char, int> freqMap;
    int numWords;
    
    cout << "Enter a line of text: ";
    getline(cin, inputText);
    
    // Count characters (case‑insensitive, ignore spaces)
    for (char ch : inputText) {
        if (!isspace(ch)) {
            char lower = tolower(ch);
            freqMap[lower]++;
        }
    }
    
    numWords = wordCounter(inputText);
    
    cout << "\n--- Analysis Results ---\n";
    cout << "Original text: " << inputText << endl;
    cout << "Number of words: " << numWords << endl;
    cout << "Character frequencies (ignoring case and spaces):\n";
    
    for (const auto& entry : freqMap) {
        cout << "'" << entry.first << "': " << entry.second << endl;
    }
    
    // Find the most frequent character
    char mostFreq = '\0';
    int maxFreq = 0;
    
    for (const auto& entry : freqMap) {
        if (entry.second > maxFreq) {
            maxFreq = entry.second;
            mostFreq = entry.first;
        }
    }
    
    if (mostFreq != '\0') {
        cout << "\nMost frequent character: '" << mostFreq 
             << "' (appears " << maxFreq << " times)" << endl;
    }
    
    return 0;
}