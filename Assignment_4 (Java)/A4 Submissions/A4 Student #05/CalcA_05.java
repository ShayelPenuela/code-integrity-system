/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_05 {
    public int add(int apple, int orange) {
        return apple + orange;
    }
    public int sub(int apple, int orange) {
        return apple - orange;
    }
    public int mul(int apple, int orange) {
        return apple * orange;
    }
    public int combine(int apple, int orange) {
        int t = add(apple, orange);
        t = sub(t, orange);
        return add(t, orange);
    }
}
