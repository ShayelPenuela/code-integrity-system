import java.util.Random;

/**
 * High similarity: Maintains the exact logic flow of 
 * the original 'TakeANumber' monitor class.
 */
class QueueManager {
    private int ticketCount = 1;
    private int currentServing = 1;

    // Direct mapping to takeNumber()
    public synchronized int issueTicket() {
        int assigned = ticketCount++;
        System.out.println(Thread.currentThread().getName() + " pulled #" + assigned);
        return assigned;
    }

    // Direct mapping to nextCustomer()
    public synchronized int callNext() {
        if (currentServing < ticketCount) {
            return currentServing++;
        }
        return -1; 
    }

    // Direct mapping to hasCustomers()
    public synchronized boolean isQueueEmpty() {
        return currentServing >= ticketCount;
    }
}

class Visitor extends Thread {
    private static int idSequence = 5000;
    private final int visitorId;
    private final QueueManager manager;
    private final Random rng = new Random();

    public Visitor(QueueManager mgr) {
        this.manager = mgr;
        this.visitorId = idSequence++;
    }

    @Override
    public void run() {
        try {
            Thread.sleep(rng.nextInt(800));
            int myTicket = manager.issueTicket();
            System.out.println("Visitor " + visitorId + " holding ticket: " + myTicket);
        } catch (InterruptedException err) {
            System.err.println(err.getMessage());
        }
    }
}

class ServiceProvider extends Thread {
    private final QueueManager manager;
    private final Random rng = new Random();

    public ServiceProvider(QueueManager mgr) {
        this.manager = mgr;
    }

    @Override
    public void run() {
        while (!isInterrupted()) {
            try {
                if (!manager.isQueueEmpty()) {
                    int targetTicket = manager.callNext();
                    if (targetTicket != -1) {
                        System.out.println("Processing ticket #" + targetTicket);
                        Thread.sleep(rng.nextInt(1200));
                    }
                } else {
                    System.out.println("Service Provider idling...");
                    Thread.sleep(600);
                }
            } catch (InterruptedException e) {
                break; 
            }
        }
    }
}

public class CounterSimulation {
    public static void main(String[] args) {
        QueueManager sharedManager = new QueueManager();
        ServiceProvider worker = new ServiceProvider(sharedManager);
        worker.start();

        // Create 5 visitors (matching the original loop)
        for (int k = 0; k < 5; k++) {
            new Visitor(sharedManager).start();
        }

        try {
            Thread.sleep(10000);
            worker.interrupt();
            System.out.println("End of shift.");
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }
}