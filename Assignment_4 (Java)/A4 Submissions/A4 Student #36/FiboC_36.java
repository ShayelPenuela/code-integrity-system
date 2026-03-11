/* Assignment 4 – Cluster C (within cluster 90–100%; vs others ~0–10%) */
public class FiboC_36 {
    public int fib(int n) {
        if (n <= 1) return n;
        return fib(n-1) + fib(n-2);
    }
}
