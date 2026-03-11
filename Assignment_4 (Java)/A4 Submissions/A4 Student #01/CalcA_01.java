/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_01 {
    public int add(int alpha, int beta) {
        return alpha + beta;
    }
    public int sub(int alpha, int beta) {
        return alpha - beta;
    }
    public int mul(int alpha, int beta) {
        return alpha * beta;
    }
    public int merge(int alpha, int beta) {
        int t = add(alpha, beta);
        t = sub(t, beta);
        return add(t, beta);
    }
}
