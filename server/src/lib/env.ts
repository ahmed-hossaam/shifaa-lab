import "dotenv/config";
import { z } from "zod";

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().default(4000),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(16),
    CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
    UPLOAD_DIR: z.string().default("./uploads"),
    REPORT_STORAGE: z.enum(["local", "vercel-blob"]).default("local"),
    SEED_ADMIN_EMAIL: z.string().email().default("admin@example.com"),
    SEED_ADMIN_PASSWORD: z.string().min(8).default("ChangeMe123!"),
    SEED_RECEPTIONIST_PASSWORD: z.string().min(8).default("Reception123!"),
  })
  .superRefine((value, ctx) => {
    if (value.NODE_ENV === "production") {
      if (value.JWT_SECRET === "change-this-in-production") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["JWT_SECRET"],
          message: "Set a unique JWT_SECRET before running in production.",
        });
      }
      if (value.SEED_ADMIN_PASSWORD === "ChangeMe123!") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["SEED_ADMIN_PASSWORD"],
          message: "Set a unique admin password before running in production.",
        });
      }
      if (value.SEED_RECEPTIONIST_PASSWORD === "Reception123!") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["SEED_RECEPTIONIST_PASSWORD"],
          message: "Set a unique receptionist password before running in production.",
        });
      }
    }
  });

export const env = schema.parse(process.env);

export const allowedOrigins = env.CLIENT_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
