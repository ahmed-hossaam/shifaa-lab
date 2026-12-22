import { env } from "./lib/env.js";
import { prisma } from "./lib/prisma.js";
import app from "./app.js";

export { app };
export default app;

// Vercel imports the exported Express app as a serverless function. Only the
// local development process opens a listening socket.
if (process.env.VERCEL !== "1") {
  const server = app.listen(env.PORT, () => {
    console.log(`Server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  async function shutdown() {
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
