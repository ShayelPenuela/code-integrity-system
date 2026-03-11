/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_08 {
    public int add(int hot, int cold) {
        return hot + cold;
    }
    public int sub(int hot, int cold) {
        return hot - cold;
    }
    public int mul(int hot, int cold) {
        return hot * cold;
    }
    public int fuse(int hot, int cold) {
        int t = add(hot, cold);
        t = sub(t, cold);
        return add(t, cold);
    }
}
