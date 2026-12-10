import fs from "node:fs";
import type { NextRequest } from "next/server";
import { resolveUploadPath } from "@/lib/uploads";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  const resolved = resolveUploadPath(segments);
  if (!resolved) {
    return new Response("Not Found", { status: 404 });
  }

  const stat = fs.statSync(resolved.fullPath);
  const total = stat.size;
  const rangeHeader = request.headers.get("range");

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
    const start = Number(startStr);
    const end = endStr ? Math.min(Number(endStr), total - 1) : total - 1;

    if (
      Number.isFinite(start) &&
      Number.isFinite(end) &&
      start >= 0 &&
      end >= start &&
      start < total
    ) {
      const chunkSize = end - start + 1;
      const fd = fs.openSync(resolved.fullPath, "r");
      const buffer = Buffer.alloc(chunkSize);
      fs.readSync(fd, buffer, 0, chunkSize, start);
      fs.closeSync(fd);

      return new Response(buffer, {
        status: 206,
        headers: {
          "Content-Type": resolved.contentType,
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunkSize),
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }
  }

  const bytes = fs.readFileSync(resolved.fullPath);
  return new Response(bytes, {
    status: 200,
    headers: {
      "Content-Type": resolved.contentType,
      "Accept-Ranges": "bytes",
      "Content-Length": String(total),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
