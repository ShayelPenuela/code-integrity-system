#include <iostream>
#include <string>
#include <vector>

using namespace std;

char calculateLetterGrade(double average) {
    if (average >= 90) {
        return 'A';
    } else if (average >= 80) {
        return 'B';
    } else if (average >= 70) {
        return 'C';
    } else if (average >= 60) {
        return 'D';
    } else {
        return 'F';
    }
}

int main() {
    vector<string> studentNames;
    vector<double> studentAverages;
    vector<char> studentGrades;
    int numberOfStudents;
    
    cout << "Enter the number of students: ";
    cin >> numberOfStudents;
    
    for (int i = 0; i < numberOfStudents; i++) {
        string name;
        int numScores;
        double sum = 0;
        
        cout << "\nEnter student name: ";
        cin >> name;
        
        cout << "How many scores for " << name << "?: ";
        cin >> numScores;
        
        for (int j = 0; j < numScores; j++) {
            double score;
            cout << "Enter score " << (j + 1) << ": ";
            cin >> score;
            sum += score;
        }
        
        double average = sum / numScores;
        char grade = calculateLetterGrade(average);
        
        studentNames.push_back(name);
        studentAverages.push_back(average);
        studentGrades.push_back(grade);
    }
    
    cout << "\n--- Student Grades ---\n";
    cout << "Name\t\tAverage\tGrade\n";
    cout << "------------------------\n";
    
    for (int i = 0; i < numberOfStudents; i++) {
        cout << studentNames[i] << "\t\t" 
             << studentAverages[i] << "\t" 
             << studentGrades[i] << endl;
    }
    
    return 0;
}