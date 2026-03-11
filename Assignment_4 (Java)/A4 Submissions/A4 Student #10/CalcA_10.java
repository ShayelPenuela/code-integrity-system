/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_10 {
    public int add(int on, int off) {
        return on + off;
    }
    public int sub(int on, int off) {
        return on - off;
    }
    public int mul(int on, int off) {
        return on * off;
    }
    public int toggle(int on, int off) {
        int t = add(on, off);
        t = sub(t, off);
        return add(t, off);
    }
}
