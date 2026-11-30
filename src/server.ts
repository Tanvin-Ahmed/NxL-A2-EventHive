import { app } from "./app";
import { pool } from "./config/db";
import { envConfig } from "./config/env";
import { initDatabase } from "./database/init";

async function shutdown(server: ReturnType<typeof app.listen>): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
  await pool.end();
}

async function start(): Promise<void> {
  await initDatabase();

  const server = app.listen(envConfig.port, () => {
    console.log(`EventHive API listening on port ${envConfig.port}`);
  });

  const stop = (signal: string) => {
    console.log(`${signal} received, shutting down`);
    shutdown(server)
      .then(() => process.exit(0))
      .catch((error: unknown) => {
        console.error("Graceful shutdown failed", error);
        process.exit(1);
      });
  };

  process.on("SIGINT", () => stop("SIGINT"));
  process.on("SIGTERM", () => stop("SIGTERM"));
}

start().catch((error: unknown) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
