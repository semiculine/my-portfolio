import { useState, type ChangeEvent, type DragEvent } from "react";
import { ImagePlus } from "lucide-react";
import { supabase } from "../lib/supabase";

const allowedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const maxImageSize = 10 * 1024 * 1024;
export type ImageFolder = "projects" | "artworks" | "commission-tiers" | "shop";

function messageFrom(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "An unexpected error occurred. Please try again.";
}

export default function AdminImageUploader({
  folder,
  value,
  onUploaded,
}: {
  folder: ImageFolder;
  value: string;
  onUploaded: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  async function uploadFile(file?: File) {
    if (!file) return;
    setUploadError("");

    if (!allowedImageTypes.includes(file.type)) {
      setUploadError("Choose a JPG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > maxImageSize) {
      setUploadError("Images must be 10 MB or smaller.");
      return;
    }
    if (!supabase) {
      setUploadError("Supabase is not configured for this deployment.");
      return;
    }

    setUploading(true);
    const safeName = file.name.replace(/[^\w.-]+/g, "-");
    const path = `${folder}/${crypto.randomUUID()}-${safeName}`;

    try {
      const { error } = await supabase.storage
        .from("portfolio-media")
        .upload(path, file, { cacheControl: "3600", contentType: file.type, upsert: false });
      if (error) throw error;

      const { data } = supabase.storage.from("portfolio-media").getPublicUrl(path);
      onUploaded(data.publicUrl);
    } catch (error) {
      setUploadError(`Upload failed: ${messageFrom(error)}`);
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    void uploadFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    void uploadFile(event.dataTransfer.files[0]);
  }

  return (
    <div className="admin-field">
      <span>Image upload</span>
      <label
        className={`admin-dropzone ${uploading ? "is-uploading" : ""}`}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >
        <input type="file" accept=".jpg,.jpeg,.png,.webp,.gif" onChange={handleFileChange} disabled={uploading} />
        {value ? <img src={value} alt="Current upload preview" /> : <ImagePlus size={21} />}
        <span>{uploading ? "Uploading…" : value ? "Drop or choose to replace image" : "Drop an image here or browse"}</span>
        <small>JPG, PNG, WebP, or GIF · up to 10 MB</small>
      </label>
      {uploadError && <small className="admin-inline-error" role="alert">{uploadError}</small>}
    </div>
  );
}
