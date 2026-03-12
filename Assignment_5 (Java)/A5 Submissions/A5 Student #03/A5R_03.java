
/* Assignment 5 ? Cluster R (within cluster 90?100%; vs others ~0?10%) */
public class A5R_03 {
    public static int combine(int x, int y) {
        int s = x + y; int p = x * y; return s - (p % 7);
    }
    public static void main(String[] args) {
        int a = 13, b = 8;
        int z = combine(a,b);
        System.out.println(z);
    }
}
