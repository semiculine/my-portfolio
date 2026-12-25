import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import AdminImageUploader from "./AdminImageUploader";
import type {
  CommissionRequest,
  CommissionRequestStatus,
  CommissionSettings,
  CommissionTier,
} from "../lib/content-types";
import { supabase } from "../lib/supabase";

const requestStatuses: CommissionRequestStatus[] = ["new", "accepted", "in_progress", "completed", "declined"];
const defaultSettings: CommissionSettings = {
  id: 1,
  status: "closed",
  slots_available: 0,
  turnaround: "",
  tos: "",
};

interface TierDraft {
  title: string;
  price: string;
  sample_image_url: string;
  description: string;
  deliverables: string;
}

const emptyTier = (): TierDraft => ({
  title: "",
  price: "",
  sample_image_url: "",
  description: "",
  deliverables: "",
});

function messageFrom(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "An unexpected error occurred. Please try again.";
}

function safeReferenceUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function normalizeReferenceLinks(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/[\r\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export default function AdminCommissionsManager() {
  const [settings, setSettings] = useState(defaultSettings);
  const [tiers, setTiers] = useState<CommissionTier[]>([]);
  const [requests, setRequests] = useState<CommissionRequest[]>([]);
  const [draft, setDraft] = useState<TierDraft>(emptyTier);
  const [editingTier, setEditingTier] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  async function loadEntries() {
    if (!supabase) return;
    setLoading(true);
    setErrorMessage("");
    try {
      const [settingsResult, tiersResult, requestsResult] = await Promise.all([
        supabase.from("commission_settings").select("*").eq("id", 1).maybeSingle(),
        supabase.from("commission_tiers").select("*").order("sort_order", { ascending: true }).returns<CommissionTier[]>(),
        supabase.from("commission_requests").select("*").order("created_at", { ascending: false }).returns<CommissionRequest[]>(),
      ]);
      if (settingsResult.error) throw settingsResult.error;
      if (tiersResult.error) throw tiersResult.error;
      if (requestsResult.error) throw requestsResult.error;

      setSettings((settingsResult.data as CommissionSettings | null) ?? defaultSettings);
      setTiers(tiersResult.data);
      setRequests(requestsResult.data);
    } catch (error) {
      setErrorMessage(`Could not load commission management: ${messageFrom(error)}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEntries();
  }, []);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setErrorMessage("");
    setNotice("");
    try {
      const { error } = await supabase.from("commission_settings").upsert({
        ...settings,
        id: 1,
        slots_available: Math.max(0, Math.floor(settings.slots_available)),
      });
      if (error) throw error;
      setNotice("Commission settings saved.");
      await loadEntries();
    } catch (error) {
      setErrorMessage(`Could not save commission settings: ${messageFrom(error)}`);
    } finally {
      setSaving(false);
    }
  }

  async function saveTier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setErrorMessage("");
    setNotice("");
    const payload = {
      title: draft.title.trim(),
      price: draft.price.trim(),
      sample_image_url: draft.sample_image_url.trim() || null,
      description: draft.description.trim(),
      deliverables: draft.deliverables.split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
      sort_order: editingTier
        ? tiers.find((tier) => tier.id === editingTier)?.sort_order ?? tiers.length
        : tiers.length,
    };

    try {
      const result = editingTier
        ? await supabase.from("commission_tiers").update(payload).eq("id", editingTier)
        : await supabase.from("commission_tiers").insert(payload);
      if (result.error) throw result.error;
      await loadEntries();
      setDraft(emptyTier());
      setEditingTier(null);
      setNotice(editingTier ? "Commission tier updated." : "Commission tier added.");
    } catch (error) {
      setErrorMessage(`Could not save commission tier: ${messageFrom(error)}`);
    } finally {
      setSaving(false);
    }
  }

  function editTier(tier: CommissionTier) {
    setEditingTier(tier.id);
    setDraft({
      title: tier.title,
      price: tier.price,
      sample_image_url: tier.sample_image_url ?? "",
      description: tier.description,
      deliverables: tier.deliverables.join("\n"),
    });
    setNotice("");
  }

  async function deleteTier(tier: CommissionTier) {
    if (!supabase || !window.confirm(`Delete the “${tier.title}” tier?`)) return;
    setErrorMessage("");
    setNotice("");
    try {
      const { error } = await supabase.from("commission_tiers").delete().eq("id", tier.id);
      if (error) throw error;
      if (editingTier === tier.id) {
        setEditingTier(null);
        setDraft(emptyTier());
      }
      await loadEntries();
      setNotice("Commission tier deleted.");
    } catch (error) {
      setErrorMessage(`Could not delete commission tier: ${messageFrom(error)}`);
    }
  }

  async function moveTier(index: number, direction: -1 | 1) {
    if (!supabase) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= tiers.length) return;
    const current = tiers[index];
    const neighbor = tiers[nextIndex];
    setErrorMessage("");
    setNotice("");

    try {
      const results = await Promise.all([
        supabase.from("commission_tiers").update({ sort_order: neighbor.sort_order }).eq("id", current.id),
        supabase.from("commission_tiers").update({ sort_order: current.sort_order }).eq("id", neighbor.id),
      ]);
      const failed = results.find((result) => result.error);
      if (failed?.error) throw failed.error;
      await loadEntries();
    } catch (error) {
      setErrorMessage(`Could not reorder commission tiers: ${messageFrom(error)}`);
    }
  }

  async function updateRequestStatus(request: CommissionRequest, status: CommissionRequestStatus) {
    if (!supabase) return;
    try {
      const { error } = await supabase.from("commission_requests").update({ status }).eq("id", request.id);
      if (error) throw error;
      setRequests((current) => current.map((item) => item.id === request.id ? { ...item, status } : item));
    } catch (error) {
      setErrorMessage(`Could not update request status: ${messageFrom(error)}`);
    }
  }

  async function deleteRequest(request: CommissionRequest) {
    if (!supabase || !window.confirm(`Delete the request from ${request.client_name}?`)) return;
    try {
      const { error } = await supabase.from("commission_requests").delete().eq("id", request.id);
      if (error) throw error;
      setRequests((current) => current.filter((item) => item.id !== request.id));
      setNotice("Commission request deleted.");
    } catch (error) {
      setErrorMessage(`Could not delete commission request: ${messageFrom(error)}`);
    }
  }

  return (
    <div className="admin-commerce-manager">
      {errorMessage && <p className="admin-alert" role="alert">{errorMessage}</p>}
      {notice && <p className="admin-success" role="status">{notice}</p>}
      <div className="admin-manager-toolbar">
        <p>Set availability, maintain your commission menu, and respond to requests.</p>
        <button className="admin-icon-button" type="button" onClick={() => void loadEntries()} disabled={loading} aria-label="Refresh commission data"><RefreshCw size={16} /></button>
      </div>

      <form className="admin-form-card admin-settings-card" onSubmit={saveSettings}>
        <div className="admin-form-heading">
          <div className="admin-form-icon is-coral"><Plus size={17} /></div>
          <div><h2>Availability &amp; terms</h2><p>Control the public commission page.</p></div>
        </div>
        <div className="admin-field-row">
          <label className="admin-field"><span>Status</span><select value={settings.status} onChange={(event) => setSettings({ ...settings, status: event.target.value as CommissionSettings["status"] })}><option value="open">Open</option><option value="waitlist">Waitlist</option><option value="closed">Closed</option></select></label>
          <label className="admin-field"><span>Available slots</span><input type="number" min="0" step="1" value={settings.slots_available} onChange={(event) => setSettings({ ...settings, slots_available: Number(event.target.value) })} /></label>
        </div>
        <label className="admin-field"><span>Estimated turnaround</span><input value={settings.turnaround} onChange={(event) => setSettings({ ...settings, turnaround: event.target.value })} maxLength={120} placeholder="e.g. 2–3 weeks" /></label>
        <label className="admin-field"><span>Terms of service</span><textarea rows={5} value={settings.tos} onChange={(event) => setSettings({ ...settings, tos: event.target.value })} placeholder="Payment, revisions, usage rights, and other terms…" /></label>
        <div className="admin-form-actions"><button className="admin-primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : "Save settings"}</button></div>
      </form>

      <div className="admin-workspace admin-manager-workspace">
        <form className="admin-form-card" onSubmit={saveTier}>
          <div className="admin-form-heading">
            <div className="admin-form-icon is-coral"><Plus size={17} /></div>
            <div><h2>{editingTier ? "Edit tier" : "Add a commission tier"}</h2><p>Describe a commission option and its deliverables.</p></div>
          </div>
          <label className="admin-field"><span>Tier title</span><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required maxLength={100} /></label>
          <label className="admin-field"><span>Price</span><input value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} required maxLength={80} placeholder="e.g. $45+" /></label>
          <label className="admin-field"><span>Description</span><textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} required rows={3} maxLength={500} /></label>
          <label className="admin-field"><span>Deliverables <small>One per line</small></span><textarea value={draft.deliverables} onChange={(event) => setDraft({ ...draft, deliverables: event.target.value })} rows={4} /></label>
          <AdminImageUploader folder="commission-tiers" value={draft.sample_image_url} onUploaded={(sample_image_url) => setDraft((current) => ({ ...current, sample_image_url }))} />
          <label className="admin-field"><span>Sample image URL <small>Optional</small></span><input type="url" value={draft.sample_image_url} onChange={(event) => setDraft({ ...draft, sample_image_url: event.target.value })} /></label>
          <div className="admin-form-actions">
            {editingTier && <button className="admin-secondary-button" type="button" onClick={() => { setEditingTier(null); setDraft(emptyTier()); }}>Cancel edit</button>}
            <button className="admin-primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : editingTier ? "Save tier" : "Add tier"}</button>
          </div>
        </form>

        <section className="admin-list-card">
          <div className="admin-list-heading"><div><h2>Commission tiers</h2><p>{tiers.length} {tiers.length === 1 ? "tier" : "tiers"}</p></div></div>
          <div className="admin-record-list">
            {tiers.map((tier, index) => (
              <article className="admin-record" key={tier.id}>
                {tier.sample_image_url ? <img className="admin-record-image" src={tier.sample_image_url} alt="" /> : <span className="admin-record-image admin-record-placeholder">✳</span>}
                <div className="admin-record-copy"><strong>{tier.title}</strong><span>{tier.price} · Order {index + 1}</span></div>
                <div className="admin-record-actions">
                  <button onClick={() => void moveTier(index, -1)} disabled={index === 0} aria-label={`Move ${tier.title} up`} title="Move up"><ArrowUp size={14} /></button>
                  <button onClick={() => void moveTier(index, 1)} disabled={index === tiers.length - 1} aria-label={`Move ${tier.title} down`} title="Move down"><ArrowDown size={14} /></button>
                  <button onClick={() => editTier(tier)} aria-label={`Edit ${tier.title}`} title="Edit"><Pencil size={14} /></button>
                  <button className="is-danger" onClick={() => void deleteTier(tier)} aria-label={`Delete ${tier.title}`} title="Delete"><Trash2 size={14} /></button>
                </div>
              </article>
            ))}
            {!tiers.length && !loading && <p className="admin-empty-list">No tiers yet. Add the first commission option.</p>}
          </div>
        </section>
      </div>

      <section className="admin-list-card admin-requests-card">
        <div className="admin-list-heading">
          <div><h2>Request inbox</h2><p>{requests.length} {requests.length === 1 ? "request" : "requests"}</p></div>
          <span className="admin-list-count">{requests.length.toString().padStart(2, "0")}</span>
        </div>
        <div className="admin-request-list">
          {requests.map((request) => {
            const referenceLinks = normalizeReferenceLinks(request.reference_links);
            return (
              <article className="admin-request" key={request.id}>
                <div className="admin-request-head">
                  <div><strong>{request.client_name}</strong><a href={`mailto:${request.client_email}`}>{request.client_email}</a></div>
                  <span>{new Date(request.created_at).toLocaleString()}</span>
                </div>
                <div className="admin-request-meta"><b>{request.tier_title}</b>{request.social_handle && <span>{request.social_handle}</span>}</div>
                <p>{request.description}</p>
                {referenceLinks.length > 0 && (
                  <div className="admin-reference-links">
                    {referenceLinks.map((link, idx) => {
                      const safeUrl = safeReferenceUrl(link);
                      return safeUrl
                        ? <a href={safeUrl} key={`${link}-${idx}`} target="_blank" rel="noopener noreferrer">{link}</a>
                        : <span key={`${link}-${idx}`}>{link}</span>;
                    })}
                  </div>
                )}
                <div className="admin-request-actions">
                  <label className="admin-field"><span>Status</span><select value={request.status} onChange={(event) => void updateRequestStatus(request, event.target.value as CommissionRequestStatus)}>{requestStatuses.map((status) => <option value={status} key={status}>{status.replace("_", " ")}</option>)}</select></label>
                  <button className="admin-secondary-button is-danger" onClick={() => void deleteRequest(request)} type="button"><Trash2 size={14} /> Delete</button>
                </div>
              </article>
            );
          })}
          {!requests.length && !loading && <p className="admin-empty-list">No commission requests yet.</p>}
        </div>
      </section>
    </div>
  );
}
