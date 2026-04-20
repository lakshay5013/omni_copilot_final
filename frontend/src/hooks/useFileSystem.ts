import { useState } from "react";
import { uploadFile } from "../services/fileService";

export function useFileSystem() {
  const [lastUpload, setLastUpload] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function upload(file: File): Promise<void> {
    setLoading(true);
    try {
      const result = await uploadFile(file);
      setLastUpload(result);
    } finally {
      setLoading(false);
    }
  }

  return { upload, lastUpload, loading };
}
