import { useState, type FormEvent } from "react";
import { ArrowDown, ArrowUpRight, Check, Clock3, ImagePlus } from "lucide-react";
import type { CommissionSettings, CommissionTier } from "../lib/content-types";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { useAstroPageLoad } from "../lib/use-astro-page-load";

const closedSettings: CommissionSettings = {
  id: 1,
  status: "closed",
  slots_available: 0,
  turnaround: "",
  tos: "",
};

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "Unexpected network error.";
}

export default function CommissionsPage() {
  const [settings, setSettings] = useState(closedSettings);
  const [tiers, setTiers] = useState<CommissionTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedTier, setSelectedTier] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [socialHandle, setSocialHandle] = useState("");
  const [description, setDescription] = useState("");
  const [referenceLinks, setReferenceLinks] = useState("");

  useAstroPageLoad(() => {
    let active = true;
    const client = supabase;
    if (!client || !isSupabaseConfigured) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setLoadError("");
    void (async () => {
      try {
        const [settingsResult, tiersResult] = await Promise.all([
          client.from("commission_settings").select("*").eq("id", 1).maybeSingle(),
          client.from("commission_tiers").select("*").order("sort_order", { ascending: true }).returns<CommissionTier[]>(),
        ]);
        if (settingsResult.error) throw settingsResult.error;
        if (tiersResult.error) throw tiersResult.error;
        if (!active) return;

        setSettings((settingsResult.data as CommissionSettings | null) ?? closedSettings);
        setTiers(tiersResult.data);
        setSelectedTier((current) => current || tiersResult.data[0]?.title || "");
        setLoadError("");
      } catch (error) {
        if (active) setLoadError(`Commission information could not be loaded: ${errorMessage(error)}`);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  });

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || settings.status === "closed" || !tiers.length) return;

    setSubmitting(true);
    setFormError("");
    try {
      const { error } = await supabase.from("commission_requests").insert({
        client_name: clientName.trim(),
        client_email: clientEmail.trim(),
        social_handle: socialHandle.trim() || null,
        tier_title: selectedTier,
        description: description.trim(),
        reference_links: referenceLinks.split(/\r?\n/).map((link) => link.trim()).filter(Boolean),
        status: "new",
      });
      if (error) throw error;

      setSubmitted(true);
      setClientName("");
      setClientEmail("");
      setSocialHandle("");
      setDescription("");
      setReferenceLinks("");
    } catch (error) {
      setFormError(`Your request could not be sent: ${errorMessage(error)}`);
    } finally {
      setSubmitting(false);
    }
  }

  function chooseTier(title: string) {
    setSelectedTier(title);
    document.getElementById("commission-request-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const isClosed = settings.status === "closed";
  const statusLabel = settings.status === "open"
    ? `Open · ${settings.slots_available} ${settings.slots_available === 1 ? "slot" : "slots"} available`
    : settings.status === "waitlist"
      ? "Waitlist"
      : "Closed";

  return (
    <main className="commerce-page commissions-page">
      <header className="commerce-hero">
        <p className="eyebrow"><span className="eyebrow-mark coral">✳</span> CUSTOM ARTWORK</p>
        <h1>Made just<br /><span className="text-coral">for you.</span></h1>
        <p className="commerce-hero-copy">Let's bring your idea to life with a thoughtful, one-of-a-kind illustration.</p>
        <a className="commerce-scroll-link" href="#commission-tiers">Explore commission options <ArrowDown size={15} /></a>
      </header>

      <section className="commission-status-panel" aria-live="polite">
        <div className={`commission-status-mark status-${settings.status}`} />
        <div>
          <strong>{loading ? "Checking availability…" : statusLabel}</strong>
          <p>
            {settings.turnaround
              ? `Estimated turnaround: ${settings.turnaround}`
              : "Turnaround details will be shared after your request."}
          </p>
        </div>
        <Clock3 size={20} aria-hidden="true" />
      </section>

      {loadError && <p className="content-load-error" role="status">{loadError}</p>}
      {!isSupabaseConfigured && !loading && (
        <p className="commerce-empty-note">Commission requests are temporarily unavailable. Please check back soon.</p>
      )}

      <section className="commerce-section" id="commission-tiers">
        <div className="commerce-section-heading">
          <div>
            <p className="eyebrow"><span className="eyebrow-mark coral">01</span> COMMISSION MENU</p>
            <h2>Choose your <span className="text-coral">starting point.</span></h2>
          </div>
          <p>Every piece is made with care and shaped around your idea.</p>
        </div>
        {loading ? (
          <p className="commerce-empty-note">Loading commission options…</p>
        ) : tiers.length ? (
          <div className="commission-tier-grid">
            {tiers.map((tier) => (
              <article className="commission-tier-card" key={tier.id}>
                {tier.sample_image_url ? (
                  <img className="commission-tier-image" src={tier.sample_image_url} alt={`Sample artwork for ${tier.title}`} />
                ) : (
                  <div className="commerce-image-placeholder"><ImagePlus size={25} /><span>Sample artwork</span></div>
                )}
                <div className="commission-tier-body">
                  <div className="commission-tier-title-row"><h3>{tier.title}</h3><span>{tier.price}</span></div>
                  <p>{tier.description}</p>
                  {tier.deliverables.length > 0 && (
                    <ul>{tier.deliverables.map((item) => <li key={item}>{item}</li>)}</ul>
                  )}
                  <button className="commerce-button" type="button" onClick={() => chooseTier(tier.title)}>
                    Select tier <ArrowUpRight size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="commerce-empty-note">
            {loadError ? "Commission options are unavailable right now." : "Commission options are being prepared. Please check back soon."}
          </p>
        )}
      </section>

      <section className="commission-request-section" id="commission-request-form">
        <div className="commission-request-copy">
          <p className="eyebrow"><span className="eyebrow-mark">02</span> START A CONVERSATION</p>
          <h2>Tell me what<br /><span className="text-gradient">you have in mind.</span></h2>
          <p>Share a few details and I'll get back to you by email. References and rough ideas are welcome.</p>
          {settings.status === "waitlist" && <p className="waitlist-note">The queue is currently a waitlist; requests are still welcome.</p>}
          {isClosed && <p className="waitlist-note">Requests are closed for now, but you can check back later.</p>}
        </div>
        <form className="commission-request-form" onSubmit={submitRequest}>
          {submitted ? (
            <div className="commission-confirmation" role="status">
              <span><Check size={19} /></span>
              <h3>Request received.</h3>
              <p>Thanks for reaching out. I'll review your idea and reply by email.</p>
              <button type="button" className="commerce-button" onClick={() => setSubmitted(false)}>Send another request</button>
            </div>
          ) : (
            <fieldset disabled={loading || isClosed || !tiers.length || !isSupabaseConfigured || submitting}>
              <label className="admin-field"><span>Your name</span><input value={clientName} onChange={(event) => setClientName(event.target.value)} required maxLength={120} /></label>
              <label className="admin-field"><span>Email</span><input type="email" value={clientEmail} onChange={(event) => setClientEmail(event.target.value)} required maxLength={254} /></label>
              <label className="admin-field"><span>Social handle <small>Optional</small></span><input value={socialHandle} onChange={(event) => setSocialHandle(event.target.value)} maxLength={120} placeholder="@yourhandle" /></label>
              <label className="admin-field">
                <span>Commission tier</span>
                <select value={selectedTier} onChange={(event) => setSelectedTier(event.target.value)} required>
                  {tiers.map((tier) => <option value={tier.title} key={tier.id}>{tier.title} · {tier.price}</option>)}
                </select>
              </label>
              <label className="admin-field"><span>Tell me about your idea</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} required rows={5} maxLength={3000} placeholder="Subject, mood, character details, or anything else I should know…" /></label>
              <label className="admin-field"><span>Reference links <small>One URL per line · optional</small></span><textarea value={referenceLinks} onChange={(event) => setReferenceLinks(event.target.value)} rows={3} placeholder="https://…" /></label>
              {formError && <p className="admin-alert" role="alert">{formError}</p>}
              <button className="commerce-button" type="submit">{submitting ? "Sending…" : settings.status === "waitlist" ? "Join the waitlist" : "Send commission request"} <ArrowUpRight size={15} /></button>
            </fieldset>
          )}
        </form>
      </section>

      <details className="commission-tos">
        <summary>Terms of service <span>Read before requesting</span></summary>
        <div>{settings.tos ? <p>{settings.tos}</p> : <p>Terms will be shared before a commission is confirmed.</p>}</div>
      </details>
    </main>
  );
}
