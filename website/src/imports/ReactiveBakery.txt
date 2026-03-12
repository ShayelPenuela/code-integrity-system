//10% Plagiarism compared to original
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class ReactiveBakery {

    public static void main(String[] args) {
        System.out.println("--- Storefront Initialized ---");

        // 1. Generate a "Stream" of arrivals instead of manual Thread objects.
        // This replaces the Customer class entirely.
        List<CompletableFuture<Integer>> ticketPipeline = IntStream.rangeClosed(1, 5)
                .mapToObj(ticketId -> CompletableFuture.supplyAsync(() -> {
                    simulateDelay(2000); // Random arrival
                    System.out.printf("[Arrival] Customer pulled ticket #%d%n", ticketId);
                    return ticketId;
                }))
                .collect(Collectors.toList());

        // 2. Chaining logic (The "Clerk" logic is now a functional transformation)
        // Instead of a loop checking a queue, each ticket "triggers" the service.
        CompletableFuture<?> bakeryProcess = CompletableFuture.allOf(
            ticketPipeline.stream()
                .map(ticketFuture -> ticketFuture.thenAcceptAsync(ticket -> {
                    System.out.printf("[Service] Handling ticket #%d...%n", ticket);
                    simulateDelay(1500); // Service time
                    System.out.printf("[Done] Ticket #%d completed.%n", ticket);
                }))
                .toArray(CompletableFuture[]::new)
        );

        // 3. Keep main alive until the pipeline flushes
        bakeryProcess.join();
        System.out.println("--- All tickets processed. Closing shop. ---");
    }

    private static void simulateDelay(int max) {
        try {
            Thread.sleep(ThreadLocalRandom.current().nextInt(200, max));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}