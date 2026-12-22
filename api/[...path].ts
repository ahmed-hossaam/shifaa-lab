// The server is compiled before Vercel packages this function. Importing the
// emitted JavaScript keeps the NodeNext `.js` module graph valid at runtime.
import app from "../server/dist/src/app.js";

// All Express routes share one Vercel Function while preserving the existing
// /api/* route paths, auth middleware, body parsing, and error handling.
export default app;
