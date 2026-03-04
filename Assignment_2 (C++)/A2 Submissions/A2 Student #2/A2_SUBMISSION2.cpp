//50% Plagiarism compared to orginal
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct StudentRecord {
    string fullName;
    double averageScore;
    char letterGrade;
};

char computeGrade(double avg) {
    if (avg >= 90) return 'A';
    if (avg >= 80) return 'B';
    if (avg >= 70) return 'C';
    if (avg >= 60) return 'D';
    return 'F';
}

int main() {
    vector<StudentRecord> classList;
    int studentCount;
    
    cout << "How many students? ";
    cin >> studentCount;
    
    int i = 0;
    while (i < studentCount) {
        string name;
        int scoreCount;
        double total = 0.0;
        
        cout << "\nStudent name: ";
        cin >> name;
        
        cout << "Number of exam scores for " << name << ": ";
        cin >> scoreCount;
        
        for (int j = 1; j <= scoreCount; j++) {
            double score;
            cout << "Score " << j << ": ";
            cin >> score;
            total += score;
        }
        
        double avg = total / scoreCount;
        char grade = computeGrade(avg);
        
        classList.push_back({name, avg, grade});
        i++;
    }
    
    cout << "\n===== GRADE SUMMARY =====\n";
    cout << "Name\t\tAverage\tGrade\n";
    cout << "-------------------------\n";
    
    for (const auto& student : classList) {
        cout << student.fullName << "\t\t"
             << student.averageScore << "\t"
             << student.letterGrade << endl;
    }
    
    return 0;
}