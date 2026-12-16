import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDownToLine, Menu, Moon, Sun, X } from "lucide-react";
import { withBase } from "../lib/paths";

const links = [
  { label: "Projects", id: "projects" },
  { label: "Illustration", id: "illustration" },
  { label: "About", id: "about" },
  { label: "Contact", id: "contact" },
];

export default function Navbar() {
  const [active, setActive] = useState("projects");
  const [light, setLight] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("portfolio-theme");
    const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
    const initialLight = storedTheme ? storedTheme === "light" : prefersLight;
    setLight(initialLight);
    document.documentElement.dataset.theme = initialLight ? "light" : "dark";
  }, []);

  useEffect(() => {
    const sections = links
      .map(({ id }) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0, 0.25, 0.5] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  function toggleTheme() {
    const nextLight = !light;
    setLight(nextLight);
    document.documentElement.dataset.theme = nextLight ? "light" : "dark";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", nextLight ? "#f8f7f5" : "#09090b");
    window.localStorage.setItem("portfolio-theme", nextLight ? "light" : "dark");
  }

  return (
    <header className="site-header">
      <nav className="nav-shell" aria-label="Main navigation">
        <a className="nav-brand" href="#top" aria-label="Colin Esperanza, home">
          <span className="brand-mark">ce</span>
          <span>colin<span className="brand-dot">.</span></span>
        </a>
        <div className="nav-links">
          {links.map(({ label, id }) => (
            <a className={`nav-link ${active === id ? "is-active" : ""}`} href={`#${id}`} key={id}>
              {active === id && <motion.span className="nav-active-pill" layoutId="nav-pill" />}
              <span>{label}</span>
            </a>
          ))}
        </div>
        <div className="nav-actions">
          <button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${light ? "dark" : "light"} theme`}>
            {light ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <a className="resume-button" href={withBase("Colin_Esperanza_Resume.pdf")}>
            <span>Resume</span><ArrowDownToLine size={14} />
          </a>
          <button
            className="mobile-menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="mobile-nav"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            {links.map(({ label, id }) => (
              <a href={`#${id}`} key={id} onClick={() => setMenuOpen(false)}>{label}</a>
            ))}
            <a href={withBase("Colin_Esperanza_Resume.pdf")}>Resume ↗</a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
