import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDownToLine, Menu, Moon, Sun, X } from "lucide-react";
import { withBase } from "../lib/paths";
import { useAstroPageLoad } from "../lib/use-astro-page-load";
import { supabase } from "../lib/supabase";

const links = [
  { label: "Projects", id: "projects", href: `${withBase("")}#projects` },
  { label: "Illustration", id: "illustration", href: `${withBase("")}#illustration` },
  { label: "About", id: "about", href: `${withBase("")}#about` },
  { label: "Contact", id: "contact", href: `${withBase("")}#contact` },
  { label: "Commissions", id: "commissions", href: withBase("commissions/") },
  { label: "Shop", id: "shop", href: withBase("shop/") },
];

export default function Navbar() {
  const [active, setActive] = useState("projects");
  const [light, setLight] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [resumeHref, setResumeHref] = useState(
    withBase("Colin_Esperanza_Resume_SWE_2026.pdf")
  );

  useAstroPageLoad(() => {
    let initialLight = false;
    try {
      const storedTheme = window.localStorage.getItem("portfolio-theme");
      const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
      initialLight = storedTheme ? storedTheme === "light" : prefersLight;
    } catch (error) {
      console.error("Could not initialize the portfolio theme.", error);
    } finally {
      setLight(initialLight);
      document.documentElement.dataset.theme = initialLight ? "light" : "dark";
      document.querySelector('meta[name="theme-color"]')?.setAttribute(
        "content",
        initialLight ? "#f8f7f5" : "#09090b",
      );
    }
  });

  useEffect(() => {
    let isMounted = true;

    if (supabase) {
      supabase
        .from("site_settings")
        .select("value")
        .eq("key", "resume_url")
        .maybeSingle()
        .then(({ data, error }) => {
          if (!error && data?.value && isMounted) {
            setResumeHref(data.value);
          }
        });
    }

    const currentPath = window.location.pathname.replace(/\/+$/, "");
    if (currentPath === withBase("commissions").replace(/\/+$/, "")) {
      setActive("commissions");
    } else if (currentPath === withBase("shop").replace(/\/+$/, "")) {
      setActive("shop");
    }

    const sections = links
      .map(({ id }) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);

    if (!sections.length) {
      return () => {
        isMounted = false;
      };
    }

    <a className="resume-button" href={resumeHref} target="_blank" rel="noreferrer">
      <span>Resume</span>
      <ArrowDownToLine size={14} />
    </a>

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

    return () => {
      isMounted = false;
      observer.disconnect();
    };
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
        <a className="nav-brand" href={`${withBase("")}#top`} aria-label="Colin Esperanza, home">
          <span className="brand-mark">ce</span>
          <span>colin<span className="brand-dot">.</span></span>
        </a>
        <div className="nav-links">
          {links.map(({ label, id, href }) => (
            <a className={`nav-link ${active === id ? "is-active" : ""}`} href={href} key={id}>
              {active === id && <motion.span className="nav-active-pill" layoutId="nav-pill" />}
              <span>{label}</span>
            </a>
          ))}
        </div>
        <div className="nav-actions">
          <button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${light ? "dark" : "light"} theme`}>
            {light ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <a className="resume-button" href={withBase("Colin_Esperanza_Resume_SWE_2026.pdf")} target="_blank" rel="noopener noreferrer">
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
            {links.map(({ label, id, href }) => (
              <a href={href} key={id} onClick={() => setMenuOpen(false)}>{label}</a>
            ))}
            <a href={withBase("Colin_Esperanza_Resume_SWE_2026.pdf")} target="_blank" rel="noopener noreferrer">
              Resume ↗
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
