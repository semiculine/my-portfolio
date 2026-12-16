import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import {
  artworks as localArtworks,
  artworkImageStyle,
  artworkFilters,
  mapArtworkRecord,
  type Artwork,
  type ArtworkCategory,
} from "../data/artworks";
import type { ArtworkRecord } from "../lib/content-types";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

type Filter = "All" | ArtworkCategory;

function Lightbox({
  artwork,
  onClose,
  onPrevious,
  onNext,
}: {
  artwork: Artwork;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onPrevious();
      if (event.key === "ArrowRight") onNext();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onNext, onPrevious]);

  return (
    <motion.div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Artwork: ${artwork.title}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button className="lightbox-close" onClick={onClose} aria-label="Close artwork"><X size={20} /></button>
      <button className="lightbox-arrow lightbox-prev" onClick={onPrevious} aria-label="Previous artwork"><ArrowLeft size={18} /></button>
      <motion.div
        className="lightbox-content"
        key={artwork.title}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
      >
        <img src={artwork.image} alt={artwork.title} />
        <div className="lightbox-caption">
          <div>
            <p className="art-category">{artwork.category} <span>·</span> {artwork.year}</p>
            <h3>{artwork.title}</h3>
            <p>{artwork.description}</p>
          </div>
          <div className="project-tags">{artwork.tools.map((tool) => <span key={tool}>{tool}</span>)}</div>
        </div>
      </motion.div>
      <button className="lightbox-arrow lightbox-next" onClick={onNext} aria-label="Next artwork"><ArrowRight size={18} /></button>
      <span className="lightbox-hint">ESC to close <span>·</span> ← → to browse</span>
    </motion.div>
  );
}

export default function ArtGallery() {
  const [filter, setFilter] = useState<Filter>("All");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [artworkList, setArtworkList] = useState<Artwork[]>(() =>
    isSupabaseConfigured ? [] : localArtworks,
  );
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      setArtworkList(localArtworks);
      setLoading(false);
      return;
    }

    let active = true;
    void (async () => {
      try {
        const { data, error } = await client
          .from("artworks")
          .select("*")
          .order("created_at", { ascending: false })
          .returns<ArtworkRecord[]>();

        if (!active) return;
        if (error) {
          setArtworkList(localArtworks);
          setLoadError(`Live artwork could not be loaded: ${error.message}`);
          return;
        }

        setArtworkList(data.length > 0 ? data.map(mapArtworkRecord) : localArtworks);
        setLoadError("");
      } catch (error) {
        if (active) {
          setArtworkList(localArtworks);
          const reason = error instanceof Error ? error.message : "Unexpected network error.";
          setLoadError(`Live artwork could not be loaded: ${reason}`);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const visibleArtworks = artworkList
    .map((artwork, index) => ({ artwork, index }))
    .filter(({ artwork }) => filter === "All" || artwork.category === filter);

  const selectedArtwork = selectedIndex === null ? null : artworkList[selectedIndex];
  const moveArtwork = (direction: -1 | 1) => {
    setSelectedIndex((index) => {
      if (index === null || visibleArtworks.length === 0) return null;
      const currentPosition = visibleArtworks.findIndex((item) => item.index === index);
      const nextPosition = (currentPosition + direction + visibleArtworks.length) % visibleArtworks.length;
      return visibleArtworks[nextPosition].index;
    });
  };
  const previousArtwork = () => moveArtwork(-1);
  const nextArtwork = () => moveArtwork(1);

  return (
    <div className="art-gallery" aria-busy={loading}>
      {loadError && <p className="content-load-error" role="status">{loadError} Showing local artwork instead.</p>}
      <div className="filter-row art-filter-row" role="tablist" aria-label="Filter artwork">
        {artworkFilters.map((item) => (
          <button
            className={`filter-button ${filter === item ? "selected" : ""}`}
            onClick={() => setFilter(item)}
            role="tab"
            aria-selected={filter === item}
            key={item}
          >
            {filter === item && <motion.span className="filter-pill art-filter-pill" layoutId="art-filter-pill" transition={{ type: "spring", stiffness: 330, damping: 32 }} />}
            <span>{item}</span>
          </button>
        ))}
      </div>
      {loading ? (
        <div className="content-loading-placeholder" role="status">
          <span className="admin-spinner" aria-hidden="true" />
          <span>Loading artwork…</span>
        </div>
      ) : (
        <motion.div className="art-grid" layout>
          <AnimatePresence mode="popLayout">
            {visibleArtworks.map(({ artwork, index }) => (
              <motion.button
                className={`art-card art-${artwork.tone}`}
                key={artwork.id ?? artwork.title}
                layout
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25 }}
                onClick={() => setSelectedIndex(index)}
                aria-label={`Open artwork: ${artwork.title}`}
              >
                <img src={artwork.image} alt="" loading="lazy" style={artworkImageStyle(artwork)} />
                <span className="art-card-overlay">
                  <span><b>{artwork.title}</b><small>{artwork.category}</small></span>
                  <span className="art-card-plus">↗</span>
                </span>
              </motion.button>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
      {!loading && visibleArtworks.length === 0 && <p className="empty-content">No artwork in this category yet.</p>}
      {!isSupabaseConfigured && (
        <p className="gallery-note"><span>✳</span> Placeholder artwork is shown until Supabase is connected.</p>
      )}
      <AnimatePresence>
        {selectedArtwork && (
          <Lightbox
            artwork={selectedArtwork}
            onClose={() => setSelectedIndex(null)}
            onPrevious={previousArtwork}
            onNext={nextArtwork}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
