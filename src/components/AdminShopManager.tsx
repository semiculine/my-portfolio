import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import AdminImageUploader from "./AdminImageUploader";
import type { ShopCategory, ShopItem } from "../lib/content-types";
import { supabase } from "../lib/supabase";

const shopCategories: ShopCategory[] = ["Prints", "Stickers", "Digital", "Zines"];

interface ShopDraft {
  title: string;
  category: ShopCategory;
  price: string;
  description: string;
  image_url: string;
  checkout_url: string;
  in_stock: boolean;
  sort_order: number;
}

const emptyShopItem = (): ShopDraft => ({
  title: "",
  category: "Prints",
  price: "",
  description: "",
  image_url: "",
  checkout_url: "",
  in_stock: true,
  sort_order: 0,
});

function messageFrom(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "An unexpected error occurred. Please try again.";
}

export default function AdminShopManager() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [draft, setDraft] = useState<ShopDraft>(emptyShopItem);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  async function loadItems() {
    if (!supabase) return;
    setLoading(true);
    setErrorMessage("");
    try {
      const { data, error } = await supabase
        .from("shop_items")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true })
        .returns<ShopItem[]>();
      if (error) throw error;
      setItems(data);
    } catch (error) {
      setErrorMessage(`Could not load shop items: ${messageFrom(error)}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadItems();
  }, []);

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setErrorMessage("");
    setNotice("");
    const payload = {
      title: draft.title.trim(),
      category: draft.category,
      price: draft.price.trim(),
      description: draft.description.trim(),
      image_url: draft.image_url.trim(),
      checkout_url: draft.checkout_url.trim(),
      in_stock: draft.in_stock,
      sort_order: Math.max(0, Math.floor(draft.sort_order)),
    };

    try {
      const result = editingItem
        ? await supabase.from("shop_items").update(payload).eq("id", editingItem)
        : await supabase.from("shop_items").insert(payload);
      if (result.error) throw result.error;
      await loadItems();
      setDraft(emptyShopItem());
      setEditingItem(null);
      setNotice(editingItem ? "Shop item updated." : "Shop item added.");
    } catch (error) {
      setErrorMessage(`Could not save shop item: ${messageFrom(error)}`);
    } finally {
      setSaving(false);
    }
  }

  function editItem(item: ShopItem) {
    setEditingItem(item.id);
    setDraft({
      title: item.title,
      category: item.category,
      price: item.price,
      description: item.description,
      image_url: item.image_url,
      checkout_url: item.checkout_url,
      in_stock: item.in_stock,
      sort_order: item.sort_order,
    });
    setNotice("");
  }

  async function deleteItem(item: ShopItem) {
    if (!supabase || !window.confirm(`Delete “${item.title}” from the shop?`)) return;
    setErrorMessage("");
    setNotice("");
    try {
      const { error } = await supabase.from("shop_items").delete().eq("id", item.id);
      if (error) throw error;
      if (editingItem === item.id) {
        setEditingItem(null);
        setDraft(emptyShopItem());
      }
      await loadItems();
      setNotice("Shop item deleted.");
    } catch (error) {
      setErrorMessage(`Could not delete shop item: ${messageFrom(error)}`);
    }
  }

  async function moveItem(index: number, direction: -1 | 1) {
    if (!supabase) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= items.length) return;
    const current = items[index];
    const neighbor = items[nextIndex];
    setErrorMessage("");

    try {
      const results = await Promise.all([
        supabase.from("shop_items").update({ sort_order: neighbor.sort_order }).eq("id", current.id),
        supabase.from("shop_items").update({ sort_order: current.sort_order }).eq("id", neighbor.id),
      ]);
      const failed = results.find((result) => result.error);
      if (failed?.error) throw failed.error;
      await loadItems();
    } catch (error) {
      setErrorMessage(`Could not reorder shop items: ${messageFrom(error)}`);
    }
  }

  return (
    <div className="admin-commerce-manager">
      {errorMessage && <p className="admin-alert" role="alert">{errorMessage}</p>}
      {notice && <p className="admin-success" role="status">{notice}</p>}
      <div className="admin-manager-toolbar">
        <p>Manage products, checkout links, stock, and display order.</p>
        <button className="admin-icon-button" type="button" onClick={() => void loadItems()} disabled={loading} aria-label="Refresh shop items"><RefreshCw size={16} /></button>
      </div>

      <div className="admin-workspace admin-manager-workspace">
        <form className="admin-form-card" onSubmit={saveItem}>
          <div className="admin-form-heading">
            <div className="admin-form-icon"><Plus size={17} /></div>
            <div><h2>{editingItem ? "Edit shop item" : "Add a shop item"}</h2><p>Set up a product and its external checkout.</p></div>
          </div>
          <label className="admin-field"><span>Title</span><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required maxLength={120} /></label>
          <div className="admin-field-row">
            <label className="admin-field"><span>Category</span><select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as ShopCategory })}>{shopCategories.map((category) => <option value={category} key={category}>{category}</option>)}</select></label>
            <label className="admin-field"><span>Price</span><input value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} required maxLength={80} placeholder="e.g. $18" /></label>
          </div>
          <label className="admin-field"><span>Description</span><textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} required rows={3} maxLength={500} /></label>
          <AdminImageUploader folder="shop" value={draft.image_url} onUploaded={(image_url) => setDraft((current) => ({ ...current, image_url }))} />
          <label className="admin-field"><span>Image URL</span><input type="url" value={draft.image_url} onChange={(event) => setDraft({ ...draft, image_url: event.target.value })} required placeholder="Upload an image or paste a public URL" /></label>
          <label className="admin-field"><span>Checkout URL</span><input type="url" value={draft.checkout_url} onChange={(event) => setDraft({ ...draft, checkout_url: event.target.value })} required placeholder="Stripe, Lemon Squeezy, or Gumroad link" /></label>
          <label className="admin-field"><span>Sort order</span><input type="number" min="0" step="1" value={draft.sort_order} onChange={(event) => setDraft({ ...draft, sort_order: Number(event.target.value) })} /></label>
          <label className="admin-checkbox"><input type="checkbox" checked={draft.in_stock} onChange={(event) => setDraft({ ...draft, in_stock: event.target.checked })} /><span>In stock</span></label>
          <div className="admin-form-actions">
            {editingItem && <button className="admin-secondary-button" type="button" onClick={() => { setEditingItem(null); setDraft(emptyShopItem()); }}>Cancel edit</button>}
            <button className="admin-primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : editingItem ? "Save changes" : "Add item"}</button>
          </div>
        </form>

        <section className="admin-list-card">
          <div className="admin-list-heading"><div><h2>Shop inventory</h2><p>{items.length} {items.length === 1 ? "item" : "items"}</p></div><span className="admin-list-count">{items.length.toString().padStart(2, "0")}</span></div>
          <div className="admin-record-list">
            {items.map((item, index) => (
              <article className="admin-record" key={item.id}>
                <img className="admin-record-image" src={item.image_url} alt="" />
                <div className="admin-record-copy"><strong>{item.title}</strong><span>{item.category} · {item.price} · {item.in_stock ? "In stock" : "Sold out"}</span></div>
                <div className="admin-record-actions">
                  <button onClick={() => void moveItem(index, -1)} disabled={index === 0} aria-label={`Move ${item.title} up`} title="Move up"><ArrowUp size={14} /></button>
                  <button onClick={() => void moveItem(index, 1)} disabled={index === items.length - 1} aria-label={`Move ${item.title} down`} title="Move down"><ArrowDown size={14} /></button>
                  <button onClick={() => editItem(item)} aria-label={`Edit ${item.title}`} title="Edit"><Pencil size={14} /></button>
                  <button className="is-danger" onClick={() => void deleteItem(item)} aria-label={`Delete ${item.title}`} title="Delete"><Trash2 size={14} /></button>
                </div>
              </article>
            ))}
            {!items.length && !loading && <p className="admin-empty-list">No shop items yet. Add the first product.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
