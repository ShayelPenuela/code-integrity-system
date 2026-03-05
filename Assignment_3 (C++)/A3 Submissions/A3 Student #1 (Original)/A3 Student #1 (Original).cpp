#include <iostream>
#include <string>
#include <cctype>
#include <map>

using namespace std;

int countWords(const string& text) {
    int count = 0;
    bool inWord = false;
    
    for (char c : text) {
        if (isspace(c)) {
            inWord = false;
        } else if (!inWord) {
            inWord = true;
            count++;
        }
    }
    return count;
}

int main() {
    string userInput;
    map<char, int> charFrequency;
    int wordCount;
    
    cout << "Enter a line of text: ";
    getline(cin, userInput);
    
    // Count characters (case-insensitive)
    for (char c : userInput) {
        if (!isspace(c)) {
            char lowercaseChar = tolower(c);
            charFrequency[lowercaseChar]++;
        }
    }
    
    wordCount = countWords(userInput);
    
    cout << "\n--- Analysis Results ---\n";
    cout << "Original text: " << userInput << endl;
    cout << "Number of words: " << wordCount << endl;
    cout << "Character frequencies (ignoring case and spaces):\n";
    
    for (const auto& pair : charFrequency) {
        cout << "'" << pair.first << "': " << pair.second << endl;
    }
    
    // Find the most frequent character
    char mostFrequent = '\0';
    int maxCount = 0;
    
    for (const auto& pair : charFrequency) {
        if (pair.second > maxCount) {
            maxCount = pair.second;
            mostFrequent = pair.first;
        }
    }
    
    if (mostFrequent != '\0') {
        cout << "\nMost frequent character: '" << mostFrequent 
             << "' (appears " << maxCount << " times)" << endl;
    }
    
    return 0;
}