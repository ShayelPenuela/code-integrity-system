/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_09 {
    public int add(int odd, int even) {
        return odd + even;
    }
    public int sub(int odd, int even) {
        return odd - even;
    }
    public int mul(int odd, int even) {
        return odd * even;
    }
    public int sumup(int odd, int even) {
        int t = add(odd, even);
        t = sub(t, even);
        return add(t, even);
    }
}
