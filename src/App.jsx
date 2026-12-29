import { useCallback, useEffect, useRef, useState } from "react";
import TreeCanvas from "./TreeCanvas.jsx";
import InfoPanel from "./InfoPanel.jsx";
import CreatureArt from "./CreatureArt.jsx";
import Welcome from "./Welcome.jsx";
import { loadTaxa } from "./data.js";
import { buildTree, period, PERIODS } from "./tree.js";

const PLACES = ["Tyrannosaurus rex", "Triceratops", "Stegosaurus", "Velociraptor", "Brachiosaurus", "Aves"];

export default function App() {
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");
  const canvas = useRef(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    loadTaxa().then(({ taxa, source }) => setData({ taxa, tree: buildTree(taxa), source }));
  }, []);

  const select = useCallback((node) => setSelected(node), []);

  if (!data) return <p className="loading">Digging up fossils…</p>;
  const { taxa, tree, source } = data;
  if (!entered) return <Welcome taxa={taxa} onEnter={() => setEntered(true)} />;

  const go = (node) => {
    setSelected(node);
    setQuery("");
    canvas.current.flyTo(node);
  };
  const q = query.trim().toLowerCase();
  const results = q ? tree.nodes.filter((n) => n.name?.toLowerCase().includes(q)).slice(0, 8) : [];
  const places = PLACES.map((name) => tree.nodes.find((n) => n.name === name)).filter(Boolean);
  // the key only lists periods that appear in the data
  const present = new Set(tree.nodes.map((n) => period(n.ageMya).name));
  const key = [...PERIODS].reverse().map(([age]) => period(age)).concat(period(null)).filter((p) => present.has(p.name));
  const home = () => {
    setSelected(null);
    canvas.current.flyTo(tree.root);
  };

  return (
    <main>
      {selected && <CreatureArt key={`art-${selected.id}`} node={selected} />}
      <TreeCanvas ref={canvas} tree={tree} selected={selected} onSelect={select} />

      <header>
        <button className="brand" onClick={home}>Tyrant<span>Tree</span></button>
        <button className="back" onClick={() => { setSelected(null); setEntered(false); }}>← Welcome</button>
        <form className="search" onSubmit={(e) => { e.preventDefault(); if (results[0]) go(results[0]); }}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a species or group…" aria-label="Search" />
          {q && (
            <ul>
              {results.map((n) => (
                <li key={n.id}><button type="button" onClick={() => go(n)}>{n.name}<small>{n.rank}</small></button></li>
              ))}
              {!results.length && <li className="none">Nothing found</li>}
            </ul>
          )}
        </form>
        <nav>{places.map((n) => <button key={n.id} onClick={() => go(n)}>{n.name}</button>)}</nav>
      </header>

      <div className="legend">
        {key.map((p) => (
          <span key={p.name}><i style={{ background: p.color }} />{p.name}</span>
        ))}
        <small>{source} · scroll or pinch to zoom, drag to move</small>
      </div>

      <div className="controls">
        <button onClick={() => canvas.current.zoom(1.6)} aria-label="Zoom in">+</button>
        <button onClick={() => canvas.current.zoom(1 / 1.6)} aria-label="Zoom out">−</button>
        <button onClick={home} aria-label="Show whole tree">⌂</button>
      </div>

      {selected && <InfoPanel key={selected.id} node={selected} onGo={go} onClose={() => setSelected(null)} />}
    </main>
  );
}
