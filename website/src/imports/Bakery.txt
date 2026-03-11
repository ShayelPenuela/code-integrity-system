import java.util.Random;

class TakeANumber {
    private int nextNumber = 1;
    private int servingNumber = 1;
    
    public synchronized int takeNumber() {
        int myNumber = nextNumber;
        nextNumber++;
        System.out.println(Thread.currentThread().getName() + 
                          " takes ticket #" + myNumber);
        return myNumber;
    }
    
    public synchronized int nextCustomer() {
        if (servingNumber < nextNumber) {
            int customer = servingNumber;
            servingNumber++;
            return customer;
        }
        return -1; // No customers waiting
    }
    
    public synchronized boolean hasCustomers() {
        return servingNumber < nextNumber;
    }
}

class Customer extends Thread {
    private static int idCounter = 10001;
    private int customerId;
    private TakeANumber takeANumber;
    private Random random = new Random();
    
    public Customer(TakeANumber tan) {
        this.takeANumber = tan;
        this.customerId = idCounter++;
    }
    
    @Override
    public void run() {
        try {
            // Random arrival time
            Thread.sleep(random.nextInt(1000));
            int ticket = takeANumber.takeNumber();
            System.out.println("Customer " + customerId + 
                             " got ticket #" + ticket + ", waiting...");
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }
}

class Clerk extends Thread {
    private TakeANumber takeANumber;
    private Random random = new Random();
    
    public Clerk(TakeANumber tan) {
        this.takeANumber = tan;
    }
    
    @Override
    public void run() {
        while (true) {
            try {
                if (takeANumber.hasCustomers()) {
                    int customer = takeANumber.nextCustomer();
                    if (customer != -1) {
                        System.out.println("Clerk serving ticket #" + customer);
                        Thread.sleep(random.nextInt(1000)); // Service time
                    }
                } else {
                    System.out.println("Clerk waiting for customers...");
                    Thread.sleep(500);
                }
            } catch (InterruptedException e) {
                break; // Exit on interrupt
            }
        }
    }
}

public class Bakery {
    public static void main(String[] args) {
        TakeANumber takeANumber = new TakeANumber();
        Clerk clerk = new Clerk(takeANumber);
        clerk.start();
        
        // Create 5 customers
        for (int i = 0; i < 5; i++) {
            Customer customer = new Customer(takeANumber);
            customer.start();
        }
        
        // Let simulation run for 10 seconds then stop
        try {
            Thread.sleep(10000);
            clerk.interrupt();
            System.out.println("Simulation ended.");
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }
}
