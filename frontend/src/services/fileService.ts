import { api } from "./api";

export async function uploadFile(file: File): Promise<any> {
  const form = new FormData();
  form.append("file", file);

  const response = await api.post("/files/upload", form, {
    headers: { "Content-Type": "multipart/form-data" }
  });

  return response.data;
}
