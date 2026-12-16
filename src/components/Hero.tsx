import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowDown, ArrowRight, Github, Linkedin } from "lucide-react";
import { withBase } from "../lib/paths";

export default function Hero() {
  const cardRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 150, damping: 20 });
  const springY = useSpring(y, { stiffness: 150, damping: 20 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-8, 8]);

  function handleMove(event: React.MouseEvent<HTMLDivElement>) {
    if (!cardRef.current) return;
    const bounds = cardRef.current.getBoundingClientRect();
    x.set((event.clientX - bounds.left) / bounds.width - 0.5);
    y.set((event.clientY - bounds.top) / bounds.height - 0.5);
  }

  function resetTilt() {
    x.set(0);
    y.set(0);
  }

  return (
    <section className="hero" id="top">
      <div className="hero-grid-pattern" aria-hidden="true" />
      <div className="hero-glow hero-glow-one" aria-hidden="true" />
      <div className="hero-glow hero-glow-two" aria-hidden="true" />
      <div className="hero-inner">
        <div className="hero-copy">
          <motion.p
            className="hero-kicker"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <span className="status-dot" /> Available for interesting projects
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1 }}
          >
            Colin<br /><span className="hero-name-accent">Esperanza<span className="hero-period">.</span></span>
          </motion.h1>
          <motion.p
            className="hero-description"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22 }}
          >
            CS &amp; Engineering student at Santa Clara University.<br className="desktop-break" />
            Frontend developer <span className="inline-spark">✳</span> digital illustrator.
          </motion.p>
          <motion.div
            className="hero-cta"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.34 }}
          >
            <a className="button-primary" href="#projects">Explore projects <ArrowRight size={16} /></a>
            <a className="button-quiet" href="#illustration">View art gallery <ArrowDown size={15} /></a>
          </motion.div>
          <motion.div
            className="hero-socials"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55 }}
          >
            <span>Find me elsewhere</span>
            <a href="https://github.com/semiculine" aria-label="GitHub" target="_blank" rel="noreferrer"><Github size={16} /></a>
            <a href="https://linkedin.com/in/colinesperanza" aria-label="LinkedIn" target="_blank" rel="noreferrer"><Linkedin size={16} /></a>
          </motion.div>
        </div>

        <motion.div
          ref={cardRef}
          className="hero-showcase-wrap"
          onMouseMove={handleMove}
          onMouseLeave={resetTilt}
          style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.2, 0.75, 0.25, 1] }}
        >
          <div className="showcase-orbit orbit-one" aria-hidden="true" />
          <div className="showcase-orbit orbit-two" aria-hidden="true" />
          <div className="showcase-card">
            <div className="showcase-topline">
              <span><i /> <i /> <i /></span>
              <span className="mono">a little bit of everything</span>
              <span className="showcase-live"><i /> live</span>
            </div>
            <div className="showcase-content">
              <div className="showcase-code">
                <div className="code-label"><span>01</span> / making things</div>
                <pre><code><span className="code-purple">const</span> <span className="code-blue">colin</span> = {"{"}<br />{"  "}<span className="code-coral">builds</span>: <span className="code-green">"for people"</span>,<br />{"  "}<span className="code-coral">creates</span>: <span className="code-green">"for fun"</span>,<br />{"  "}<span className="code-coral">always</span>: <span className="code-green">"learning"</span><br />{"};"}</code></pre>
              </div>
              <div className="showcase-art">
                <img src={withBase("art/sky-study.svg")} alt="Colorful placeholder illustration of a sunset and clouds" />
                <span className="art-caption">a quiet afternoon <span>✳</span></span>
              </div>
            </div>
            <div className="showcase-bottom">
              <span className="mono">DESIGN <b>+</b> CODE <b>+</b> CURIOSITY</span>
              <span className="showcase-star">✳</span>
            </div>
          </div>
          <div className="floating-note note-top"><span className="note-icon">✳</span><span>code meets<br />creativity</span></div>
          <div className="floating-note note-bottom"><span className="note-dot" /><span>San Francisco Bay Area</span></div>
        </motion.div>
      </div>
      <a className="scroll-cue" href="#projects"><span>Scroll to explore</span><ArrowDown size={14} /></a>
    </section>
  );
}
