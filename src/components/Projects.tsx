import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ChevronRight, X } from "lucide-react";
import { projects as localProjects, mapProjectRecord, type Project, type ProjectCategory } from "../data/projects";
import type { ProjectRecord } from "../lib/content-types";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

type Filter = "All" | ProjectCategory;
const filters: Filter[] = ["All", "Full-Stack", "Frontend / UI-UX"];

function ProjectDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="dialog-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.article
        className="project-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.22 }}
      >
        <button className="dialog-close" onClick={onClose} aria-label="Close project details"><X size={18} /></button>
        <span className={`project-number ${project.accent}`}>{project.number} / CASE STUDY</span>
        <h3 id="dialog-title">{project.title}</h3>
        <p className="dialog-subtitle">{project.subtitle}</p>
        <p className="dialog-description">{project.description}</p>
        <ul className="dialog-details">
          {project.details.map((detail) => <li key={detail}>{detail}</li>)}
        </ul>
        <div className="project-tags">
          {project.stack.map((item) => <span key={item}>{item}</span>)}
        </div>
        {project.href && (
          <a className="dialog-link" href={project.href} target="_blank" rel="noreferrer">
            {project.label ?? "View project"} <ArrowUpRight size={16} />
          </a>
        )}
        {project.repoUrl && (
          <a className="dialog-link" href={project.repoUrl} target="_blank" rel="noreferrer">
            View repository <ArrowUpRight size={16} />
          </a>
        )}
      </motion.article>
    </motion.div>
  );
}

export default function Projects() {
  const [filter, setFilter] = useState<Filter>("All");
  const [selected, setSelected] = useState<Project | null>(null);
  const [projectList, setProjectList] = useState<Project[]>(() =>
    isSupabaseConfigured ? [] : localProjects,
  );
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      setProjectList(localProjects);
      setLoading(false);
      return;
    }

    let active = true;
    void (async () => {
      try {
        const { data, error } = await client
          .from("projects")
          .select("*")
          .order("featured", { ascending: false })
          .order("created_at", { ascending: false })
          .returns<ProjectRecord[]>();

        if (!active) return;
        if (error) {
          setProjectList(localProjects);
          setLoadError(`Live projects could not be loaded: ${error.message}`);
          return;
        }

        setProjectList(data.length > 0 ? data.map(mapProjectRecord) : localProjects);
        setLoadError("");
      } catch (error) {
        if (active) {
          setProjectList(localProjects);
          const reason = error instanceof Error ? error.message : "Unexpected network error.";
          setLoadError(`Live projects could not be loaded: ${reason}`);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const visibleProjects = projectList.filter(
    (project) => filter === "All" || project.category === filter,
  );

  return (
    <div className="projects-area" aria-busy={loading}>
      {loadError && <p className="content-load-error" role="status">{loadError} Showing local projects instead.</p>}
      <div className="filter-row" role="tablist" aria-label="Filter projects">
        {filters.map((item) => (
          <button
            className={`filter-button ${filter === item ? "selected" : ""}`}
            onClick={() => setFilter(item)}
            role="tab"
            aria-selected={filter === item}
            key={item}
          >
            {filter === item && <motion.span className="filter-pill" layoutId="project-filter-pill" />}
            <span>{item}</span>
          </button>
        ))}
        <span className="filter-count">
          {loading ? "Loading…" : `${visibleProjects.length.toString().padStart(2, "0")} projects`}
        </span>
      </div>
      {loading ? (
        <div className="content-loading-placeholder" role="status">
          <span className="admin-spinner" aria-hidden="true" />
          <span>Loading projects…</span>
        </div>
      ) : (
      <motion.div className="projects-grid" layout>
        <AnimatePresence mode="popLayout">
          {visibleProjects.map((project) => (
            <motion.article
              className={`project-card project-${project.accent}`}
              layout
              key={project.id ?? project.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24 }}
              onClick={() => setSelected(project)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelected(project);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`Read case study: ${project.title}`}
            >
              <div className="project-card-top">
                <span className={`project-number ${project.accent}`}>{project.number} <i>↗</i></span>
                <span className="project-year">{project.year}</span>
              </div>
              <div className="project-visual" aria-hidden="true">
                {project.thumbnailUrl ? (
                  <img className="project-thumbnail" src={project.thumbnailUrl} alt="" loading="lazy" />
                ) : project.number === "01" ? (
                  <div className="sakura-preview">
                    <span className="preview-kicker">SAN JOSE · CALIFORNIA</span>
                    <span className="preview-title">A place<br />to feel <i>at home.</i></span>
                    <span className="preview-japanese">桜ガーデンズ</span>
                    <span className="preview-flower">✿</span>
                    <span className="preview-lines" />
                  </div>
                ) : project.number === "02" ? (
                  <div className="bytes-preview">
                    <span className="bytes-logo">bytes<span>•</span></span>
                    <span className="bytes-circle">+</span>
                    <div className="bytes-food food-one">🥕</div>
                    <div className="bytes-food food-two">🥐</div>
                    <span className="bytes-tag">good food, shared</span>
                  </div>
                ) : (
                  <div className="theta-preview">
                    <span className="theta-symbol">ΘΤ</span>
                    <span className="theta-line" />
                    <span className="theta-title">THETA TAU</span>
                    <span className="theta-caption">ENGINEERING LEADERSHIP</span>
                    <span className="theta-spark">✳</span>
                  </div>
                )}
              </div>
              <div className="project-card-content">
                <div className="project-category">{project.category} <span>·</span> {project.year}</div>
                <h3>{project.title}</h3>
                <p>{project.subtitle}</p>
                <div className="project-card-bottom">
                  <div className="project-tags">
                    {project.stack.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}
                    {project.stack.length > 3 && <span>+{project.stack.length - 3}</span>}
                  </div>
                  <span className="project-open"><ChevronRight size={16} /></span>
                </div>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
      )}
      {!loading && visibleProjects.length === 0 && (
        <p className="empty-content">No projects in this category yet.</p>
      )}
      <AnimatePresence>
        {selected && (
          <ProjectDialog
            project={selected}
            onClose={() => setSelected(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
