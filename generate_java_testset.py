#!/usr/bin/env python3
"""Generate Java test set with 50 diverse submissions for plagiarism detection (100+ LOC)."""

import os
import shutil
import zipfile
from pathlib import Path

# Base directory
TEST_SET_DIR = Path("TestSet_Java_A4")
OUTPUT_DIR = Path("TestSet_Java_A4/submissions")
if OUTPUT_DIR.exists():
    shutil.rmtree(OUTPUT_DIR)
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Boilerplate Java files
BOILERPLATE_FILES = {
    "DataProcessor.java": '''public interface DataProcessor {
    void processData(int[] data);
    int calculateSum();
    double calculateAverage();
    int findMax();
    int findMin();
    void sortData();
}
''',
    "Algorithm.java": '''public abstract class Algorithm {
    protected int[] data;
    
    public Algorithm(int[] data) {
        this.data = data;
    }
    
    public abstract void execute();
    public abstract int getResult();
}
''',
    "Utility.java": '''public class Utility {
    public static boolean isPrime(int num);
    public static int gcd(int a, int b);
    public static int lcm(int a, int b);
    public static boolean isEven(int num);
}
'''
}

def create_boilerplate():
    """Create boilerplate directory with method signatures."""
    boilerplate_dir = OUTPUT_DIR.parent / "boilerplate"
    if boilerplate_dir.exists():
        shutil.rmtree(boilerplate_dir)
    boilerplate_dir.mkdir(exist_ok=True)
    
    for filename, content in BOILERPLATE_FILES.items():
        with open(boilerplate_dir / filename, 'w') as f:
            f.write(content)
    print(f"Created boilerplate in {boilerplate_dir}")

def build_student_id(student_num):
    """Return a numeric-style student id that looks realistic."""

    return 7345000 + student_num


def generate_student_submission(student_num, variant="unique"):
    """Generate the main Java file for a student submission."""
    
    class_name = f"Assignment{student_num}"
    
    if variant == "bubble_sort":
        code = f'''public class {class_name} {{
    // Field variables for tracking sort metrics
    private int[] numbers;
    private int comparisons = 0;
    private int swaps = 0;
    private long executionTime = 0;
    private static final String VERSION = "1.0";
    
    // Constructor: Initialize with input array
    // @param arr - the input array to be sorted
    public {class_name}(int[] arr) {{
        // Null check for safety
        if (arr == null) {{
            throw new IllegalArgumentException("Array cannot be null");
        }}
        // Clone array to avoid external modifications
        this.numbers = arr.clone();
        this.comparisons = 0;
        this.swaps = 0;
    }}
    
    // Main bubble sort algorithm
    // Time complexity: O(n^2), Space complexity: O(1)
    public void bubbleSort() {{
        long startTime = System.nanoTime();
        int n = numbers.length;
        // Outer loop: iterate through all elements
        for (int i = 0; i < n - 1; i++) {{
            boolean swapped = false;
            // Inner loop: compare adjacent elements and swap if needed
            for (int j = 0; j < n - i - 1; j++) {{
                comparisons++;
                if (numbers[j] > numbers[j + 1]) {{
                    // Swap elements
                    int temp = numbers[j];
                    numbers[j] = numbers[j + 1];
                    numbers[j + 1] = temp;
                    swaps++;
                    swapped = true;
                }}
            }}
            // Optimization: if no swaps occurred, array is already sorted
            if (!swapped) break;
        }}
        executionTime = System.nanoTime() - startTime;
    }}
    
    // Getter method for comparison count
    // Returns the number of comparisons made during sort
    public int getComparisons() {{
        return comparisons;
    }}
    
    // Getter method for swap count
    public int getSwaps() {{
        return swaps;
    }}
    
    // Returns execution time in nanoseconds
    public long getExecutionTime() {{
        return executionTime;
    }}
    
    // Return a clone of the sorted array
    // Prevents external modification of the internal state
    public int[] getSortedArray() {{
        return numbers.clone();
    }}
    
    // Linear search: find the index of target value
    // @param target - the value to search for
    // @return index if found, -1 otherwise
    public int findTarget(int target) {{
        for (int i = 0; i < numbers.length; i++) {{
            if (numbers[i] == target) {{
                return i;
            }}
        }}
        return -1;
    }}
    
    // Calculate the sum of all elements
    public int sumAllElements() {{
        int sum = 0;
        for (int num : numbers) {{
            sum += num;
        }}
        return sum;
    }}
    
    // Calculate arithmetic mean (average)
    public double calculateMean() {{
        if (numbers.length == 0) return 0.0;
        return (double) sumAllElements() / numbers.length;
    }}
    
    // Find maximum value in array
    public int getMaxValue() {{
        int max = numbers[0];
        for (int num : numbers) {{
            if (num > max) max = num;
        }}
        return max;
    }}
    
    // Find minimum value in array
    public int getMinValue() {{
        int min = numbers[0];
        for (int num : numbers) {{
            if (num < min) min = num;
        }}
        return min;
    }}
    
    // Calculate median value - requires internal sort
    // TODO: Optimize median calculation with quickselect algorithm
    public int getMedian() {{
        int[] sorted = numbers.clone();
        int n = sorted.length;
        // Sort the cloned array
        for (int i = 0; i < n - 1; i++) {{
            for (int j = 0; j < n - i - 1; j++) {{
                if (sorted[j] > sorted[j + 1]) {{
                    int temp = sorted[j];
                    sorted[j] = sorted[j + 1];
                    sorted[j + 1] = temp;
                }}
            }}
        }}
        if (sorted.length % 2 == 0) {{
            return (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
        }}
        return sorted[sorted.length / 2];
    }}
    
    // Check if array is already sorted
    public boolean isSorted() {{
        for (int i = 0; i < numbers.length - 1; i++) {{
            if (numbers[i] > numbers[i + 1]) {{
                return false;
            }}
        }}
        return true;
    }}
    
    // Reverse the array in-place
    public void reverse() {{
        int left = 0, right = numbers.length - 1;
        while (left < right) {{
            int temp = numbers[left];
            numbers[left] = numbers[right];
            numbers[right] = temp;
            left++;
            right--;
        }}
    }}
    
    // Count frequency of a specific value in the array
    public int countFrequency(int value) {{
        int count = 0;
        for (int num : numbers) {{
            if (num == value) count++;
        }}
        return count;
    }}
    
    // Find the second maximum value
    // Assumes array has at least 2 elements
    public int getSecondMax() {{
        int max = Integer.MIN_VALUE;
        int secondMax = Integer.MIN_VALUE;
        for (int num : numbers) {{
            if (num > max) {{
                secondMax = max;
                max = num;
            }} else if (num > secondMax) {{
                secondMax = num;
            }}
        }}
        return secondMax;
    }}
}}'''
    
    elif variant == "insertion_sort":
        code = f'''public class {class_name} {{
    // Array to be sorted
    private int[] arr;
    // Metrics tracking
    private int swaps = 0;
    private int shifts = 0;
    private long timeElapsed = 0;
    private boolean sorted = false;
    
    // Constructor with input validation
    // @param input - the array to sort
    public {class_name}(int[] input) {{
        if (input == null) {{
            throw new IllegalArgumentException("Input array cannot be null");
        }}
        this.arr = input.clone();
        this.swaps = 0;
        this.shifts = 0;
        this.sorted = false;
    }}
    
    // Main insertion sort algorithm
    // Builds sorted array one item at a time
    // Time: O(n^2) worst case, O(n) best case; Space: O(1)
    public void insertionSort() {{
        long start = System.nanoTime();
        for (int i = 1; i < arr.length; i++) {{
            int key = arr[i];
            int j = i - 1;
            // Shift elements greater than key
            while (j >= 0 && arr[j] > key) {{
                arr[j + 1] = arr[j];
                j--;
                shifts++;
            }}
            // Insert key at correct position
            arr[j + 1] = key;
            swaps++;
        }}
        timeElapsed = System.nanoTime() - start;
        sorted = true;
    }}
    
    // Getter for swap count
    public int getSwapCount() {{
        return swaps;
    }}
    
    // Getter for shift count
    public int getShiftCount() {{
        return shifts;
    }}
    
    // Get execution time in nanoseconds
    public long getElapsedTime() {{
        return timeElapsed;
    }}
    
    // Return sorted array (cloned for safety)
    public int[] getResult() {{
        return arr.clone();
    }}
    
    // Linear search for value
    public boolean search(int value) {{
        for (int x : arr) {{
            if (x == value) return true;
        }}
        return false;
    }}
    
    // Calculate sum of elements
    public int sum() {{
        int total = 0;
        for (int x : arr) {{
            total += x;
        }}
        return total;
    }}
    
    // Calculate average (mean)
    public double average() {{
        if (arr.length == 0) return 0.0;
        return (double) sum() / arr.length;
    }}
    
    // Find maximum element
    public int max() {{
        int m = arr[0];
        for (int x : arr) {{
            if (x > m) m = x;
        }}
        return m;
    }}
    
    // Find minimum element
    public int min() {{
        int m = arr[0];
        for (int x : arr) {{
            if (x < m) m = x;
        }}
        return m;
    }}
    
    // Remove duplicate values using HashSet
    // Returns array with unique elements only
    public int[] removeDuplicates() {{
        java.util.Set<Integer> set = new java.util.LinkedHashSet<>();
        for (int x : arr) {{
            set.add(x);
        }}
        int[] result = new int[set.size()];
        int idx = 0;
        for (int x : set) {{
            result[idx++] = x;
        }}
        return result;
    }}
    
    // Check if array is sorted
    public boolean isSorted() {{
        for (int i = 0; i < arr.length - 1; i++) {{
            if (arr[i] > arr[i + 1]) return false;
        }}
        return true;
    }}
    
    // Print array to console
    public void printArray() {{
        for (int x : arr) {{
            System.out.print(x + " ");
        }}
        System.out.println();
    }}
    
    // Find first index of value
    public int indexOf(int value) {{
        for (int i = 0; i < arr.length; i++) {{
            if (arr[i] == value) return i;
        }}
        return -1;
    }}
    
    // Find last index of value
    public int lastIndexOf(int value) {{
        for (int i = arr.length - 1; i >= 0; i--) {{
            if (arr[i] == value) return i;
        }}
        return -1;
    }}
}}'''
    
    elif variant == "quick_sort":
        code = f'''public class {class_name} {{
    // Data and metrics
    private int[] data;
    private int partitionCount = 0;
    private int comparisonCount = 0;
    private long sortTime = 0;
    
    // Initialize with input array
    // NOTE: Division-and-conquer approach
    public {class_name}(int[] input) {{
        if (input == null) {{
            throw new IllegalArgumentException("Input cannot be null");
        }}
        this.data = input.clone();
        this.partitionCount = 0;
        this.comparisonCount = 0;
    }}
    
    // Public method to initiate quicksort
    public void quickSort() {{
        long start = System.nanoTime();
        if (data.length > 1) {{
            qSort(0, data.length - 1);
        }}
        sortTime = System.nanoTime() - start;
    }}
    
    // Recursive quicksort implementation
    private void qSort(int low, int high) {{
        if (low < high) {{
            // Partition and get pivot index
            int pi = partition(low, high);
            // Recursively sort left partition
            qSort(low, pi - 1);
            // Recursively sort right partition
            qSort(pi + 1, high);
        }}
    }}
    
    // Partition using Lomuto scheme
    // Returns index of pivot element
    private int partition(int low, int high) {{
        int pivot = data[high];
        int i = low - 1;
        // Rearrange elements around pivot
        for (int j = low; j < high; j++) {{
            comparisonCount++;
            if (data[j] < pivot) {{
                i++;
                swap(i, j);
            }}
        }}
        swap(i + 1, high);
        partitionCount++;
        return i + 1;
    }}
    
    // Swap two elements in the array
    private void swap(int i, int j) {{
        int temp = data[i];
        data[i] = data[j];
        data[j] = temp;
    }}
    
    // Return sorted array clone
    public int[] getSorted() {{
        return data.clone();
    }}
    
    // Get partition count metric
    public int getPartitionCount() {{
        return partitionCount;
    }}
    
    // Get total comparisons
    public int getComparisonCount() {{
        return comparisonCount;
    }}
    
    // Get sort execution time
    public long getSortTime() {{
        return sortTime;
    }}
    
    // Binary search (assumes array is sorted)
    public int binarySearch(int target) {{
        int left = 0, right = data.length - 1;
        while (left <= right) {{
            int mid = left + (right - left) / 2;
            if (data[mid] == target) return mid;
            if (data[mid] < target) left = mid + 1;
            else right = mid - 1;
        }}
        return -1;
    }}
    
    // Linear search implementation
    public int linearSearch(int target) {{
        for (int i = 0; i < data.length; i++) {{
            if (data[i] == target) return i;
        }}
        return -1;
    }}
    
    // Calculate sum of all elements
    public int getSum() {{
        int s = 0;
        for (int x : data) s += x;
        return s;
    }}
    
    // Calculate mean/average
    public double getMean() {{
        return data.length == 0 ? 0 : (double) getSum() / data.length;
    }}
    
    // Get maximum value
    public int getMax() {{
        int m = data[0];
        for (int x : data) if (x > m) m = x;
        return m;
    }}
    
    // Get minimum value
    public int getMin() {{
        int m = data[0];
        for (int x : data) if (x < m) m = x;
        return m;
    }}
    
    // Check if value exists in array
    public boolean contains(int value) {{
        for (int x : data) {{
            if (x == value) return true;
        }}
        return false;
    }}
    
    // Reverse the array in-place
    public void reverse() {{
        int left = 0, right = data.length - 1;
        while (left < right) {{
            swap(left, right);
            left++;
            right--;
        }}
    }}
}}'''
    
    elif variant == "selection_sort":
        code = f'''public class {class_name} {{
    // Array and metrics
    private int[] elements;
    private int selections = 0;
    private int swapCount = 0;
    private long duration = 0;
    
    // Constructor
    public {class_name}(int[] array) {{
        if (array == null) {{
            throw new IllegalArgumentException("Array is null");
        }}
        this.elements = array.clone();
        this.selections = 0;
        this.swapCount = 0;
    }}
    
    // Selection Sort: O(n^2) always
    // Finds minimum element for each position
    public void selectionSort() {{
        long startTime = System.currentTimeMillis();
        int n = elements.length;
        // For each position, find minimum element in remaining unsorted portion
        for (int i = 0; i < n - 1; i++) {{
            int minIdx = i;
            // Find minimum in unsorted portion
            for (int j = i + 1; j < n; j++) {{
                selections++;
                if (elements[j] < elements[minIdx]) {{
                    minIdx = j;
                }}
            }}
            // Swap if minimum found at different position
            if (minIdx != i) {{
                int temp = elements[i];
                elements[i] = elements[minIdx];
                elements[minIdx] = temp;
                swapCount++;
            }}
        }}
        duration = System.currentTimeMillis() - startTime;
    }}
    
    // Return cloned sorted array
    public int[] getFinal() {{
        return elements.clone();
    }}
    
    // Get selection count metric
    public int getSelectionCount() {{
        return selections;
    }}
    
    // Get swap count
    public int getSwapCount() {{
        return swapCount;
    }}
    
    // Get execution duration in milliseconds
    public long getDuration() {{
        return duration;
    }}
    
    // Search for specific value
    public int searchValue(int val) {{
        for (int i = 0; i < elements.length; i++) {{
            if (elements[i] == val) {{
                return i;
            }}
        }}
        return -1;
    }}
    
    // Calculate total sum
    public int getTotalSum() {{
        int total = 0;
        for (int e : elements) {{
            total += e;
        }}
        return total;
    }}
    
    // Calculate arithmetic mean
    public double getAverage() {{
        if (elements.length == 0) return 0.0;
        return (double) getTotalSum() / elements.length;
    }}
    
    // Find maximum value
    public int getMaximum() {{
        int maxVal = elements[0];
        for (int e : elements) {{
            if (e > maxVal) maxVal = e;
        }}
        return maxVal;
    }}
    
    // Find minimum value
    public int getMinimum() {{
        int minVal = elements[0];
        for (int e : elements) {{
            if (e < minVal) minVal = e;
        }}
        return minVal;
    }}
    
    // Return cloned array
    public int[] copyArray() {{
        return elements.clone();
    }}
    
    // Check if array contains value
    public boolean contains(int value) {{
        for (int e : elements) {{
            if (e == value) return true;
        }}
        return false;
    }}
    
    // Print elements to console
    public void printElements() {{
        for (int e : elements) {{
            System.out.print(e + " ");
        }}
        System.out.println();
    }}
    
    // Calculate median value
    public int getMedianValue() {{
        int[] sorted = elements.clone();
        // Sort using selection sort
        for (int i = 0; i < sorted.length - 1; i++) {{
            int minIdx = i;
            for (int j = i + 1; j < sorted.length; j++) {{
                if (sorted[j] < sorted[minIdx]) {{
                    minIdx = j;
                }}
            }}
            if (minIdx != i) {{
                int temp = sorted[i];
                sorted[i] = sorted[minIdx];
                sorted[minIdx] = temp;
            }}
        }}
        return sorted[sorted.length / 2];
    }}
}}'''
    
    else:  # merge_sort
        code = f'''public class {class_name} {{
    // Array to sort and metrics
    private int[] vals;
    private int mergeOps = 0;
    private int compCount = 0;
    private long execTime = 0;
    
    // Constructor with null check
    public {class_name}(int[] arr) {{
        if (arr == null) {{
            throw new IllegalArgumentException("Array is null");
        }}
        this.vals = arr.clone();
        this.mergeOps = 0;
        this.compCount = 0;
    }}
    
    // Public sort method
    // Time: O(n log n), Space: O(n) for temporary arrays
    public void mergeSort() {{
        long start = System.nanoTime();
        if (vals.length > 1) {{
            // Start sorting from entire array
            mergeS(0, vals.length - 1);
        }}
        execTime = System.nanoTime() - start;
    }}
    
    // Recursive merge sort helper
    private void mergeS(int left, int right) {{
        if (left < right) {{
            // Calculate midpoint
            int mid = (left + right) / 2;
            // Sort left half
            mergeS(left, mid);
            // Sort right half
            mergeS(mid + 1, right);
            // Merge the two sorted halves
            merge(left, mid, right);
        }}
    }}
    
    // Merge two sorted subarrays
    private void merge(int left, int mid, int right) {{
        // Create temporary array for merging
        int[] temp = new int[right - left + 1];
        int i = left, j = mid + 1, k = 0;
        
        // Merge elements from both halves
        while (i <= mid && j <= right) {{
            compCount++;
            if (vals[i] <= vals[j]) {{
                temp[k++] = vals[i++];
            }} else {{
                temp[k++] = vals[j++];
            }}
        }}
        
        // Copy remaining elements from left half
        while (i <= mid) temp[k++] = vals[i++];
        // Copy remaining elements from right half
        while (j <= right) temp[k++] = vals[j++];
        
        // Copy merged elements back to original array
        for (i = left, k = 0; i <= right; i++, k++) {{
            vals[i] = temp[k];
        }}
        mergeOps++;
    }}
    
    // Return cloned sorted array
    public int[] getOutput() {{
        return vals.clone();
    }}
    
    // Get merge operation count
    public int getMergeOperations() {{
        return mergeOps;
    }}
    
    // Get comparison count
    public int getComparisonCount() {{
        return compCount;
    }}
    
    // Get execution time in nanoseconds
    public long getExecTime() {{
        return execTime;
    }}
    
    // Check if value exists
    public boolean contains(int x) {{
        for (int v : vals) {{
            if (v == x) return true;
        }}
        return false;
    }}
    
    // Calculate sum of all elements
    public int sumAll() {{
        int s = 0;
        for (int v : vals) s += v;
        return s;
    }}
    
    // Calculate average/mean
    public double avgAll() {{
        return vals.length == 0 ? 0 : (double) sumAll() / vals.length;
    }}
    
    // Find maximum value
    public int findMax() {{
        int m = vals[0];
        for (int v : vals) if (v > m) m = v;
        return m;
    }}
    
    // Find minimum value
    public int findMin() {{
        int m = vals[0];
        for (int v : vals) if (v < m) m = v;
        return m;
    }}
    
    // Find index of value (-1 if not found)
    public int findIndex(int val) {{
        for (int i = 0; i < vals.length; i++) {{
            if (vals[i] == val) return i;
        }}
        return -1;
    }}
    
    // Count occurrences of value
    public int countOccurrences(int val) {{
        int count = 0;
        for (int v : vals) {{
            if (v == val) count++;
        }}
        return count;
    }}
    
    // Reverse array in-place
    public void reverse() {{
        int left = 0, right = vals.length - 1;
        while (left < right) {{
            int temp = vals[left];
            vals[left] = vals[right];
            vals[right] = temp;
            left++;
            right--;
        }}
    }}
}}'''
    
    return code


def generate_helper_files(student_num, variant, student_id, file_count):
    """Generate extra Java files to make each submission look like a real project."""

    files = {}

    files[f"Assignment{student_num}.java"] = generate_student_submission(student_num, variant)

    if file_count >= 2:
        files["SortHelper.java"] = f'''public class SortHelper {{
    // Shared helper methods for array handling
    // This file keeps common logic out of the main class

    public int[] cloneArray(int[] input) {{
        if (input == null) {{
            return new int[0];
        }}
        return input.clone();
    }}

    public void swap(int[] data, int left, int right) {{
        // Basic swap helper used by multiple algorithms
        int temp = data[left];
        data[left] = data[right];
        data[right] = temp;
    }}

    public boolean isSorted(int[] data) {{
        for (int i = 0; i < data.length - 1; i++) {{
            if (data[i] > data[i + 1]) {{
                return false;
            }}
        }}
        return true;
    }}

    public int sum(int[] data) {{
        int total = 0;
        for (int value : data) {{
            total += value;
        }}
        return total;
    }}
}}
'''

    if file_count >= 3:
        files["MetricsTracker.java"] = f'''public class MetricsTracker {{
    // Tracks comparisons and swaps for the submission
    private int comparisons;
    private int swaps;
    private long elapsedNanos;

    public MetricsTracker() {{
        this.comparisons = 0;
        this.swaps = 0;
        this.elapsedNanos = 0L;
    }}

    public void addComparison() {{
        comparisons++;
    }}

    public void addSwap() {{
        swaps++;
    }}

    public void setElapsed(long nanos) {{
        elapsedNanos = nanos;
    }}

    public int getComparisons() {{
        return comparisons;
    }}

    public int getSwaps() {{
        return swaps;
    }}

    public long getElapsedNanos() {{
        return elapsedNanos;
    }}

    public String getSummary() {{
        return "comparisons=" + comparisons + ", swaps=" + swaps + ", time=" + elapsedNanos;
    }}
}}
'''

    if file_count >= 4:
        files["ArrayPrinter.java"] = f'''public class ArrayPrinter {{
    // Small utility class for debugging output

    public void printArray(int[] data) {{
        for (int value : data) {{
            System.out.print(value + " ");
        }}
        System.out.println();
    }}

    public void printTitle(String title) {{
        System.out.println("=== " + title + " ===");
    }}

    public String formatArray(int[] data) {{
        StringBuilder builder = new StringBuilder();
        for (int i = 0; i < data.length; i++) {{
            builder.append(data[i]);
            if (i < data.length - 1) {{
                builder.append(", ");
            }}
        }}
        return builder.toString();
    }}
}}
'''

    return files

def create_all_submissions():
    """Create 50 student submissions with similar pairs, triples, and multi-file layouts."""

    variants = ["bubble_sort", "insertion_sort", "quick_sort", "selection_sort", "merge_sort"]
    submission_layouts = [1, 3, 4, 1, 3, 4, 1, 4, 3, 1]

    # Create 50 submissions
    for i in range(1, 51):
        if i in [25, 26]:
            variant = "bubble_sort"
        elif i in [30, 31, 32]:
            variant = "insertion_sort"
        else:
            variant = variants[(i - 1) % len(variants)]

        if i in [25, 26]:
            main_code = generate_student_submission(i, variant)
            if i == 26:
                main_code = main_code.replace("comparisons", "compCount")
                main_code = main_code.replace("getComparisons()", "getCompCount()")
                main_code = main_code.replace("bubbleSort()", "sortBubble()")
        elif i in [30, 31, 32]:
            main_code = generate_student_submission(i, variant)
            if i in [31, 32]:
                main_code = main_code.replace("swaps", f"swapCounter{i}")
                main_code = main_code.replace("getSwapCount()", f"getSwapCounter{i}()")
                main_code = main_code.replace("insertionSort()", f"sort{i}()")
        else:
            main_code = generate_student_submission(i, variant)

        student_id = build_student_id(i)
        file_count = submission_layouts[(i - 1) % len(submission_layouts)]
        if i in [25, 26]:
            file_count = 4
        elif i in [30, 31, 32]:
            file_count = 3
        submission_files = generate_helper_files(i, variant, student_id, file_count)

        student_dir = OUTPUT_DIR / f"{student_id}"
        student_dir.mkdir(exist_ok=True)

        for filename, content in submission_files.items():
            if filename == f"Assignment{i}.java":
                content = main_code
            with open(student_dir / filename, 'w') as f:
                f.write(content)

        if i % 10 == 0:
            print(f"Created {i} student submissions...")

    print("✓ Created all 50 student submissions as multi-file student folders")

def create_zip_submissions():
    """Zip each student folder preserving the numeric student id folder."""

    zips_dir = OUTPUT_DIR.parent / "submission_zips"
    if zips_dir.exists():
        shutil.rmtree(zips_dir)
    zips_dir.mkdir(exist_ok=True)

    for i in range(1, 51):
        student_id = build_student_id(i)
        student_folder = OUTPUT_DIR / f"{student_id}"
        zip_path = zips_dir / f"Student_{i:02d}_{student_id}.zip"

        with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:
            for file in student_folder.rglob("*"):
                if file.is_file():
                    zf.write(file, arcname=file.relative_to(OUTPUT_DIR))

        if i % 10 == 0:
            print(f"Zipped {i} submissions...")

    print("✓ Created 50 individual submission zips")

def create_master_testset():
    """Create the main test set zip containing only student submission zips."""

    zips_dir = OUTPUT_DIR.parent / "submission_zips"

    master_zip = Path("TestSet_Java_A4_MainTestSet.zip")
    if master_zip.exists():
        master_zip.unlink()

    with zipfile.ZipFile(master_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
        for zfile in sorted(zips_dir.glob("*.zip")):
            zf.write(zfile, arcname=f"submissions/{zfile.name}")

    print(f"✓ Created {master_zip.name} ({master_zip.stat().st_size / (1024*1024):.2f} MB)")


def create_boilerplate_zip():
    """Create a separate zip containing only boilerplate Java files."""

    boilerplate_dir = OUTPUT_DIR.parent / "boilerplate"
    boilerplate_zip = Path("TestSet_Java_A4_Boilerplate.zip")
    if boilerplate_zip.exists():
        boilerplate_zip.unlink()

    with zipfile.ZipFile(boilerplate_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
        for file in sorted(boilerplate_dir.glob("*")):
            if file.is_file():
                zf.write(file, arcname=file.name)

    print(f"✓ Created {boilerplate_zip.name} ({boilerplate_zip.stat().st_size / (1024*1024):.2f} MB)")

if __name__ == "__main__":
    print("Generating Java test set for plagiarism detection (100+ LOC)...\n")
    
    create_boilerplate()
    create_all_submissions()
    create_zip_submissions()
    create_master_testset()
    create_boilerplate_zip()
    
    print("\n✓✓✓ Java test set generation complete! ✓✓✓")
    print(f"\nLocations:")
    print(f"  - TestSet_Java_A4_MainTestSet.zip")
    print(f"  - TestSet_Java_A4_Boilerplate.zip")
    print(f"\nTest Set Specifications:")
    print(f"  ✓ 50 student submissions")
    print(f"  ✓ 100+ LOC per submission (excluding comments)")
    print(f"  ✓ 5 unique algorithm variants (bubble, insertion, quick, selection, merge)")
    print(f"  ✓ Similar pair: Students 25 & 26 (both bubble sort, variable renaming)")
    print(f"  ✓ Similar triple: Students 30, 31, 32 (all insertion sort, method renaming)")
    print(f"  ✓ Boilerplate: 3 interface/abstract class files with method signatures")
    print(f"  ✓ Multi-file student folders named like numeric ids (e.g. 7345001)")
    print(f"  ✓ Ready for Phase 3 submission")
