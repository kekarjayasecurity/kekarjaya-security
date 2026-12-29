import path from "path";
import os from "os";
import { mkdir, unlink, readdir, stat, copyFile } from "fs/promises";

function bareFilename(filename: string): string {
  return filename.replace(/^\/?(api\/)?uploads\//, "");
}

function isMissingError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as NodeJS.ErrnoException).code === "ENOENT"
  );
}

export function getUploadDir(): string {
  const dir = process.env.UPLOAD_DIR;
  if (dir) return dir;
  return path.join(process.cwd(), "public", "uploads");
}

export function getUploadPath(filename: string): string {
  return path.join(getUploadDir(), bareFilename(filename));
}

export function getUploadUrl(filename: string): string {
  return `/api/uploads/${bareFilename(filename)}`;
}

// Re-export for backward compatibility in server-side code
export { getImageUrl } from "./image-url";

export async function ensureUploadDir(): Promise<void> {
  await mkdir(getUploadDir(), { recursive: true });
}

// --- Persistent upload backup ---------------------------------------------
// Uploads stored inside the app folder (public/uploads) are wiped whenever
// the hosting platform redeploys the app from Git. Every uploaded file is
// therefore mirrored to a directory OUTSIDE the app folder: each upload is
// copied there immediately, and the mirror is copied back into the upload
// directory every time the app starts (see instrumentation.ts) — which is
// right after every deploy.

export function getUploadBackupDir(): string {
  const dir = process.env.UPLOAD_BACKUP_DIR;
  if (dir) return dir;
  return path.join(os.homedir(), "uploads-backup");
}

export async function backupUploadedFile(filename: string): Promise<void> {
  const bare = bareFilename(filename);
  await mkdir(getUploadBackupDir(), { recursive: true });
  await copyFile(path.join(getUploadDir(), bare), path.join(getUploadBackupDir(), bare));
}

async function removeQuietly(filepath: string): Promise<void> {
  try {
    await unlink(filepath);
  } catch (err: unknown) {
    if (!isMissingError(err)) throw err;
  }
}

export async function deleteUploadedFile(filename: string): Promise<void> {
  const bare = bareFilename(filename);
  await removeQuietly(path.join(getUploadDir(), bare));
  // Also remove the backup copy so deleted files do not reappear after a deploy.
  await removeQuietly(path.join(getUploadBackupDir(), bare));
}

/**
 * Locate an uploaded file: the upload dir first, then the persistent backup.
 * The backup fallback keeps files servable even when the startup sync could
 * not restore them into the (freshly deployed) upload dir.
 */
export async function findUploadFile(filename: string): Promise<string | null> {
  const bare = bareFilename(filename);
  const candidates = [
    path.join(getUploadDir(), bare),
    path.join(getUploadBackupDir(), bare),
  ];
  for (const filepath of candidates) {
    try {
      const info = await stat(filepath);
      if (info.isFile()) return filepath;
    } catch (err: unknown) {
      if (!isMissingError(err)) throw err;
    }
  }
  return null;
}

async function listFileSizes(dir: string): Promise<Map<string, number>> {
  const sizes = new Map<string, number>();
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch (err: unknown) {
    if (isMissingError(err)) return sizes;
    throw err;
  }
  for (const entry of entries) {
    const info = await stat(path.join(dir, entry));
    if (info.isFile()) sizes.set(entry, info.size);
  }
  return sizes;
}

/**
 * Bidirectional sync between the upload directory and its persistent backup.
 * Restores files wiped by a deploy and backs up files not yet mirrored.
 */
export async function syncUploadedFiles(): Promise<{ restored: number; backedUp: number }> {
  const uploadDir = getUploadDir();
  const backupDir = getUploadBackupDir();
  const uploaded = await listFileSizes(uploadDir);
  const backup = await listFileSizes(backupDir);

  await mkdir(uploadDir, { recursive: true });
  await mkdir(backupDir, { recursive: true });

  let restored = 0;
  for (const [name, size] of backup) {
    if (uploaded.get(name) !== size) {
      await copyFile(path.join(backupDir, name), path.join(uploadDir, name));
      restored++;
    }
  }

  let backedUp = 0;
  for (const [name, size] of uploaded) {
    if (backup.get(name) !== size) {
      await copyFile(path.join(uploadDir, name), path.join(backupDir, name));
      backedUp++;
    }
  }

  return { restored, backedUp };
}
