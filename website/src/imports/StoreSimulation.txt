//100% Similarity score compared to original
import java.util.Random;

class TicketSystem {
    private int ticketPointer = 1;
    private int currentServing = 1;
    
    public synchronized int getTicket() {
        int ticketId = ticketPointer;
        ticketPointer++;
        System.out.println(Thread.currentThread().getName() + 
                          " pulls ticket #" + ticketId);
        return ticketId;
    }
    
    public synchronized int fetchNext() {
        if (currentServing < ticketPointer) {
            int user = currentServing;
            currentServing++;
            return user;
        }
        return -1; // No users in queue
    }
    
    public synchronized boolean isUserWaiting() {
        return currentServing < ticketPointer;
    }
}

class User extends Thread {
    private static int serialCounter = 10001;
    private int userId;
    private TicketSystem system;
    private Random rng = new Random();
    
    public User(TicketSystem ts) {
        this.system = ts;
        this.userId = serialCounter++;
    }
    
    @Override
    public void run() {
        try {
            // Random arrival time
            Thread.sleep(rng.nextInt(1000));
            int stub = system.getTicket();
            System.out.println("User " + userId + 
                               " received stub #" + stub + ", waiting...");
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }
}

class Employee extends Thread {
    private TicketSystem system;
    private Random rng = new Random();
    
    public Employee(TicketSystem ts) {
        this.system = ts;
    }
    
    @Override
    public void run() {
        while (true) {
            try {
                if (system.isUserWaiting()) {
                    int task = system.fetchNext();
                    if (task != -1) {
                        System.out.println("Employee processing stub #" + task);
                        Thread.sleep(rng.nextInt(1000)); // Processing time
                    }
                } else {
                    System.out.println("Employee awaiting users...");
                    Thread.sleep(500);
                }
            } catch (InterruptedException e) {
                break; // Exit on interrupt
            }
        }
    }
}

public class StoreSimulation {
    public static void main(String[] args) {
        TicketSystem sharedSystem = new TicketSystem();
        Employee worker = new Employee(sharedSystem);
        worker.start();
        
        // Create 5 users
        for (int x = 0; x < 5; x++) {
            User visitor = new User(sharedSystem);
            visitor.start();
        }
        
        // Let simulation run for 10 seconds then stop
        try {
            Thread.sleep(10000);
            worker.interrupt();
            System.out.println("Process finalized.");
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }
}