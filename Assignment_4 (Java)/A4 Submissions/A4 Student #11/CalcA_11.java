/* Assignment 4 – Cluster A (high similarity 90–100% within cluster; <10% vs others) */
public class CalcA_11 {
    public int add(int earth, int moon) {
        return earth + moon;
    }
    public int sub(int earth, int moon) {
        return earth - moon;
    }
    public int mul(int earth, int moon) {
        return earth * moon;
    }
    public int link(int earth, int moon) {
        int t = add(earth, moon);
        t = sub(t, moon);
        return add(t, moon);
    }
}
