//90% Plagiarism
#include <iostream>
#include <string>
#include <vector>

using namespace std;

char getGrade(double avg) {
    if (avg >= 90) return 'A';
    if (avg >= 80) return 'B';
    if (avg >= 70) return 'C';
    if (avg >= 60) return 'D';
    return 'F';
}

int main() {
    vector<string> names;
    vector<double> averages;
    vector<char> grades;
    int count;

    cout << "Number of students: ";
    cin >> count;

    for (int i = 0; i < count; i++) {
        string name;
        int exams;
        double total = 0;

        cout << "\nStudent name: ";
        cin >> name;
        cout << "How many scores for " << name << "? ";
        cin >> exams;

        for (int j = 0; j < exams; j++) {
            double score;
            cout << "Score " << j + 1 << ": ";
            cin >> score;
            total += score;
        }

        double avg = total / exams;
        char grade = getGrade(avg);

        names.push_back(name);
        averages.push_back(avg);
        grades.push_back(grade);
    }

    cout << "\n=== GRADE REPORT ===\n";
    cout << "Name\tAverage\tGrade\n";
    cout << "--------------------\n";

    for (int i = 0; i < count; i++) {
        cout << names[i] << "\t" << averages[i] << "\t" << grades[i] << endl;
    }

    return 0;
}