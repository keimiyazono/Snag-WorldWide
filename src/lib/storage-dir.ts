import os from "node:os";
import path from "node:path";

export function getDataDir(): string {
  if (process.env.SNAG_DATA_DIR) {
    return process.env.SNAG_DATA_DIR;
  }
  // Vercel serverless functions mount the project root read-only; /tmp is writable for preview/demo runs.
  if (process.env.VERCEL === "1") {
    return path.join(os.tmpdir(), "snag-data");
  }
  return path.join(process.cwd(), "data");
}
