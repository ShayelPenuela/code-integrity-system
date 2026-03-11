/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_02 {
    public int add(int foo, int bar) {
        return foo + bar;
    }
    public int sub(int foo, int bar) {
        return foo - bar;
    }
    public int mul(int foo, int bar) {
        return foo * bar;
    }
    public int mix(int foo, int bar) {
        int t = add(foo, bar);
        t = sub(t, bar);
        return add(t, bar);
    }
}
