
/* Assignment 5 ? Cluster S (skeleton-heavy; after explicit suppression expect 10?30%) */
// uses A5SkeletonIO
public class A5S_01 {
    static int uniqueLogic(int a, int b) {
        // tiny unique bit per student
        return (a-b) -1;
    }
    public static void main(String[] args) {
        int[] in = A5SkeletonIO.readInputs();
        int out = uniqueLogic(in[0], in[1]);
        A5SkeletonIO.printResult("ans", out);
    }
}
