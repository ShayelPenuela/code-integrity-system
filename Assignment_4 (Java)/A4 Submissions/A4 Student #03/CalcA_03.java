/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_03 {
    public int add(int left, int right) {
        return left + right;
    }
    public int sub(int left, int right) {
        return left - right;
    }
    public int mul(int left, int right) {
        return left * right;
    }
    public int join(int left, int right) {
        int t = add(left, right);
        t = sub(t, right);
        return add(t, right);
    }
}
