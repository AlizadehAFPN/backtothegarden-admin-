import { randomUUID } from "crypto";
import { getApps } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";

import { hasValidSession, unauthorized } from "@/lib/server-auth";
// Ensure admin app is initialized
import "@/lib/firebase-admin";

const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!;
const bucket = getStorage(getApps()[0]).bucket(bucketName);

function getDownloadUrl(filePath: string, token: string): string {
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(filePath)}?alt=media&token=${token}`;
}

// `getFiles` is overloaded, so its return type can't be inferred; the objects it
// lists are the same `File` that `bucket.file()` returns.
type BucketFile = ReturnType<typeof bucket.file>;

/** The shape the Storage page works with, for a file returned by a bucket listing. */
function toStorageFile(file: BucketFile) {
  const meta = file.metadata;
  const parts = file.name.split("/");
  const fileName = parts.pop() || file.name;

  // Get download token from metadata
  const token =
    (meta.metadata as Record<string, string>)?.firebaseStorageDownloadTokens || "";

  return {
    name: fileName,
    fullPath: file.name,
    url: token
      ? getDownloadUrl(file.name, token)
      : `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(file.name)}?alt=media`,
    size: Number(meta.size || 0),
    contentType: String(meta.contentType || ""),
    timeCreated: String(meta.timeCreated || ""),
  };
}

type StorageFileInfo = ReturnType<typeof toStorageFile>;

function newestFirst(a: StorageFileInfo, b: StorageFileInfo): number {
  return new Date(b.timeCreated).getTime() - new Date(a.timeCreated).getTime();
}

export async function GET(request: Request) {
  try {
    if (!(await hasValidSession(request))) return unauthorized();
    const { searchParams } = new URL(request.url);
    const prefix = searchParams.get("prefix") || "";

    // `?all=1` lists every file in the bucket, folders flattened. The Storage
    // page loads it once to search by name across all folders.
    if (searchParams.get("all") === "1") {
      const [everyFile] = await bucket.getFiles();
      const files = everyFile
        .filter((file) => !file.name.endsWith("/"))
        .map(toStorageFile)
        .sort(newestFirst);
      return Response.json({ files });
    }

    // Use delimiter to get only immediate children (like a file browser)
    const [allBucketFiles, , apiResponse] = await bucket.getFiles({
      prefix: prefix,
      delimiter: "/",
    });

    // Get subfolders from prefixes
    const prefixes: string[] =
      (apiResponse as { prefixes?: string[] })?.prefixes || [];

    const subfolders = prefixes.map((p: string) => {
      const trimmed = p.endsWith("/") ? p.slice(0, -1) : p;
      const parts = trimmed.split("/");
      return {
        name: parts[parts.length - 1],
        fullPath: p,
      };
    });

    // Get files (not folders)
    const files = allBucketFiles
      .filter((file) => !file.name.endsWith("/"))
      .map(toStorageFile);

    // Sort files by newest first
    files.sort(newestFirst);

    return Response.json({ files, subfolders, currentPrefix: prefix });
  } catch (error) {
    console.error("Storage list error:", error);
    return Response.json(
      { error: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!(await hasValidSession(request))) return unauthorized();
    const form = await request.formData();
    const file = form.get("file");
    const path = String(form.get("path") || "uploads/images").replace(/^\/+|\/+$/g, "");
    const rawName = String(form.get("filename") || "image");

    if (!(file instanceof Blob)) {
      return Response.json({ error: "Missing file" }, { status: 400 });
    }

    const contentType = file.type || "application/octet-stream";
    if (!contentType.startsWith("image/") && !contentType.startsWith("video/")) {
      return Response.json({ error: "Only image and video files are allowed" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const objectPath = `${path}/${Date.now()}_${safeName}`;
    const downloadToken = randomUUID();

    await bucket.file(objectPath).save(buffer, {
      resumable: false,
      metadata: {
        contentType,
        metadata: { firebaseStorageDownloadTokens: downloadToken },
      },
    });

    return Response.json({ url: getDownloadUrl(objectPath, downloadToken), path: objectPath });
  } catch (error) {
    console.error("Storage upload error:", error);
    return Response.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    if (!(await hasValidSession(request))) return unauthorized();
    const { fullPath } = await request.json();
    if (!fullPath) {
      return Response.json({ error: "Missing fullPath" }, { status: 400 });
    }

    await bucket.file(fullPath).delete();

    return Response.json({ success: true });
  } catch (error) {
    console.error("Storage delete error:", error);
    return Response.json(
      { error: String(error) },
      { status: 500 }
    );
  }
}
