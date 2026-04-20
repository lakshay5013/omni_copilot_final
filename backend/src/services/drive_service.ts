import { google } from "googleapis";
import fs from "fs";
import fsPromises from "fs/promises";
import path from "path";
import { getAuthorizedGoogleClient } from "./google_auth_service";

export interface UploadDriveParams {
  file_name?: string;
  content?: string;
  file_path?: string;
}

export interface UploadDriveResult {
  fileId: string;
  webViewLink: string;
  fallback?: boolean;
  localPath?: string;
  message?: string;
}

function isDriveApiDisabledError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /drive\.googleapis\.com|google drive api has not been used|accessnotconfigured|api has not been used/i.test(message);
}

function safeFileName(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1F]/g, "-").trim() || "upload";
}

async function writeUploadFallback(params: UploadDriveParams): Promise<UploadDriveResult> {
  const driveRoot = path.resolve(process.env.DRIVE_ACCESS_ROOT || "D:\\");
  const queueDir = path.join(driveRoot, "omni-drive-upload-queue");
  await fsPromises.mkdir(queueDir, { recursive: true });

  const baseName = safeFileName((params.file_name || "omni-upload").trim());
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const targetName = `${baseName}-${timestamp}`;

  let savedPath = "";
  if (params.file_path?.trim()) {
    const source = resolveDDrivePath(params.file_path);
    const ext = path.extname(source);
    const destination = path.join(queueDir, `${targetName}${ext || ""}`);
    await fsPromises.copyFile(source, destination);
    savedPath = destination;
  } else {
    const destination = path.join(queueDir, `${targetName}.txt`);
    await fsPromises.writeFile(destination, params.content || "", "utf-8");
    savedPath = destination;
  }

  return {
    fileId: `local-queue-${timestamp}`,
    webViewLink: "",
    fallback: true,
    localPath: savedPath,
    message: "Google Drive API is disabled. Upload payload has been queued locally in D drive."
  };
}

function resolveDDrivePath(inputPath: string): string {
  const driveRoot = path.resolve(process.env.DRIVE_ACCESS_ROOT || "D:\\");
  const cleaned = inputPath
    .trim()
    .replace(/^d\s*drive[\\/\s]*/i, "")
    .replace(/^d:[\\/]?/i, "")
    .replace(/^\/d(?:rive)?[\\/]?/i, "")
    .trim();

  const absolute = path.isAbsolute(cleaned)
    ? path.resolve(cleaned)
    : path.resolve(driveRoot, cleaned);

  const normalizedAbs = absolute.toLowerCase();
  const normalizedRoot = driveRoot.toLowerCase().replace(/[\\/]+$/, "");
  if (normalizedAbs !== driveRoot.toLowerCase() && !normalizedAbs.startsWith(`${normalizedRoot}${path.sep}`)) {
    throw new Error("File path is outside D drive scope");
  }

  return absolute;
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await fsPromises.access(target);
    return true;
  } catch {
    return false;
  }
}

async function resolveUploadFilePath(inputPath: string): Promise<string> {
  const absolutePath = resolveDDrivePath(inputPath);

  if (await pathExists(absolutePath)) {
    const stat = await fsPromises.stat(absolutePath);
    if (stat.isFile()) {
      return absolutePath;
    }
    throw new Error("Provided file_path points to a folder. Please provide a file path.");
  }

  // Heuristic for natural phrases like "coursera 1st year IBM certificate".
  const driveRoot = path.resolve(process.env.DRIVE_ACCESS_ROOT || "D:\\");
  const cleaned = inputPath
    .trim()
    .replace(/^d\s*drive[\\/\s]*/i, "")
    .replace(/^d:[\\/]?/i, "")
    .replace(/^\/d(?:rive)?[\\/]?/i, "")
    .trim();

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  for (let splitIndex = tokens.length - 1; splitIndex >= 1; splitIndex -= 1) {
    const folderCandidate = path.resolve(driveRoot, tokens.slice(0, splitIndex).join(" "));
    if (!(await pathExists(folderCandidate))) {
      continue;
    }

    const folderStat = await fsPromises.stat(folderCandidate);
    if (!folderStat.isDirectory()) {
      continue;
    }

    const targetHint = tokens.slice(splitIndex).join(" ").toLowerCase();
    const entries = await fsPromises.readdir(folderCandidate, { withFileTypes: true });
    const matchingFile = entries.find((entry) => {
      if (!entry.isFile()) {
        return false;
      }
      const base = entry.name.toLowerCase();
      const withoutExt = path.parse(base).name;
      return base.includes(targetHint) || targetHint.includes(withoutExt);
    });

    if (matchingFile) {
      return path.join(folderCandidate, matchingFile.name);
    }
  }

  throw new Error("Could not find the specified file in D drive. Please provide exact file path with extension.");
}

export async function upload_to_drive(params: UploadDriveParams): Promise<UploadDriveResult> {
  const auth = await getAuthorizedGoogleClient();
  const drive = google.drive({ version: "v3", auth });

  let requestName = params.file_name || "omni-upload.txt";
  let requestMime = "text/plain";
  let requestBody: string | fs.ReadStream = params.content || "";

  if (params.file_path?.trim()) {
    const absolutePath = await resolveUploadFilePath(params.file_path);
    const sourceExt = path.extname(absolutePath);
    const requestedName = params.file_name?.trim();
    if (requestedName) {
      requestName = path.extname(requestedName) ? requestedName : `${requestedName}${sourceExt}`;
    } else {
      requestName = path.basename(absolutePath);
    }
    requestBody = fs.createReadStream(absolutePath);
  } else {
    if (!params.content?.trim()) {
      throw new Error("Either file_path or content is required for Drive upload");
    }
    requestName = params.file_name?.trim() || requestName;
    requestBody = params.content;
  }

  try {
    const created = await drive.files.create({
      requestBody: {
        name: requestName,
        mimeType: requestMime
      },
      media: {
        mimeType: requestMime,
        body: requestBody
      },
      fields: "id,webViewLink"
    });

    const fileId = created.data.id;
    if (!fileId) {
      throw new Error("Drive upload succeeded but file id missing");
    }

    await drive.permissions.create({
      fileId,
      requestBody: { role: "reader", type: "anyone" }
    });

    const details = await drive.files.get({ fileId, fields: "id,webViewLink" });
    return {
      fileId,
      webViewLink: details.data.webViewLink || `https://drive.google.com/file/d/${fileId}/view`
    };
  } catch (error) {
    if (isDriveApiDisabledError(error)) {
      return writeUploadFallback(params);
    }
    throw error;
  }
}
