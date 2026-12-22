import type { NextFunction, Request, Response } from "express";

type Bucket = { count: number; resetAt: number };

/**
 * Small in-memory fixed-window limiter for sensitive public endpoints.
 * It is intentionally dependency-free. For a multi-instance deployment,
 * replace it with a shared store (Redis) so limits apply across processes.
 */
export function rateLimit(options: {
  windowMs: number;
  max: number;
  message?: string;
}) {
  const buckets = new Map<string, Bucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${req.ip}|${req.method}|${req.baseUrl}${req.path}`;
    const current = buckets.get(key);

    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      if (buckets.size > 5000) {
        for (const [bucketKey, bucket] of buckets) {
          if (bucket.resetAt <= now) buckets.delete(bucketKey);
        }
      }
      return next();
    }

    current.count += 1;
    if (current.count > options.max) {
      const retryAfter = Math.ceil((current.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfter));
      return res.status(429).json({
        error: options.message ?? "تمت محاولات كثيرة. حاول مرة أخرى بعد قليل.",
      });
    }

    return next();
  };
}
