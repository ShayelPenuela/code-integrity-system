//0% plagiarism score
#include <iostream>
#include <iomanip>
#include <map>
#include <vector>
#include <numeric>   // for accumulate

int main() {
    // Use a map to associate each student's name with a vector of scores
    std::map<std::string, std::vector<int>> gradeBook;

    int numStudents;
    std::cout << "How many students? ";
    std::cin >> numStudents;

    // Input phase
    for (int i = 0; i < numStudents; ++i) {
        std::string name;
        std::cout << "\nStudent #" << i + 1 << " name: ";
        std::cin >> name;

        int numScores;
        std::cout << "Number of scores for " << name << ": ";
        std::cin >> numScores;

        std::vector<int> scores;
        for (int j = 0; j < numScores; ++j) {
            int score;
            std::cout << "  Score " << j + 1 << " (0-100): ";
            std::cin >> score;
            // Simple validation
            if (score < 0 || score > 100) {
                std::cout << "    Invalid score. Setting to 0.\n";
                score = 0;
            }
            scores.push_back(score);
        }
        gradeBook[name] = scores;   // store in map
    }

    // Output header
    std::cout << "\n" << std::string(50, '=') << "\n";
    std::cout << std::left << std::setw(15) << "Name"
              << std::setw(12) << "Average"
              << "Grade\n";
    std::cout << std::string(50, '-') << "\n";

    // Lambda to compute letter grade from average
    auto getGrade = [](double avg) -> char {
        if (avg >= 90.0) return 'A';
        if (avg >= 80.0) return 'B';
        if (avg >= 70.0) return 'C';
        if (avg >= 60.0) return 'D';
        return 'F';
    };

    double classTotal = 0.0;
    int totalStudents = 0;

    // Process each student (map is already sorted by name)
    for (const auto& [name, scores] : gradeBook) {
        double sum = std::accumulate(scores.begin(), scores.end(), 0.0);
        double avg = sum / scores.size();
        char grade = getGrade(avg);

        std::cout << std::left << std::setw(15) << name
                  << std::fixed << std::setprecision(2)
                  << std::setw(12) << avg
                  << grade << "\n";

        classTotal += avg;
        ++totalStudents;
    }

    // Class average
    if (totalStudents > 0) {
        std::cout << std::string(50, '-') << "\n";
        std::cout << "Class average: " << std::fixed << std::setprecision(2)
                  << (classTotal / totalStudents) << "\n";
    }

    return 0;
}