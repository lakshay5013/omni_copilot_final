import fs from "fs/promises";
import path from "path";

const ALLOWED_EXTENSIONS = (process.env.ALLOWED_UPLOAD_EXT || ".txt,.md,.json,.csv")
  .split(",")
  .map((value) => value.trim().toLowerCase());

const MAX_SIZE_BYTES = Number(process.env.MAX_UPLOAD_SIZE_MB || 15) * 1024 * 1024;

function resolveSafePath(filename: string): string {
  const baseDir = process.cwd();
  const fullPath = path.resolve(baseDir, filename);

  if (!fullPath.startsWith(baseDir)) {
    throw new Error("Invalid file path");
  }

  return fullPath;
}

export async function readFileContent(filename: string): Promise<{
  filename: string;
  content: string;
  size: number;
  format: string;
  lastModified: Date;
}> {
  const fullPath = resolveSafePath(filename);
  const stats = await fs.stat(fullPath);

  if (stats.size > MAX_SIZE_BYTES) {
    throw new Error(`File too large. Max ${MAX_SIZE_BYTES} bytes`);
  }

  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error(`Unsupported file format: ${ext}`);
  }

  const content = await fs.readFile(fullPath, "utf-8");

  return {
    filename,
    content,
    size: stats.size,
    format: ext,
    lastModified: stats.mtime
  };
}

export async function writeFileContent(filename: string, newContent: string): Promise<void> {
  const fullPath = resolveSafePath(filename);
  await fs.writeFile(fullPath, newContent, "utf-8");
}

export async function searchFiles(query: string, searchPath = "."): Promise<string[]> {
  const root = resolveSafePath(searchPath);
  const entries = await fs.readdir(root, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().includes(query.toLowerCase()))
    .map((entry) => path.join(searchPath, entry.name));
}

export async function listDirectory(directoryPath = "."): Promise<{ files: string[]; directories: string[] }> {
  const resolved = resolveSafePath(directoryPath);
  const entries = await fs.readdir(resolved, { withFileTypes: true });

  return {
    files: entries.filter((entry) => entry.isFile()).map((entry) => entry.name),
    directories: entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  };
}
