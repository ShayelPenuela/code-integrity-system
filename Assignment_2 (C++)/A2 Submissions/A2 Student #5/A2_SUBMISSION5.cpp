//75% Plagiarism 
#include <iostream>
#include <string>

using namespace std;

char gradeFromAverage(double avg) {
    int range = static_cast<int>(avg) / 10;  // 0-10
    switch (range) {
        case 10:
        case 9: return 'A';
        case 8: return 'B';
        case 7: return 'C';
        case 6: return 'D';
        default: return 'F';
    }
}

int main() {
    int numStudents;
    cout << "Enter student count: ";
    cin >> numStudents;

    // Dynamically allocate arrays
    string* names = new string[numStudents];
    double* avgs = new double[numStudents];
    char* grades = new char[numStudents];

    for (int i = 0; i < numStudents; ++i) {
        cout << "\nName: ";
        cin >> names[i];

        int scoreCount;
        cout << "Number of scores: ";
        cin >> scoreCount;

        double sum = 0.0;
        for (int j = 0; j < scoreCount; ++j) {
            double val;
            cout << "Enter score: ";
            cin >> val;
            sum += val;
        }

        avgs[i] = sum / scoreCount;
        grades[i] = gradeFromAverage(avgs[i]);
    }

    cout << "\n-- Results --\n";
    for (int i = 0; i < numStudents; ++i) {
        cout << names[i] << " : " << avgs[i] << " -> " << grades[i] << endl;
    }

    // Clean up
    delete[] names;
    delete[] avgs;
    delete[] grades;

    return 0;
}