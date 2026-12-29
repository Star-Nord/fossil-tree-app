import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { ageText, label, period, screenWidth } from "./tree.js";
import { startEffects } from "./effects.js";
import "./effects.css";

const TreeCanvas = forwardRef(function TreeCanvas({ tree, selected, onSelect }, ref) {
  const canvasRef = useRef(null);
  const fxRef = useRef(null);
  const shown = useRef([]); // branches on screen, for the animations
  const view = useRef({ k: 1, x: 0, y: 0 });
  const api = useRef({});
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  useImperativeHandle(ref, () => ({
    flyTo: (node) => api.current.flyTo(node),
    zoom: (f) => api.current.zoom(f),
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let width = 0, height = 0, frame = 0, anim = 0;
    let labels = [];

    const draw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(render);
    };

    const sx = (x) => x * view.current.k + view.current.x;
    const sy = (y) => y * view.current.k + view.current.y;
    const visible = (n) => {
      const r = n.r * view.current.k * 1.2 + 40;
      const x = sx(n.cx), y = sy(n.cy);
      return x + r > 0 && x - r < width && y + r > 0 && y - r < height;
    };

    function text(str, x, y, size, maxWidth, color, italic) {
      ctx.font = `${italic ? "italic " : ""}600 ${size}px system-ui, sans-serif`;
      const w = ctx.measureText(str).width;
      if (w > maxWidth) size *= maxWidth / w;
      if (size < 8) return;
      ctx.font = `${italic ? "italic " : ""}600 ${size}px system-ui, sans-serif`;
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(str, x, y);
    }

    function branch(n) {
      const k = view.current.k;
      const x1 = sx(n.x), y1 = sy(n.y), x2 = sx(n.tx), y2 = sy(n.ty);
      const parentAngle = n.from ?? 0;
      const bend = n.len * k * 0.3;
      ctx.strokeStyle = "#c9a27e";
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(screenWidth(n, k), 0.8);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(x1 + Math.sin(parentAngle) * bend, y1 - Math.cos(parentAngle) * bend, x2, y2);
      ctx.stroke();
    }

    function drawBranches(n) {
      if (n.r * view.current.k < 1 || !visible(n)) return;
      branch(n);
      shown.current.push(n);
      n.children.forEach(drawBranches);
    }

    function drawNodes(n) {
      if (n.r * view.current.k < 1 || !visible(n)) return;
      // size on screen: the leaf radius, or the length of the branch
      const R = (n.children.length ? n.cr : n.lr) * view.current.k;
      if (R < 1 || n.virtual) return n.children.forEach(drawNodes);
      const chosen = selectedRef.current === n;
      const { color } = period(n.ageMya);

      if (!n.children.length) {
        const x = sx(n.lx), y = sy(n.ly);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(n.angle);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, R * 0.95);
        ctx.bezierCurveTo(-R * 1.2, R * 0.45, -R * 0.95, -R * 0.8, 0, -R);
        ctx.bezierCurveTo(R * 0.95, -R * 0.8, R * 1.2, R * 0.45, 0, R * 0.95);
        ctx.fill();
        if (chosen) {
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = Math.max(R * 0.07, 2);
          ctx.stroke();
        }
        ctx.restore();
        const [first, ...rest] = label(n).split(" ");
        const dark = "#101329";
        const big = Math.min(R * 0.24, 34);
        text(first, x, y - (rest.length ? big * 0.6 : 0), big, R * 1.6, dark, true);
        if (rest.length) text(rest.join(" "), x, y + big * 0.6, big, R * 1.6, dark, true);
        if (R > 90) text(ageText(n.ageMya), x, y + R * 0.42, Math.min(R * 0.1, 16), R * 1.4, dark);
        return;
      }

      n.children.forEach(drawNodes);
      const x = sx(n.tx), y = sy(n.ty);
      const w = screenWidth(n, view.current.k);
      const d = n.name ? Math.min(Math.max(w * 0.9, 3), 40) : Math.min(Math.max(w * 0.6, 2), 16);
      ctx.fillStyle = chosen ? "#fff" : n.name ? color : "#f2d9bd";
      ctx.beginPath();
      ctx.arc(x, y, d, 0, Math.PI * 2);
      ctx.fill();
      if (n.name && R > 60) labels.push({ name: n.name, x, y: y + d + 3, R });
    }

    // Biggest groups are named first; a name that would cover another one waits until you zoom in
    function drawLabels() {
      const taken = [];
      for (const { name, x, y, R } of labels.sort((a, b) => b.R - a.R)) {
        const size = Math.max(11, Math.min(R * 0.05, 22));
        ctx.font = `600 ${size}px system-ui, sans-serif`;
        const w = ctx.measureText(name).width + size, h = size * 1.6, left = x - w / 2;
        if (taken.some((t) => left < t.left + t.w && left + w > t.left && y < t.y + t.h && y + h > t.y)) continue;
        taken.push({ left, y, w, h });
        ctx.fillStyle = "rgba(16,19,41,.85)";
        ctx.beginPath();
        ctx.roundRect(left, y, w, h, size);
        ctx.fill();
        text(name, x, y + size * 0.8, size, w, "#fff");
      }
    }

    function render() {
      ctx.clearRect(0, 0, width, height);
      shown.current = [];
      drawBranches(tree.root);
      labels = [];
      drawNodes(tree.root);
      drawLabels();
    }

    // Where a node should end up on screen when we fly to it
    const target = (node) => {
      const { minX, maxX, minY, maxY } = node.box;
      const top = width > 640 ? 80 : 110, bottom = 80;
      const k = 0.9 * Math.min(width / (maxX - minX), (height - top - bottom) / (maxY - minY));
      return { k, x: width / 2 - node.cx * k, y: (height + top - bottom) / 2 - node.cy * k };
    };

    function flyTo(node) {
      cancelAnimationFrame(anim);
      const from = { ...view.current };
      const to = target(node);
      const start = performance.now();
      const step = (now) => {
        const t = Math.min((now - start) / 1100, 1);
        const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        const k = from.k * Math.pow(to.k / from.k, e);
        const px = node.cx * from.k + from.x, py = node.cy * from.k + from.y;
        const qx = node.cx * to.k + to.x, qy = node.cy * to.k + to.y;
        view.current = { k, x: px + (qx - px) * e - node.cx * k, y: py + (qy - py) * e - node.cy * k };
        render();
        if (t < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    }

    function zoomAt(factor, px = width / 2, py = height / 2) {
      cancelAnimationFrame(anim);
      const v = view.current;
      const home = target(tree.root).k;
      const k = Math.min(Math.max(v.k * factor, home * 0.5), Math.max(home * 5000, 400));
      const f = k / v.k;
      view.current = { k, x: px - (px - v.x) * f, y: py - (py - v.y) * f };
      draw();
    }
    api.current = { flyTo, zoom: (f) => zoomAt(f) };

    function hit(px, py) {
      let found = null;
      const walk = (n) => {
        if (n.r * view.current.k < 4 || !visible(n)) return;
        const leaf = !n.children.length;
        const R = leaf ? n.lr * view.current.k : screenWidth(n, view.current.k);
        const x = sx(leaf ? n.lx : n.tx), y = sy(leaf ? n.ly : n.ty);
        if (!n.virtual && Math.hypot(px - x, py - y) <= (leaf ? R : Math.min(Math.max(R, 12), 40))) found = n;
        n.children.forEach(walk);
      };
      walk(tree.root);
      return found;
    }

    // Mouse and touch: drag to move, wheel or pinch to zoom, click to select
    const pointers = new Map();
    let moved = 0;
    const pos = (e) => {
      const b = canvas.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const down = (e) => {
      canvas.setPointerCapture(e.pointerId);
      cancelAnimationFrame(anim);
      if (!pointers.size) moved = 0;
      pointers.set(e.pointerId, pos(e));
    };
    const move = (e) => {
      const p = pos(e);
      const old = pointers.get(e.pointerId);
      if (!old) {
        canvas.style.cursor = hit(p.x, p.y) ? "pointer" : "grab";
        return;
      }
      if (pointers.size === 2) {
        const other = [...pointers].find(([id]) => id !== e.pointerId)[1];
        const before = Math.hypot(old.x - other.x, old.y - other.y);
        const after = Math.hypot(p.x - other.x, p.y - other.y);
        if (before) zoomAt(after / before, (p.x + other.x) / 2, (p.y + other.y) / 2);
        moved += 10;
      } else {
        view.current.x += p.x - old.x;
        view.current.y += p.y - old.y;
        moved += Math.hypot(p.x - old.x, p.y - old.y);
        draw();
      }
      pointers.set(e.pointerId, p);
    };
    const up = (e) => {
      pointers.delete(e.pointerId);
      if (e.type === "pointerup" && moved < 6) {
        const p = pos(e);
        const node = hit(p.x, p.y);
        onSelect(node);
        if (node) flyTo(node);
        else draw();
      }
    };
    const wheel = (e) => {
      e.preventDefault();
      const p = pos(e);
      zoomAt(Math.exp(-e.deltaY * 0.003), p.x, p.y);
    };
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const first = !width;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (first) view.current = target(tree.root);
      render();
    };

    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("resize", resize);
    resize();
    api.current.redraw = draw;

    const stopEffects = startEffects(fxRef.current, { tree, view, selected: selectedRef, shown });

    return () => {
      stopEffects();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(anim);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("wheel", wheel);
      window.removeEventListener("resize", resize);
    };
  }, [tree, onSelect]);

  useEffect(() => api.current.redraw?.(), [selected]);

  return (
    <>
      <canvas ref={canvasRef} aria-label="Zoomable fossil family tree. Use the search box to find a species." />
      <canvas ref={fxRef} className="fx" aria-hidden="true" />
    </>
  );
});

export default TreeCanvas;
