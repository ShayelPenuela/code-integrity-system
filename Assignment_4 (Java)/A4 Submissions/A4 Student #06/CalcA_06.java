/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_06 {
    public int add(int north, int south) {
        return north + south;
    }
    public int sub(int north, int south) {
        return north - south;
    }
    public int mul(int north, int south) {
        return north * south;
    }
    public int unite(int north, int south) {
        int t = add(north, south);
        t = sub(t, south);
        return add(t, south);
    }
}
