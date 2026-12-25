import { useState, type ChangeEvent, type DragEvent } from "react";
import { FileText, Upload } from "lucide-react";

interface AdminResumeUploaderProps {
  onUpload: (file: File) => Promise<void>;
}

export default function AdminResumeUploader({ onUpload }: AdminResumeUploaderProps) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function processFile(file: File) {
    if (file.type !== "application/pdf") {
      setError("Please upload a PDF file (.pdf).");
      return;
    }

    setUploading(true);
    setError("");
    setNotice("");

    try {
      await onUpload(file);
      setNotice("Resume updated! Your new PDF has been uploaded.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void processFile(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void processFile(file);
    event.target.value = "";
  }

  return (
    <section className="admin-form-card">
      <div className="admin-form-heading">
        <div className="admin-form-icon is-coral">
          <FileText size={17} />
        </div>
        <div>
          <h2>Resume PDF</h2>
          <p>Drag and drop a new PDF to replace your live resume.</p>
        </div>
      </div>

      {error && <p className="admin-alert" role="alert">{error}</p>}
      {notice && <p className="admin-success" role="status">{notice}</p>}

      <label
        className={`admin-dropzone${dragging ? " is-dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.5rem",
          padding: "2rem 1rem",
          border: `2px dashed ${dragging ? "#e07a5f" : "rgba(255,255,255,0.2)"}`,
          borderRadius: "0.75rem",
          cursor: uploading ? "wait" : "pointer",
          textAlign: "center",
        }}
      >
        <input
          type="file"
          accept="application/pdf"
          onChange={handleFileChange}
          disabled={uploading}
          hidden
        />
        <Upload size={22} />
        <strong>{uploading ? "Uploading…" : "Drop your resume PDF here, or click to browse"}</strong>
        <small>PDF only · Replaces your current resume</small>
      </label>
    </section>
  );
}