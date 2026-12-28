import sample from "./data/fossil_database.json";

// Uses the backend if VITE_API_URL is set in client/.env, otherwise the example file.
export async function loadTaxa() {
  const url = import.meta.env.VITE_API_URL;
  if (!url) return { taxa: sample, source: "Example data" };
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const taxa = await res.json();
    if (!taxa.length) throw new Error("empty database");
    return { taxa, source: "Live database" };
  } catch (err) {
    console.warn("API not reachable, using example data:", err.message);
    return { taxa: sample, source: "Example data (server not reachable)" };
  }
}
