import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getDataDir } from "./storage-dir";

export type UploadBucket = "products" | "qr" | "receipts" | "editorial" | "reviews";

function getUploadRoot(): string {
  return path.join(getDataDir(), "uploads");
}

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
};

const ALLOWED_RECEIPT_MIME: Record<string, string> = {
  ...ALLOWED_IMAGE_MIME,
  "application/pdf": ".pdf",
};

const ALLOWED_VIDEO_MIME: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25MB

export async function saveUploadedFile(
  file: File,
  bucket: UploadBucket,
  kind: "image" | "receipt" | "video" = bucket === "receipts" ? "receipt" : "image"
): Promise<{ url: string; filename: string; mimeType: string }> {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new Error("No valid file provided.");
  }
  if (file.size === 0) {
    throw new Error("Uploaded file is empty.");
  }

  const maxBytes = kind === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > maxBytes) {
    throw new Error(
      kind === "video"
        ? "Video exceeds the 25MB maximum size limit."
        : "File exceeds the 5MB maximum size limit."
    );
  }

  const allowedMap =
    kind === "video"
      ? ALLOWED_VIDEO_MIME
      : kind === "receipt"
        ? ALLOWED_RECEIPT_MIME
        : ALLOWED_IMAGE_MIME;

  const ext = allowedMap[file.type.toLowerCase()];
  if (!ext) {
    throw new Error(
      kind === "video"
        ? "Unsupported video format. Please upload MP4, WEBM, or MOV."
        : kind === "receipt"
          ? "Unsupported receipt format. Please upload PNG, JPG, WEBP, or PDF."
          : "Unsupported image format. Please upload PNG, JPG, or WEBP."
    );
  }

  const dir = path.join(getUploadRoot(), bucket);
  fs.mkdirSync(dir, { recursive: true });

  const safeName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
  const fullPath = path.join(dir, safeName);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(fullPath, buffer);

  return {
    url: `/api/uploads/${bucket}/${safeName}`,
    filename: safeName,
    mimeType: file.type,
  };
}

export function resolveUploadPath(segments: string[]): {
  fullPath: string;
  contentType: string;
} | null {
  if (segments.length !== 2) return null;
  const [bucket, filename] = segments;
  if (
    !["products", "qr", "receipts", "editorial", "reviews"].includes(bucket)
  ) {
    return null;
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return null;
  }
  const uploadRoot = getUploadRoot();
  const resolved = path.resolve(uploadRoot, bucket, filename);
  const rootResolved = path.resolve(uploadRoot);
  if (!resolved.startsWith(rootResolved + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved)) return null;

  const ext = path.extname(filename).toLowerCase();
  const contentType =
    ext === ".png"
      ? "image/png"
      : ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".webp"
          ? "image/webp"
          : ext === ".pdf"
            ? "application/pdf"
            : ext === ".mp4"
              ? "video/mp4"
              : ext === ".webm"
                ? "video/webm"
                : ext === ".mov"
                  ? "video/quicktime"
                  : "application/octet-stream";

  return { fullPath: resolved, contentType };
}
