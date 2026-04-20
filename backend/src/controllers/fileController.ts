import { Request, Response } from "express";
import multer from "multer";
import fs from "fs/promises";
import path from "path";

const storage = multer.memoryStorage();
export const upload = multer({ storage });

export async function uploadFile(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ success: false, error: "No file uploaded" });
    return;
  }

  try {
    const filePath = path.resolve(process.cwd(), req.file.originalname);
    await fs.writeFile(filePath, req.file.buffer);

    res.json({
      success: true,
      file: {
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to save uploaded file"
    });
  }
}
