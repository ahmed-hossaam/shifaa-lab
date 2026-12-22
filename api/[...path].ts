import app from "../server/src/app.js";

// All Express routes share one Vercel Function while preserving the existing
// /api/* route paths, auth middleware, body parsing, and error handling.
export default app;
