
/* Assignment 5 ? Cluster M (within cluster 40?70%; vs others ~0?15%) */
public class A5M_10 {
    static int helper(int u, int v) {
        int r = 0;
        for (int i=0;i<3;i++) { r += (u+v+i); }
        if ((u^v) % 2 == 0) { r += u*v; } else { r -= u-v; }
        return r;
    }
    static int combine(int x, int y) {
        int base = helper(x,y);
        // small refactor: optional adjustment
        base += (x%3==0?2:1);
        return base;
    }
    public static void main(String[] a) {
        int res = combine(25,17);
        System.out.println(res);
    }
}
