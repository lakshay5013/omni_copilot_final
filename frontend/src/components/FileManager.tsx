import { ChangeEvent, useState } from "react";
import { useFileSystem } from "../hooks/useFileSystem";

export function FileManager() {
  const { upload, lastUpload, loading } = useFileSystem();
  const [error, setError] = useState<string | null>(null);

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      setError(null);
      try {
        await upload(file);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      }
    }
  }

  return (
    <section className="rounded-2xl border border-white/15 bg-slate-900/65 p-4">
      <h2 className="text-lg font-semibold text-white">File Manager</h2>
      <label className="mt-3 block text-sm text-slate-300">
        Upload file
        <input
          type="file"
          onChange={onFileChange}
          className="mt-2 block w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-xs text-slate-200 file:mr-3 file:rounded-md file:border-0 file:bg-cyan-300 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-900"
        />
      </label>
      {loading && <p className="mt-2 text-sm text-slate-300">Uploading...</p>}
      {error && <p className="mt-2 text-sm text-red-400">⚠️ {error}</p>}
      {lastUpload && (
        <div className="mt-3 rounded-xl border border-white/15 bg-black/40 p-3">
          <p className="text-xs text-cyan-100">
            ✅ Uploaded: <strong>{lastUpload.file?.originalName}</strong>
          </p>
          <p className="text-xs text-slate-400">
            Type: {lastUpload.file?.mimeType} | Size: {lastUpload.file?.size} bytes
          </p>
        </div>
      )}
    </section>
  );
}
