
/* Assignment 5 ? Cluster D (different algorithms; ~0?10%) */
public class A5D_08 {
    static boolean isPrime(int n) {
        if (n<2) return false; for(int i=2;i*i<=n;i++) if(n%i==0) return false; return true;
    }
    static int countPrimes(int n) { int c=0; for(int i=2;i<=n;i++) if(isPrime(i)) c++; return c; }
    public static void main(String[] z) { System.out.println(countPrimes(58)); }
}
