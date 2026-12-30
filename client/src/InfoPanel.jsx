import { useEffect, useState } from "react";
import { ageText, label, period } from "./tree.js";

export default function InfoPanel({ node, onGo, onClose }) {
  const [wiki, setWiki] = useState(null);

  // Picture and short description come from Wikipedia
  useEffect(() => {
    setWiki(null);
    if (!node.wikiUrl) return;
    let cancelled = false;
    const title = node.wikiUrl.split("/wiki/")[1];
    fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => !cancelled && setWiki(data))
      .catch(() => {});
    return () => { cancelled = true; };
  }, [node]);

  const lineage = [];
  for (let n = node.parentNode; n; n = n.parentNode) if (n.name) lineage.unshift(n);

  return (
    <aside className="panel">
      <button className="close" onClick={onClose} aria-label="Close">×</button>
      <span className="tag" style={{ background: period(node.ageMya).color }}>{period(node.ageMya).name}</span>
      <h2>{label(node)}</h2>
      <p className="meta">
        {node.rank === "node" ? "Branching point" : node.rank} · {ageText(node.ageMya)}
        {node.children.length > 0 && ` · ${node.leaves} tips`}
      </p>
      {wiki?.thumbnail && <img src={wiki.thumbnail.source} alt={label(node)} />}
      {wiki?.extract && <p>{wiki.extract}</p>}
      {node.wikiUrl && <a href={node.wikiUrl} target="_blank" rel="noreferrer">Read on Wikipedia →</a>}
      {lineage.length > 0 && (
        <>
          <h3>Family line</h3>
          <div className="lineage">
            {lineage.map((n) => <button key={n.id} onClick={() => onGo(n)}>{n.name}</button>)}
          </div>
        </>
      )}
    </aside>
  );
}
