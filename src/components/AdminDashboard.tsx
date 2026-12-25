import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { ArrowLeft, Check, ChevronDown, Github, ImagePlus, LogOut, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import AdminImageUploader from "./AdminImageUploader";
import AdminCommissionsManager from "./AdminCommissionsManager";
import AdminShopManager from "./AdminShopManager";
import AdminResumeUploader from "./AdminResumeUploader";
import {
  artworkFilters,
  artworkImageStyle,
  getArtworkTone,
  type ArtworkCategory,
  type ArtworkTone,
} from "../data/artworks";
import type { ArtworkRecord, ProjectRecord } from "../lib/content-types";
import { withBase } from "../lib/paths";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { useAstroPageLoad } from "../lib/use-astro-page-load";

const adminEmail = "cnesperanza707@gmail.com";
const projectCategories = ["Full-Stack", "Frontendhan / UI-UX"] as const;

interface ProjectDraft {
  title: string;
  category: string;
  period: string;
  description: string;
  highlights: string;
  tech_stack: string[];
  live_url: string;
  repo_url: string;
  thumbnail_url: string;
  featured: boolean;
}

interface ArtworkDraft {
  title: string;
  category: ArtworkCategory;
  tools: string[];
  description: string;
  image_url: string;
  crop_x: number;
  crop_y: number;
  crop_zoom: number;
}

type ArtworkFraming = Pick<ArtworkDraft, "crop_x" | "crop_y" | "crop_zoom">;

const emptyProject = (): ProjectDraft => ({
  title: "",
  category: "Frontend / UI-UX",
  period: "",
  description: "",
  highlights: "",
  tech_stack: [],
  live_url: "",
  repo_url: "",
  thumbnail_url: "",
  featured: false,
});

const emptyArtwork = (): ArtworkDraft => ({
  title: "",
  category: "Original Characters",
  tools: [],
  description: "",
  image_url: "",
  crop_x: 50,
  crop_y: 50,
  crop_zoom: 1,
});

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function messageFrom(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "An unexpected error occurred. Please try again.";
}

function TagField({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
}) {
  const [input, setInput] = useState("");

  function addTag(value: string) {
    const tag = value.trim().replace(/,$/, "").trim();
    if (!tag || values.some((existing) => existing.toLowerCase() === tag.toLowerCase())) return;
    onChange([...values, tag]);
    setInput("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(input);
    } else if (event.key === "Backspace" && !input && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  }

  return (
    <label className="admin-field">
      <span>{label}</span>
      <div className="admin-tag-control">
        {values.map((value) => (
          <span className="admin-tag" key={value}>
            {value}
            <button type="button" onClick={() => onChange(values.filter((tag) => tag !== value))} aria-label={`Remove ${value}`}>
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => addTag(input)}
          placeholder={values.length ? "Add another…" : placeholder}
        />
      </div>
      <small>Press Enter or comma after each item.</small>
    </label>
  );
}

function ArtworkCropEditor({
  imageUrl,
  tone,
  framing,
  onChange,
}: {
  imageUrl: string;
  tone: ArtworkTone;
  framing: ArtworkFraming;
  onChange: (framing: ArtworkFraming) => void;
}) {
  const dragOrigin = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
    width: number;
    height: number;
    cropX: number;
    cropY: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    dragOrigin.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      width: bounds.width,
      height: bounds.height,
      cropX: framing.crop_x,
      cropY: framing.crop_y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    event.preventDefault();
  }

  function moveDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const origin = dragOrigin.current;
    if (!origin || origin.pointerId !== event.pointerId) return;
    onChange({
      ...framing,
      crop_x: clamp(origin.cropX - ((event.clientX - origin.clientX) / origin.width) * 100, 0, 100),
      crop_y: clamp(origin.cropY - ((event.clientY - origin.clientY) / origin.height) * 100, 0, 100),
    });
  }

  function stopDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragOrigin.current?.pointerId !== event.pointerId) return;
    dragOrigin.current = null;
    setDragging(false);
  }

  return (
    <div className="admin-art-framing">
      <div className="admin-art-framing-heading">
        <div>
          <strong>Thumbnail framing</strong>
          <small>Drag the preview or adjust the controls.</small>
        </div>
        <button
          className="admin-secondary-button admin-crop-reset"
          type="button"
          onClick={() => onChange({ crop_x: 50, crop_y: 50, crop_zoom: 1 })}
        >
          Reset framing
        </button>
      </div>
      <div
        className={`art-card art-${tone} admin-art-preview-frame${dragging ? " is-dragging" : ""}`}
        role="img"
        aria-label="Drag to adjust the artwork thumbnail framing"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
      >
        <img
          src={imageUrl}
          alt=""
          draggable={false}
          style={artworkImageStyle(framing)}
        />
      </div>
      <div className="admin-crop-controls">
        <label className="admin-field admin-crop-field">
          <span>Horizontal <small>{Math.round(framing.crop_x)}%</small></span>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={framing.crop_x}
            onChange={(event) => onChange({ ...framing, crop_x: Number(event.currentTarget.value) })}
          />
        </label>
        <label className="admin-field admin-crop-field">
          <span>Vertical <small>{Math.round(framing.crop_y)}%</small></span>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={framing.crop_y}
            onChange={(event) => onChange({ ...framing, crop_y: Number(event.currentTarget.value) })}
          />
        </label>
        <label className="admin-field admin-crop-field">
          <span>Zoom <small>{framing.crop_zoom.toFixed(2)}x</small></span>
          <input
            type="range"
            min="1"
            max="2.5"
            step="0.05"
            value={framing.crop_zoom}
            onChange={(event) => onChange({ ...framing, crop_zoom: Number(event.currentTarget.value) })}
          />
        </label>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [email, setEmail] = useState(adminEmail);
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState<"projects" | "artworks" | "commissions" | "shop" | "resume">("projects");
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [artworks, setArtworks] = useState<ArtworkRecord[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [saving, setSaving] = useState(false);
  const [entryError, setEntryError] = useState("");
  const [notice, setNotice] = useState("");
  const [projectDraft, setProjectDraft] = useState<ProjectDraft>(emptyProject);
  const [artworkDraft, setArtworkDraft] = useState<ArtworkDraft>(emptyArtwork);
  const [editingProject, setEditingProject] = useState<string | null>(null);
  const [editingArtwork, setEditingArtwork] = useState<string | null>(null);


  /*const handleGitHubLogin = async () => {
    if (!supabase) return;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: `${window.location.origin}${withBase("admin/")}`,
      },
    });

    if (error) {
      console.error("GitHub login error:", error.message);
    }
  };*/

  const handleResumeUpload = async (file: File) => {
    if (!supabase) {
      throw new Error("Supabase is not configured.");
    }

    if (file.type !== "application/pdf") {
      throw new Error("Please upload a PDF file.");
    }

    const filePath = `resume-${Date.now()}.pdf`;

    const { error: uploadError } = await supabase.storage
      .from("resume")
      .upload(filePath, file, { contentType: "application/pdf", upsert: true });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from("resume").getPublicUrl(filePath);

    const { error: dbError } = await supabase
      .from("site_settings")
      .upsert({ key: "resume_url", value: data.publicUrl });

    if (dbError) throw dbError;
  };

  useAstroPageLoad(() => {
    let active = true;
    const client = supabase;
    if (!client || !isSupabaseConfigured) {
      setSession(null);
      setAuthMessage("Supabase authentication is not configured.");
      setCheckingAuth(false);
      return () => {
        active = false;
      };
    }

    setCheckingAuth(true);
    let signOutTimeout: number | undefined;
    function applySession(nextSession: Session | null) {
      if (!active) return;
      const userEmail = nextSession?.user.email?.trim().toLowerCase();
      if (nextSession && userEmail !== adminEmail) {
        setSession(null);
        setAuthMessage(`This dashboard is only available to ${adminEmail}.`);
        signOutTimeout = window.setTimeout(() => {
          if (!client) {
            throw new Error("Supabase is not configured.");
          }
          void client.auth.signOut({ scope: "local" })
            .then(({ error }) => {
              if (error && active) setAuthMessage(`Could not clear the unauthorized session: ${error.message}`);
            })
            .catch((error: unknown) => {
              if (active) setAuthMessage(`Could not clear the unauthorized session: ${messageFrom(error)}`);
            });
        }, 0);
      } else {
        setSession(nextSession);
        if (nextSession) setAuthMessage("");
      }
      setCheckingAuth(false);
    }

    const { data: { subscription } } = client.auth.onAuthStateChange((_event, nextSession) => {
      applySession(nextSession);
    });

    void (async () => {
      try {
        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        applySession(data.session);
      } catch (error) {
        if (active) {
          setSession(null);
          setAuthMessage(`Could not check your session: ${messageFrom(error)}`);
        }
      } finally {
        if (active) setCheckingAuth(false);
      }
    })();

    return () => {
      active = false;
      subscription.unsubscribe();
      if (signOutTimeout !== undefined) window.clearTimeout(signOutTimeout);
    };
  });

  async function loadEntries() {
    if (!supabase) return;
    setLoadingEntries(true);
    setEntryError("");

    try {
      const [projectResult, artworkResult] = await Promise.all([
        supabase.from("projects").select("*").order("featured", { ascending: false }).order("created_at", { ascending: false }).returns<ProjectRecord[]>(),
        supabase.from("artworks").select("*").order("created_at", { ascending: false }).returns<ArtworkRecord[]>(),
      ]);

      if (projectResult.error) throw projectResult.error;
      if (artworkResult.error) throw artworkResult.error;
      setProjects(projectResult.data);
      setArtworks(artworkResult.data);
    } catch (error) {
      setEntryError(`Could not load dashboard content: ${messageFrom(error)}`);
    } finally {
      setLoadingEntries(false);
    }
  }

  useEffect(() => {
    if (session) void loadEntries();
  }, [session]);

  const artworkPreviewIndex = editingArtwork
    ? Math.max(0, artworks.findIndex((artwork) => artwork.id === editingArtwork))
    : 0;
  const artworkPreviewTone = getArtworkTone(artworkPreviewIndex);

  function updateArtworkFraming(framing: ArtworkFraming) {
    setArtworkDraft((draft) => ({ ...draft, ...framing }));
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true);
    setAuthMessage("");
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthMessage(error.message);
    } catch (error) {
      setAuthMessage(`Sign in failed: ${messageFrom(error)}`);
    } finally {
      setAuthBusy(false);
    }
  }

  async function signInWithGithub() {
    if (!supabase) return;
    setAuthBusy(true);
    setAuthMessage("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: { redirectTo: `${window.location.origin}${withBase("admin/")}` },
      });
      if (error) setAuthMessage(error.message);
    } catch (error) {
      setAuthMessage(`GitHub sign in failed: ${messageFrom(error)}`);
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    setAuthBusy(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) setAuthMessage(`Sign out failed: ${error.message}`);
    } catch (error) {
      setAuthMessage(`Sign out failed: ${messageFrom(error)}`);
    } finally {
      setAuthBusy(false);
    }
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setEntryError("");
    setNotice("");

    const payload = {
      title: projectDraft.title.trim(),
      category: projectDraft.category,
      period: projectDraft.period.trim(),
      description: projectDraft.description.trim(),
      highlights: projectDraft.highlights.split("\n").map((item) => item.trim()).filter(Boolean),
      tech_stack: projectDraft.tech_stack,
      live_url: projectDraft.live_url.trim() || null,
      repo_url: projectDraft.repo_url.trim() || null,
      thumbnail_url: projectDraft.thumbnail_url.trim() || null,
      featured: projectDraft.featured,
    };

    try {
      const result = editingProject
        ? await supabase.from("projects").update(payload).eq("id", editingProject)
        : await supabase.from("projects").insert(payload);
      if (result.error) throw result.error;
      await loadEntries();
      setProjectDraft(emptyProject());
      setEditingProject(null);
      setNotice(editingProject ? "Project updated." : "Project added.");
    } catch (error) {
      setEntryError(`Could not save project: ${messageFrom(error)}`);
    } finally {
      setSaving(false);
    }
  }

  async function saveArtwork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setEntryError("");
    setNotice("");

    const payload = {
      title: artworkDraft.title.trim(),
      category: artworkDraft.category,
      tools: artworkDraft.tools,
      description: artworkDraft.description.trim(),
      image_url: artworkDraft.image_url.trim(),
      crop_x: clamp(artworkDraft.crop_x, 0, 100),
      crop_y: clamp(artworkDraft.crop_y, 0, 100),
      crop_zoom: clamp(artworkDraft.crop_zoom, 1, 2.5),
    };

    try {
      const result = editingArtwork
        ? await supabase.from("artworks").update(payload).eq("id", editingArtwork)
        : await supabase.from("artworks").insert(payload);
      if (result.error) throw result.error;
      await loadEntries();
      setArtworkDraft(emptyArtwork());
      setEditingArtwork(null);
      setNotice(editingArtwork ? "Artwork updated." : "Artwork added.");
    } catch (error) {
      setEntryError(`Could not save artwork: ${messageFrom(error)}`);
    } finally {
      setSaving(false);
    }
  }

  function editProject(project: ProjectRecord) {
    setTab("projects");
    setEditingProject(project.id);
    setProjectDraft({
      title: project.title,
      category: project.category,
      period: project.period,
      description: project.description,
      highlights: project.highlights.join("\n"),
      tech_stack: project.tech_stack,
      live_url: project.live_url ?? "",
      repo_url: project.repo_url ?? "",
      thumbnail_url: project.thumbnail_url ?? "",
      featured: project.featured,
    });
    setNotice("");
  }

  function editArtwork(artwork: ArtworkRecord) {
    const category = artworkFilters.find(
      (item): item is ArtworkCategory => item !== "All" && item === artwork.category,
    ) ?? "Original Characters";
    setTab("artworks");
    setEditingArtwork(artwork.id);
    setArtworkDraft({
      title: artwork.title,
      category,
      tools: artwork.tools,
      description: artwork.description,
      image_url: artwork.image_url,
      crop_x: artwork.crop_x ?? 50,
      crop_y: artwork.crop_y ?? 50,
      crop_zoom: artwork.crop_zoom ?? 1,
    });
    setNotice("");
  }

  async function deleteProject(project: ProjectRecord) {
    if (!supabase || !window.confirm(`Delete “${project.title}”? This cannot be undone.`)) return;
    setEntryError("");
    setNotice("");
    try {
      const { error } = await supabase.from("projects").delete().eq("id", project.id);
      if (error) throw error;
      if (editingProject === project.id) {
        setProjectDraft(emptyProject());
        setEditingProject(null);
      }
      await loadEntries();
      setNotice("Project deleted.");
    } catch (error) {
      setEntryError(`Could not delete project: ${messageFrom(error)}`);
    }
  }

  async function deleteArtwork(artwork: ArtworkRecord) {
    if (!supabase || !window.confirm(`Delete “${artwork.title}”? This cannot be undone.`)) return;
    setEntryError("");
    setNotice("");
    try {
      const { error } = await supabase.from("artworks").delete().eq("id", artwork.id);
      if (error) throw error;
      if (editingArtwork === artwork.id) {
        setArtworkDraft(emptyArtwork());
        setEditingArtwork(null);
      }
      await loadEntries();
      setNotice("Artwork deleted.");
    } catch (error) {
      setEntryError(`Could not delete artwork: ${messageFrom(error)}`);
    }
  }

  if (checkingAuth) {
    return <div className="admin-loading"><span className="admin-spinner" /> Checking your session…</div>;
  }

  if (!session) {
    return (
      <section className="admin-login-wrap">
        <a className="admin-back-link" href={withBase("")}><ArrowLeft size={15} /> Back to portfolio</a>
        <div className="admin-login-card">
          <div className="admin-brand-mark">ce</div>
          <p className="admin-eyebrow">PRIVATE WORKSPACE</p>
          <h1>Welcome back.</h1>
          <p className="admin-login-copy">Sign in with the account authorized to manage this portfolio.</p>
          {!isSupabaseConfigured && (
            <div className="admin-config-warning" role="status">
              <strong>Supabase is not connected yet.</strong>
              <span>Copy <code>.env.example</code> to <code>.env</code>, add your Supabase URL and anon key, then restart Astro. Set the same values as GitHub repository secrets for deployment.</span>
            </div>
          )}
          {authMessage && <p className="admin-alert" role="alert">{authMessage}</p>}
          <form className="admin-login-form" onSubmit={signIn}>
            <label className="admin-field">
              <span>Email</span>
              <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={!isSupabaseConfigured || authBusy} />
            </label>
            <label className="admin-field">
              <span>Password</span>
              <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={!isSupabaseConfigured || authBusy} />
            </label>
            <button className="admin-primary-button" type="submit" disabled={!isSupabaseConfigured || authBusy}>
              {authBusy ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <div className="admin-divider"><span>or</span></div>
          <button className="admin-github-button" onClick={signInWithGithub} disabled={!isSupabaseConfigured || authBusy}>
            <Github size={17} /> Continue with GitHub
          </button>
          <p className="admin-login-footnote">Access is limited to {adminEmail}.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="admin-dashboard">
      <header className="admin-topbar">
        <a className="admin-brand" href={withBase("")}><span className="admin-brand-mark">ce</span><span>Portfolio <b>/</b> Admin</span></a>
        <div className="admin-account">
          <span className="admin-account-email">{session.user.email}</span>
          <button className="admin-icon-button" onClick={() => void loadEntries()} disabled={loadingEntries} aria-label="Refresh entries" title="Refresh entries"><RefreshCw size={16} /></button>
          <button className="admin-signout" onClick={() => void signOut()} disabled={authBusy}><LogOut size={15} /> Sign out</button>
        </div>
      </header>

      <div className="admin-content">
        <div className="admin-heading-row">
          <div>
            <p className="admin-eyebrow">CONTENT STUDIO</p>
            <h1>Your portfolio, <span>your way.</span></h1>
            <p className="admin-subheading">Manage projects, artwork, commission inquiries, and shop products.</p>
          </div>
          <span className="admin-secure-pill"><span /> Signed in securely</span>
        </div>

        {(entryError || authMessage) && <p className="admin-alert" role="alert">{entryError || authMessage}</p>}
        {notice && <p className="admin-success" role="status"><Check size={15} /> {notice}</p>}
        {loadingEntries && <p className="admin-loading-inline"><span className="admin-spinner" /> Loading entries…</p>}

        <div className="admin-tabs" role="tablist" aria-label="Manage content">
          <button className={tab === "projects" ? "is-active" : ""} role="tab" aria-selected={tab === "projects"} onClick={() => setTab("projects")}>
            Manage Projects <span>{projects.length}</span>
          </button>
          <button className={tab === "artworks" ? "is-active" : ""} role="tab" aria-selected={tab === "artworks"} onClick={() => setTab("artworks")}>
            Manage Artworks <span>{artworks.length}</span>
          </button>
          <button className={tab === "commissions" ? "is-active" : ""} role="tab" aria-selected={tab === "commissions"} onClick={() => setTab("commissions")}>
            Manage Commissions
          </button>
          <button className={tab === "shop" ? "is-active" : ""} role="tab" aria-selected={tab === "shop"} onClick={() => setTab("shop")}>
            Manage Shop
          </button>
          <button className={tab === "resume" ? "is-active" : ""} role="tab" aria-selected={tab === "resume"} onClick={() => setTab("resume")}>
            Manage Resume
          </button>
        </div>

        {tab === "projects" ? (
          <div className="admin-workspace">
            <form className="admin-form-card" onSubmit={saveProject}>
              <div className="admin-form-heading">
                <div className="admin-form-icon"><Plus size={17} /></div>
                <div>
                  <h2>{editingProject ? "Edit project" : "Add a project"}</h2>
                  <p>Share what you built and how you built it.</p>
                </div>
              </div>
              <label className="admin-field"><span>Project title</span><input value={projectDraft.title} onChange={(event) => setProjectDraft({ ...projectDraft, title: event.target.value })} required maxLength={100} placeholder="e.g. Community Pantry" /></label>
              <div className="admin-field-row">
                <label className="admin-field"><span>Category</span><span className="admin-select-wrap"><select value={projectDraft.category} onChange={(event) => setProjectDraft({ ...projectDraft, category: event.target.value })}>{projectCategories.map((category) => <option key={category}>{category}</option>)}</select><ChevronDown size={15} /></span></label>
                <label className="admin-field"><span>Period</span><input value={projectDraft.period} onChange={(event) => setProjectDraft({ ...projectDraft, period: event.target.value })} required placeholder="2025 or 2024 — now" /></label>
              </div>
              <label className="admin-field"><span>Description</span><textarea value={projectDraft.description} onChange={(event) => setProjectDraft({ ...projectDraft, description: event.target.value })} required rows={3} maxLength={800} placeholder="What does this project do?" /></label>
              <label className="admin-field"><span>Highlights</span><textarea value={projectDraft.highlights} onChange={(event) => setProjectDraft({ ...projectDraft, highlights: event.target.value })} rows={4} placeholder={"One highlight per line\nWhat you contributed, decisions, outcomes…"} /><small>Each line becomes a bullet in the case study.</small></label>
              <TagField label="Tech stack" values={projectDraft.tech_stack} onChange={(tech_stack) => setProjectDraft({ ...projectDraft, tech_stack })} placeholder="Add a technology…" />
              <div className="admin-field-row">
                <label className="admin-field"><span>Live URL <small>Optional</small></span><input type="url" value={projectDraft.live_url} onChange={(event) => setProjectDraft({ ...projectDraft, live_url: event.target.value })} placeholder="https://" /></label>
                <label className="admin-field"><span>Repository URL <small>Optional</small></span><input type="url" value={projectDraft.repo_url} onChange={(event) => setProjectDraft({ ...projectDraft, repo_url: event.target.value })} placeholder="https://github.com/…" /></label>
              </div>
              <AdminImageUploader folder="projects" value={projectDraft.thumbnail_url} onUploaded={(thumbnail_url) => setProjectDraft((draft) => ({ ...draft, thumbnail_url }))} />
              <label className="admin-field"><span>Thumbnail URL <small>Optional</small></span><input type="url" value={projectDraft.thumbnail_url} onChange={(event) => setProjectDraft({ ...projectDraft, thumbnail_url: event.target.value })} placeholder="Uploaded image URL" /></label>
              <label className="admin-checkbox"><input type="checkbox" checked={projectDraft.featured} onChange={(event) => setProjectDraft({ ...projectDraft, featured: event.target.checked })} /><span>Feature this project at the top</span></label>
              <div className="admin-form-actions">
                {editingProject && <button className="admin-secondary-button" type="button" onClick={() => { setProjectDraft(emptyProject()); setEditingProject(null); }}>Cancel edit</button>}
                <button className="admin-primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : editingProject ? "Save changes" : "Add project"}</button>
              </div>
            </form>

            <section className="admin-list-card">
              <div className="admin-list-heading"><div><h2>Projects</h2><p>{projects.length} {projects.length === 1 ? "entry" : "entries"}</p></div><span className="admin-list-count">{projects.length.toString().padStart(2, "0")}</span></div>
              <div className="admin-record-list">
                {projects.map((project) => (
                  <article className="admin-record" key={project.id}>
                    {project.thumbnail_url ? <img className="admin-record-image" src={project.thumbnail_url} alt="" /> : <span className="admin-record-image admin-record-placeholder"><ImagePlus size={17} /></span>}
                    <div className="admin-record-copy"><strong>{project.title}</strong><span>{project.category} · {project.period}{project.featured ? " · Featured" : ""}</span></div>
                    <div className="admin-record-actions">
                      <button onClick={() => editProject(project)} aria-label={`Edit ${project.title}`} title="Edit"><Pencil size={15} /></button>
                      <button className="is-danger" onClick={() => void deleteProject(project)} aria-label={`Delete ${project.title}`} title="Delete"><Trash2 size={15} /></button>
                    </div>
                  </article>
                ))}
                {!projects.length && !loadingEntries && <p className="admin-empty-list">No projects yet. Add your first one here.</p>}
              </div>
            </section>
          </div>
        ) : tab === "artworks" ? (
          <div className="admin-workspace">
            <form className="admin-form-card" onSubmit={saveArtwork}>
              <div className="admin-form-heading">
                <div className="admin-form-icon is-coral"><ImagePlus size={17} /></div>
                <div>
                  <h2>{editingArtwork ? "Edit artwork" : "Add artwork"}</h2>
                  <p>Add a piece to your illustration gallery.</p>
                </div>
              </div>
              <label className="admin-field"><span>Artwork title</span><input value={artworkDraft.title} onChange={(event) => setArtworkDraft({ ...artworkDraft, title: event.target.value })} required maxLength={100} placeholder="e.g. Evening Light" /></label>
              <label className="admin-field"><span>Category</span><span className="admin-select-wrap"><select value={artworkDraft.category} onChange={(event) => setArtworkDraft({ ...artworkDraft, category: event.target.value as ArtworkCategory })}>{artworkFilters.filter((category): category is ArtworkCategory => category !== "All").map((category) => <option key={category}>{category}</option>)}</select><ChevronDown size={15} /></span></label>
              <label className="admin-field"><span>Description</span><textarea value={artworkDraft.description} onChange={(event) => setArtworkDraft({ ...artworkDraft, description: event.target.value })} required rows={3} maxLength={500} placeholder="A little about this piece…" /></label>
              <TagField label="Tools" values={artworkDraft.tools} onChange={(tools) => setArtworkDraft({ ...artworkDraft, tools })} placeholder="e.g. Procreate…" />
              <AdminImageUploader folder="artworks" value={artworkDraft.image_url} onUploaded={(image_url) => setArtworkDraft((draft) => ({ ...draft, image_url }))} />
              <label className="admin-field"><span>Image URL</span><input type="url" value={artworkDraft.image_url} onChange={(event) => setArtworkDraft({ ...artworkDraft, image_url: event.target.value })} required placeholder="Upload an image or paste a public URL" /></label>
              {artworkDraft.image_url.trim() && (
                <ArtworkCropEditor
                  imageUrl={artworkDraft.image_url.trim()}
                  tone={artworkPreviewTone}
                  framing={artworkDraft}
                  onChange={updateArtworkFraming}
                />
              )}
              <div className="admin-form-actions">
                {editingArtwork && <button className="admin-secondary-button" type="button" onClick={() => { setArtworkDraft(emptyArtwork()); setEditingArtwork(null); }}>Cancel edit</button>}
                <button className="admin-primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : editingArtwork ? "Save changes" : "Add artwork"}</button>
              </div>
            </form>

            <section className="admin-list-card">
              <div className="admin-list-heading"><div><h2>Artworks</h2><p>{artworks.length} {artworks.length === 1 ? "entry" : "entries"}</p></div><span className="admin-list-count">{artworks.length.toString().padStart(2, "0")}</span></div>
              <div className="admin-record-list">
                {artworks.map((artwork) => (
                  <article className="admin-record" key={artwork.id}>
                    <img className="admin-record-image" src={artwork.image_url} alt="" />
                    <div className="admin-record-copy"><strong>{artwork.title}</strong><span>{artwork.category} · {artwork.tools.join(", ") || "No tools listed"}</span></div>
                    <div className="admin-record-actions">
                      <button onClick={() => editArtwork(artwork)} aria-label={`Edit ${artwork.title}`} title="Edit"><Pencil size={15} /></button>
                      <button className="is-danger" onClick={() => void deleteArtwork(artwork)} aria-label={`Delete ${artwork.title}`} title="Delete"><Trash2 size={15} /></button>
                    </div>
                  </article>
                ))}
                {!artworks.length && !loadingEntries && <p className="admin-empty-list">No artwork yet. Add your first piece here.</p>}
              </div>
            </section>
          </div>
        ) : tab === "commissions" ? (
          <AdminCommissionsManager />
        ) : tab === "shop" ? (
          <AdminShopManager />
        ) : (
          <AdminResumeUploader onUpload={handleResumeUpload} />
        )}
      </div>
    </section>
  );
}
