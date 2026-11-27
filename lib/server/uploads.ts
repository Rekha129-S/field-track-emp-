import fs from "fs/promises";
import path from "path";

const DIR = path.join(process.cwd(), "data", "uploads");

export async function writeUpload(name: string, bytes: Buffer) {
  const safe = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "");
  if (!safe) throw new Error("That file name is not valid.");
  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(path.join(DIR, safe), bytes);
  return safe;
}

export async function readUpload(name: string) {
  const safe = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "");
  return fs.readFile(path.join(DIR, safe));
}

export function uploadType(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "application/pdf";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  return "image/jpeg";
}
