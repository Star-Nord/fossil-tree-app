// The animations on the tree. They are drawn on a see-through canvas on top of the tree,
// so the tree itself does not have to be redrawn 60 times a second.
import { period, screenWidth } from "./tree.js";

export function startEffects(canvas, { tree, view, selected, shown }) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const ctx = canvas.getContext("2d");
  let frame, width = 0, height = 0, last = null, picked = 0, path = [];

  // which branch each branch grows from (including the hidden forks)
  const under = new Map();
  (function walk(n) {
    n.children.forEach((c) => { under.set(c, n); walk(c); });
  })(tree.root);

  // a soft glowing dot for each colour, made once and reused
  const sprites = new Map();
  const glow = (color) => {
    if (!sprites.has(color)) {
      const s = document.createElement("canvas");
      s.width = s.height = 64;
      const c = s.getContext("2d");
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.2, color);
      g.addColorStop(1, color + "00");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
      sprites.set(color, s);
    }
    return sprites.get(color);
  };
  const dot = (color, x, y, r, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.drawImage(glow(color), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  };

  const sx = (x) => x * view.current.k + view.current.x;
  const sy = (y) => y * view.current.k + view.current.y;
  // the same curve the branch is drawn with
  const curve = (n) => {
    const bend = n.len * 0.3, from = n.from ?? 0;
    return [sx(n.x), sy(n.y), sx(n.x + Math.sin(from) * bend), sy(n.y - Math.cos(from) * bend), sx(n.tx), sy(n.ty)];
  };
  const along = ([ax, ay, bx, by, cx, cy], t) => [
    (1 - t) ** 2 * ax + 2 * (1 - t) * t * bx + t * t * cx,
    (1 - t) ** 2 * ay + 2 * (1 - t) * t * by + t * t * cy,
  ];

  const fireflies = Array.from({ length: 45 }, () => ({
    x: Math.random(), y: Math.random(), speed: 0.008 + Math.random() * 0.018,
    size: 3 + Math.random() * 6, phase: Math.random() * 7,
  }));

  function drawFireflies(time) {
    fireflies.forEach((f, i) => {
      const x = f.x * width + Math.sin(time * 0.4 + f.phase) * 30;
      const y = ((((f.y - time * f.speed) % 1) + 1) % 1) * height;
      dot(i % 3 ? "#8ff3ea" : "#ffc857", x, y, f.size, 0.25 + 0.25 * Math.sin(time * 2 + f.phase));
    });
  }

  // sparks of energy running up the branches, and leaves that breathe
  function drawLife(time) {
    const k = view.current.k;
    const list = shown.current.filter((n) => n.len * k > 14 || (!n.children.length && n.lr * k > 4));
    const step = Math.max(1, Math.ceil(list.length / 220));
    for (let i = 0; i < list.length; i += step) {
      const n = list[i];
      const seed = (Math.abs(n.tx * 7.31 + n.ty * 3.17) % 10) / 10;
      const t = (time * 0.45 + seed) % 1;
      const [x, y] = along(curve(n), t);
      dot("#ffe3a3", x, y, Math.min(Math.max(screenWidth(n, k), 4), 14), Math.sin(Math.PI * t));
      if (!n.children.length && n.lr * k > 4) {
        const beat = (Math.sin(time * 2 + seed * 7) + 1) / 2;
        ctx.strokeStyle = period(n.ageMya).color;
        ctx.globalAlpha = 0.6 * (1 - beat);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx(n.lx), sy(n.ly), n.lr * k * (1.05 + beat * 0.35), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  // a river of light from the bottom of the tree to the chosen creature
  function drawPath(time, age, color) {
    const grown = Math.min(age / 1.2, 1) * path.length;
    ctx.lineCap = "round";
    path.forEach((n, i) => {
      if (i >= grown) return;
      const [ax, ay, bx, by, cx, cy] = curve(n);
      if (Math.max(ax, cx) < 0 || Math.min(ax, cx) > width || Math.max(ay, cy) < 0 || Math.min(ay, cy) > height) return;
      const w = Math.min(Math.max(screenWidth(n, view.current.k), 2), 40);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(bx, by, cx, cy);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = w * 1.9;
      ctx.stroke();
      ctx.strokeStyle = "#fff";
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = Math.max(w * 0.22, 1.5);
      ctx.setLineDash([10, 16]);
      ctx.lineDashOffset = -time * 60;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    });
  }

  // spinning rings, orbiting sparks and a burst around the chosen creature
  function drawChosen(n, time, age, color) {
    const k = view.current.k;
    const leaf = !n.children.length;
    const x = sx(leaf ? n.lx : n.tx), y = sy(leaf ? n.ly : n.ty);
    const r = leaf ? Math.max(n.lr * k, 10) : Math.min(Math.max(screenWidth(n, k), 12), 44);
    const pop = Math.min(age / 0.5, 1);

    dot(color, x, y, r * 2.2, 0.18 + 0.08 * Math.sin(time * 3));
    [[1.25, 1.4, color], [1.45, -0.9, "#ffc857"], [1.68, 0.6, "#8ff3ea"]].forEach(([size, speed, c]) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = 2.5;
      for (let part = 0; part < 3; part++) {
        const from = time * speed + (part * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(x, y, r * size * pop + 4, from, from + 1.2);
        ctx.stroke();
      }
    });
    for (let i = 0; i < 8; i++) {
      const a = time * 1.1 + (i * Math.PI) / 4;
      const d = r * (1.55 + 0.15 * Math.sin(time * 3 + i)) + 6;
      dot(color, x + Math.cos(a) * d, y + Math.sin(a) * d, Math.min(6 + r * 0.04, 14));
    }
    // the burst goes off as the camera arrives, then a gentle ripple repeats
    const burst = age - 0.9;
    if (burst < 0) return;
    for (let i = 0; i < 3; i++) {
      const t = burst < 2 ? burst - i * 0.18 : ((burst + i * 0.8) % 2.4);
      if (t < 0 || t > 1.4) continue;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 1 - t / 1.4;
      ctx.lineWidth = 4 * (1 - t / 1.4) + 1;
      ctx.beginPath();
      ctx.arc(x, y, r * (1 + t * 1.3) + t * 40, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (burst < 1.6) {
      const out = 1 - (1 - burst / 1.6) ** 3;
      for (let i = 0; i < 56; i++) {
        const a = i * 2.4;
        const d = r + out * (60 + ((i * 37) % 160));
        dot(i % 4 ? color : "#ffc857", x + Math.cos(a) * d, y + Math.sin(a) * d + out * out * 40, 4 + (i % 5) * 2, 1 - burst / 1.6);
      }
    }
  }

  function loop(now) {
    frame = requestAnimationFrame(loop);
    const dpr = window.devicePixelRatio || 1;
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const time = now / 1000;
    const node = selected.current;
    if (node !== last) {
      last = node;
      picked = time;
      path = [];
      for (let n = node; n; n = under.get(n)) path.unshift(n);
    }
    ctx.globalCompositeOperation = "lighter";
    drawFireflies(time);
    drawLife(time);
    if (node) {
      const { color } = period(node.ageMya);
      drawPath(time, time - picked, color);
      drawChosen(node, time, time - picked, color);
    }
    ctx.globalCompositeOperation = "source-over";
  }
  frame = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(frame);
}
