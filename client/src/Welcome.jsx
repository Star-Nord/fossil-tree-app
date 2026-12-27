import { useEffect, useMemo, useRef } from "react";
import { period } from "./tree.js";
import "./welcome.css";

const FEATURES = [
  ["🔭", "Deep zoom", "Start with the whole family, then dive in until a single species fills your screen."],
  ["🛰️", "Instant search", "Type a name and fly straight to its leaf."],
  ["🧬", "Family lines", "Click any species to trace the groups it belongs to."],
];

const ERAS = [
  [166, "166 – 145 million years ago", "Early members of the tyrannosaur family appear."],
  [120, "145 – 100.5 million years ago", "The family spreads and takes on new shapes, including feathered Yutyrannus."],
  [80, "100.5 – 66 million years ago", "Giants such as Tyrannosaurus rex rule as top predators."],
];

// Glowing dots that drift and join up when they are close
function useStarfield(ref) {
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots = [], w = 0, h = 0, frame;
    const resize = () => {
      w = canvas.width = canvas.clientWidth;
      h = canvas.height = canvas.clientHeight;
      dots = Array.from({ length: Math.min(90, Math.round(w / 14)) }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
      }));
      if (still) draw();
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      dots.forEach((a, i) => {
        a.x = (a.x + a.vx + w) % w;
        a.y = (a.y + a.vy + h) % h;
        ctx.fillStyle = "#8ff3ea";
        ctx.fillRect(a.x, a.y, 2, 2);
        for (let j = i + 1; j < dots.length; j++) {
          const d = Math.hypot(a.x - dots[j].x, a.y - dots[j].y);
          if (d > 120) continue;
          ctx.strokeStyle = `rgba(155,123,255,${1 - d / 120})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(dots[j].x, dots[j].y);
          ctx.stroke();
        }
      });
      if (!still) frame = requestAnimationFrame(draw);
    };
    window.addEventListener("resize", resize);
    resize();
    if (!still) draw();
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); };
  }, [ref]);
}

export default function Welcome({ taxa, onEnter }) {
  const page = useRef(null);
  const stars = useRef(null);
  useStarfield(stars);

  // Sections slide in as you scroll down to them
  useEffect(() => {
    const seen = new IntersectionObserver(
      (items) => items.forEach((i) => i.isIntersecting && i.target.classList.add("show")),
      { root: page.current, threshold: 0.15 },
    );
    page.current.querySelectorAll(".reveal").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);

  const species = useMemo(() => taxa.filter((t) => t.rank === "species").map((t) => t.name), [taxa]);
  const jump = (id) => page.current.querySelector(id).scrollIntoView({ behavior: "smooth" });

  return (
    <div className="welcome" ref={page}>
      <section className="hero">
        <canvas ref={stars} aria-hidden="true" />
        <div className="grid-floor" aria-hidden="true" />
        <div className="orbits" aria-hidden="true"><i /><i /><i /></div>
        <div className="hero-text">
          <p className="kicker">Welcome to Tyrant Tree</p>
          <h1>Where ancient giants meet the future</h1>
          <p className="sub">Travel 166 million years through the tyrannosaur family, one glowing branch at a time.</p>
          <button className="cta" onClick={onEnter}>Explore the tree →</button>
          <button className="ghost" onClick={() => jump("#about")}>About us</button>
        </div>
        <button className="scroll" onClick={() => jump("#discover")} aria-label="Scroll down"><span /></button>
      </section>

      <div className="marquee" aria-hidden="true">
        <div>{[0, 1].map((n) => <span key={n}>{species.map((s) => `${s}  ✦  `).join("")}</span>)}</div>
      </div>

      <section id="discover" className="block">
        <h2 className="reveal">What you can do</h2>
        <div className="cards">
          {FEATURES.map(([icon, title, body], i) => (
            <article key={title} className="card reveal" style={{ transitionDelay: `${i * 0.15}s` }}>
              <span className="icon">{icon}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="block">
        <h2 className="reveal">Journey through time</h2>
        <ol className="timeline">
          {ERAS.map(([age, when, body]) => (
            <li key={age} className="reveal" style={{ "--c": period(age).color }}>
              <h3>{period(age).name}</h3>
              <small>{when}</small>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="about" className="block">
        <div className="about reveal">
          <h2>About us</h2>
          <p>We are a student team who think fossils deserve better than a long list. Tyrant Tree turns the tyrannosaur family into a living map you can wander through.</p>
          <p>Built as our Web Apps group project with MongoDB, Express, React and Node.js.</p>
          <button className="cta" onClick={onEnter}>Start exploring →</button>
        </div>
      </section>

      <footer>
        <div className="beam" aria-hidden="true" />
        <div className="cols">
          <div>
            <h3>Tyrant<span>Tree</span></h3>
            <p>Explore the family of the tyrant lizards.</p>
          </div>
          <div>
            <h4>Visit</h4>
            <button onClick={onEnter}>The tree</button>
            <button onClick={() => jump("#discover")}>Features</button>
            <button onClick={() => jump("#about")}>About us</button>
          </div>
          <div>
            <h4>Learn more</h4>
            <a href="https://en.wikipedia.org/wiki/Tyrannosauroidea" target="_blank" rel="noreferrer">Wikipedia</a>
            <a href="https://paleobiodb.org" target="_blank" rel="noreferrer">Paleobiology Database</a>
          </div>
        </div>
        <p className="copy">© 2026 Tyrant Tree · Web Apps group project</p>
        <button className="top" onClick={() => page.current.scrollTo({ top: 0, behavior: "smooth" })}>↑ Back to top</button>
      </footer>
    </div>
  );
}
