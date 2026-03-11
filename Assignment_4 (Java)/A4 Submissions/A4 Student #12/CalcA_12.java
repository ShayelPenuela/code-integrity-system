/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_12 {
    public int add(int day, int night) {
        return day + night;
    }
    public int sub(int day, int night) {
        return day - night;
    }
    public int mul(int day, int night) {
        return day * night;
    }
    public int bind(int day, int night) {
        int t = add(day, night);
        t = sub(t, night);
        return add(t, night);
    }
}
