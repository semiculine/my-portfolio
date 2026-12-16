import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ImagePlus } from "lucide-react";
import type { ShopCategory, ShopItem } from "../lib/content-types";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { useAstroPageLoad } from "../lib/use-astro-page-load";

const categories = ["All", "Prints", "Stickers", "Digital", "Zines"] as const;
type ShopFilter = "All" | ShopCategory;

export default function ShopPage() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [filter, setFilter] = useState<ShopFilter>("All");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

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
        const { data, error } = await client
          .from("shop_items")
          .select("*")
          .order("sort_order", { ascending: true })
          .returns<ShopItem[]>();
        if (error) throw error;
        if (active) {
          setItems(data);
          setLoadError("");
        }
      } catch (error) {
        if (active) {
          const reason =
            error instanceof Error
              ? error.message
              : error && typeof error === "object" && "message" in error && typeof error.message === "string"
                ? error.message
                : "Unexpected network error.";
          setLoadError(`Shop items could not be loaded: ${reason}`);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  });

  const visibleItems = items.filter((item) => filter === "All" || item.category === filter);

  return (
    <main className="commerce-page shop-page">
      <header className="commerce-hero shop-hero">
        <p className="eyebrow"><span className="eyebrow-mark">✳</span> THE ART SHOP</p>
        <h1>Small things,<br /><span className="text-gradient">made with care.</span></h1>
        <p className="commerce-hero-copy">Prints, stickers, and little pieces of art to bring a bit of color into your day.</p>
      </header>

      <section className="commerce-section shop-section">
        <div className="commerce-section-heading">
          <div>
            <p className="eyebrow"><span className="eyebrow-mark">01</span> BROWSE THE SHOP</p>
            <h2>Find your <span className="text-gradient">favorite.</span></h2>
          </div>
          <p>Every purchase supports independent art and more things to make.</p>
        </div>

        <div className="filter-row shop-filter-row" role="tablist" aria-label="Filter shop items">
          {categories.map((category) => (
            <button
              className={`filter-button ${filter === category ? "selected" : ""}`}
              onClick={() => setFilter(category)}
              role="tab"
              aria-selected={filter === category}
              key={category}
            >
              {filter === category && <motion.span className="filter-pill shop-filter-pill" layoutId="shop-filter-pill" transition={{ type: "spring", stiffness: 330, damping: 32 }} />}
              <span>{category}</span>
            </button>
          ))}
        </div>

        {loadError && <p className="content-load-error" role="status">{loadError}</p>}
        {loading ? (
          <p className="commerce-empty-note">Loading the shop…</p>
        ) : !isSupabaseConfigured ? (
          <p className="commerce-empty-note">The shop is being set up. Please check back soon.</p>
        ) : visibleItems.length ? (
          <motion.div className="shop-grid" layout>
            <AnimatePresence mode="popLayout">
              {visibleItems.map((item) => (
                <motion.article
                  className="shop-item-card"
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                >
                  {item.image_url ? (
                    <img className="shop-item-image" src={item.image_url} alt={item.title} loading="lazy" />
                  ) : (
                    <div className="commerce-image-placeholder"><ImagePlus size={25} /><span>Product image</span></div>
                  )}
                  <div className="shop-item-content">
                    <div className="shop-item-meta"><span className="shop-category-badge">{item.category}</span><strong>{item.price}</strong></div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    {item.in_stock ? (
                      <a className="commerce-button" href={item.checkout_url} target="_blank" rel="noopener noreferrer">
                        Buy now <ArrowUpRight size={15} />
                      </a>
                    ) : (
                      <span className="shop-sold-out">Sold out</span>
                    )}
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <p className="commerce-empty-note">
            {items.length ? "No items in this category just yet." : "The shop is being stocked. Come back soon!"}
          </p>
        )}
      </section>
    </main>
  );
}
