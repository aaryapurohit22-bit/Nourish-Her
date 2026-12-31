import "dotenv/config";
import app from "./app";
import { initDb, closeDb } from "@workspace/db";
import { startReminderScheduler, stopReminderScheduler } from "./lib/scheduler";
import { logger } from "./lib/logger";

const rawPort = process.env["PORT"] || "5000";
const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function bootstrap() {
  const { mode } = await initDb();
  logger.info({ mode }, "Database initialized");

  startReminderScheduler();

  const server = app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }
    logger.info({ port, mode }, "Nourish Her API server listening");
  });

  const shutdown = async () => {
    logger.info("Shutting down gracefully...");
    stopReminderScheduler();
    server.close(async () => {
      await closeDb();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

bootstrap().catch((err) => {
  logger.error({ err }, "Failed to start server");
  process.exit(1);
});
