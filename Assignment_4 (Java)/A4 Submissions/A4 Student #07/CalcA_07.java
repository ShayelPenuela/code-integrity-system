/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_07 {
    public int add(int row, int col) {
        return row + col;
    }
    public int sub(int row, int col) {
        return row - col;
    }
    public int mul(int row, int col) {
        return row * col;
    }
    public int stitch(int row, int col) {
        int t = add(row, col);
        t = sub(t, col);
        return add(t, col);
    }
}
