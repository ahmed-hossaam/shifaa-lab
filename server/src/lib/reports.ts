import { get, put } from "@vercel/blob";
import type { Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { env } from "./env.js";

const uploadDir = path.resolve(env.UPLOAD_DIR);

function cleanFilename(value: string) {
  return value.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120) || "report.pdf";
}

export async function storeReport(file: Express.Multer.File) {
  const filename = `${Date.now()}-${cleanFilename(file.originalname)}`;

  if (env.REPORT_STORAGE === "vercel-blob") {
    const blob = await put(`reports/${filename}`, file.buffer, {
      access: "private",
      addRandomSuffix: true,
      contentType: "application/pdf",
    });
    return { reference: blob.url, filename };
  }

  fs.mkdirSync(uploadDir, { recursive: true });
  fs.writeFileSync(path.join(uploadDir, filename), file.buffer, { flag: "wx" });
  return { reference: `/uploads/${filename}`, filename };
}

export async function sendReport(reference: string | null, res: Response) {
  if (!reference) return false;

  if (reference.startsWith("https://")) {
    let url: URL;
    try {
      url = new URL(reference);
    } catch {
      return false;
    }
    if (!url.hostname.endsWith(".private.blob.vercel-storage.com")) return false;

    const blob = await get(reference, { access: "private" });
    if (!blob) return false;
    res.type("application/pdf");
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Disposition", 'inline; filename="laboratory-report.pdf"');
    Readable.fromWeb(blob.stream as unknown as Parameters<typeof Readable.fromWeb>[0]).pipe(res);
    return true;
  }

  const relative = path.basename(reference);
  const filePath = path.resolve(uploadDir, relative);
  const rel = path.relative(uploadDir, filePath);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel) || !fs.existsSync(filePath)) return false;

  res.type("application/pdf");
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Disposition", `inline; filename="${cleanFilename(relative)}"`);
  res.sendFile(filePath);
  return true;
}
