import app from "./app";
import { env } from "@/config/env";
import db from "@/config/database";

const start = async (): Promise<void> => {
  await db.raw("SELECT 1");

  app.listen(env.PORT, () => {
    console.info(
      `[server] Demo Credit API running on port ${env.PORT} (${env.NODE_ENV})`,
    );
  });
};

start().catch((err) => {
  console.error("[server] Failed to start:", err);
  process.exit(1);
});
