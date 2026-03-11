/* Assignment 4 – Cluster C (within cluster 90–100%; vs others ~0–10%) */
public class FiboC_27 {
    public int fib(int n) {
        if (n <= 1) return n;
        int a = 0, b = 1;
        for (int i = 2; i <= n; i++) {
            int t = a + b;
            a = b; b = t;
        }
        return b;
    }
}
