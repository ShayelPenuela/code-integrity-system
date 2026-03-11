/* Assignment 4 – Cluster B (moderate similarity ~60–80% within cluster; <15% vs other clusters) */
public class CalcB_22 {
    public int mul(int a, int b) { return a * b; }
    public int sub(int a, int b) { return a - b; }
    public int add(int a, int b) { return a + b; }
    public int mix(int a, int b) { int t = mul(a, b); return add(t, a); }    public int square(int x) { return mul(x, x); }
}
