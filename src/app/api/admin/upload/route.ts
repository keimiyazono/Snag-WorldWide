import { getAdminSession } from "@/lib/auth";
import { saveUploadedFile, type UploadBucket } from "@/lib/uploads";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const bucketRaw = String(formData.get("bucket") || "products");
    if (!["products", "qr", "editorial"].includes(bucketRaw)) {
      return Response.json({ error: "Invalid upload bucket." }, { status: 400 });
    }
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "Image file is required." }, { status: 400 });
    }

    const result = await saveUploadedFile(file, bucketRaw as UploadBucket);
    return Response.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return Response.json({ error: message }, { status: 400 });
  }
}
