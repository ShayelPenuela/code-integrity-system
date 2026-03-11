/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_04 {
    public int add(int red, int blue) {
        return red + blue;
    }
    public int sub(int red, int blue) {
        return red - blue;
    }
    public int mul(int red, int blue) {
        return red * blue;
    }
    public int blend(int red, int blue) {
        int t = add(red, blue);
        t = sub(t, blue);
        return add(t, blue);
    }
}
