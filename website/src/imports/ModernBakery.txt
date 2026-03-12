//50% Plagiarism compared to original
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * High-level architecture change: 
 * Using a LinkedBlockingQueue instead of synchronized counters.
 * This shifts the logic from "checking if a number is ready" 
 * to "waiting for a data event."
 */
public class ModernBakery {
    // The core 'TakeANumber' logic is now encapsulated in a thread-safe Queue
    private static final BlockingQueue<Integer> ticketQueue = new LinkedBlockingQueue<>();
    private static final AtomicInteger ticketGenerator = new AtomicInteger(1);

    public static void main(String[] args) {
        // Using an ExecutorService instead of manual 'new Thread().start()'
        // This is a major structural departure from the original code.
        ExecutorService staffPool = Executors.newSingleThreadExecutor();
        ScheduledExecutorService customerArrivals = Executors.newScheduledThreadPool(1);

        System.out.println("--- Bakery Open ---");

        // The Clerk's logic is now a functional Lambda
        staffPool.submit(() -> {
            try {
                while (!Thread.currentThread().isInterrupted()) {
                    // .take() blocks until a ticket is available, removing the need 
                    // for the "if(hasCustomers)" check and the "else sleep" logic.
                    Integer currentTicket = ticketQueue.take();
                    System.out.printf("[Staff] Now serving ticket #%d%n", currentTicket);
                    
                    // Simulate processing time
                    Thread.sleep(ThreadLocalRandom.current().nextInt(500, 1000));
                }
            } catch (InterruptedException e) {
                System.out.println("[Staff] Going home for the day.");
            }
        });

        // Simulating 5 customers arriving at intervals
        for (int i = 0; i < 5; i++) {
            final int customerId = 10001 + i;
            customerArrivals.schedule(() -> {
                int myTicket = ticketGenerator.getAndIncrement();
                System.out.printf("Customer %d arrived and pulled #%d%n", customerId, myTicket);
                ticketQueue.offer(myTicket);
            }, ThreadLocalRandom.current().nextInt(1, 4), TimeUnit.SECONDS);
        }

        // Shutdown sequence
        try {
            Thread.sleep(10000);
            customerArrivals.shutdownNow();
            staffPool.shutdownNow();
            System.out.println("--- Bakery Closed ---");
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }
}