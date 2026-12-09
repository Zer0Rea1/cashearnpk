import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";

// 5MB maximum raw upload size
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Prefer service role key on server-side to allow uploads without client session auth
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseKey!, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

const BUCKET_NAME = process.env.SUPABASE_STORAGE_BUCKET || "promohive";

const ALLOWED_SHARP_FORMATS = new Set(["jpeg", "png", "webp"]);

/**
 * Validates image magic bytes via Sharp and re-encodes into WebP (max 1600px, 80% quality).
 * Rejects non-image or malformed payloads instead of falling back to raw bytes.
 */
async function compressImage(
  buffer: Buffer
): Promise<{ buffer: Buffer; contentType: string; ext: string }> {
  const instance = sharp(buffer, { limitInputPixels: 25_000_000 });
  const metadata = await instance.metadata();
  if (!metadata.format || !ALLOWED_SHARP_FORMATS.has(metadata.format)) {
    throw new Error("Invalid image content. Allowed formats: JPEG, PNG, WEBP.");
  }

  const compressed = await instance
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 80, effort: 4 })
    .toBuffer();

  return {
    buffer: compressed,
    contentType: "image/webp",
    ext: ".webp",
  };
}

/**
 * Validates, compresses, and uploads a file to Supabase Storage (or local fallback).
 * @param file Uploaded File / Blob
 * @param folder "deposits" | "payouts" | "tasks" | "plans"
 * @returns Public URL of uploaded image
 */
export async function saveUpload(
  file: File,
  folder: "deposits" | "payouts" | "tasks" | "plans"
): Promise<string> {
  // 1. Validate file size (<= 5MB)
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("File exceeds maximum allowed size of 5MB");
  }

  // 2. Validate MIME type
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(
      `Unsupported file type: ${file.type}. Allowed types: JPEG, PNG, WEBP.`
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const rawBuffer = Buffer.from(arrayBuffer);

  // 3. Compress image before saving to minimize storage usage
  const { buffer: uploadBuffer, contentType, ext } = await compressImage(
    rawBuffer
  );

  const safeFilename = `${crypto.randomUUID()}${ext}`;
  const filePath = `${folder}/${safeFilename}`;

  // 4. Upload to Supabase Storage if configured
  if (supabase) {
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, uploadBuffer, {
        contentType,
        upsert: true,
      });

    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }

    const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
    return data.publicUrl;
  }

  // shortcut: local disk fallback when Supabase Storage credentials are not set, when to upgrade: provide NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in production.
  const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
  await fs.mkdir(uploadDir, { recursive: true });
  const destinationPath = path.join(uploadDir, safeFilename);
  await fs.writeFile(destinationPath, uploadBuffer);

  return `/uploads/${folder}/${safeFilename}`;
}
