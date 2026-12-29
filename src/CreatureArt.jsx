// A little line drawing behind the tree that sketches itself when you pick a creature.
// The drawing shows the general kind of dinosaur, not the exact species.
import { period } from "./tree.js";
import "./creature.css";

const ART = {
  bird: {
    title: "Bird",
    lines: [
      "M62 112 Q88 84 116 100 Q138 118 176 118 Q196 58 290 36 Q268 66 262 82 Q284 80 300 72 Q282 104 252 118 L250 130 Q304 140 356 130 Q324 156 262 160 Q216 196 158 180 Q112 166 108 128 Q92 116 62 112 Z",
      "M176 118 Q214 146 252 118",
      "M182 182 L176 224 L158 232 M176 224 L192 232",
      "M222 180 L228 224 L212 232 M228 224 L246 230",
    ],
    eye: [106, 106],
  },
  theropod: {
    title: "Meat-eating dinosaur (theropod)",
    lines: [
      "M40 86 Q48 58 90 56 Q122 58 132 82 Q162 100 204 102 Q280 100 376 70 Q308 126 248 140 Q240 156 226 164 L232 196 L214 226 L230 232 L196 232 L206 196 L188 166 Q164 168 148 154 Q128 140 116 116 L90 112 L52 108 L84 100 L40 86 Z",
      "M146 142 L124 160 L112 156 M124 160 L122 170",
      "M208 162 L190 194 L202 224 L188 232 L220 232",
      "M56 92 L62 99 L69 94 L76 101 L83 96",
    ],
    eye: [92, 74],
  },
  sauropod: {
    title: "Long-necked dinosaur (sauropod)",
    lines: [
      "M46 46 Q54 28 76 34 Q92 40 96 56 Q112 108 146 128 Q186 108 232 124 Q276 138 300 164 Q336 188 384 186 Q332 208 288 186 L282 232 L258 232 L256 196 Q230 204 204 202 L200 232 L176 232 L174 194 Q132 184 118 150 Q94 116 78 66 Q60 68 46 60 Z",
      "M160 198 L156 232 L140 232 L142 184",
      "M258 196 L242 232 L228 232 L236 196",
    ],
    eye: [66, 44],
  },
  horned: {
    title: "Horned dinosaur (ceratopsian)",
    lines: [
      "M34 160 L62 136 L50 108 L88 124 L96 66 L108 122 Q116 72 152 64 Q180 70 172 130 Q212 104 262 112 Q312 122 336 158 Q356 180 384 184 Q350 196 322 184 L316 228 L288 228 L286 196 Q250 208 204 200 L200 228 L172 228 L168 192 Q128 188 108 170 L70 176 L52 186 Z",
      "M172 130 Q154 152 128 142",
      "M126 80 Q146 74 158 88",
    ],
    eye: [96, 140],
  },
  plated: {
    title: "Armoured dinosaur (thyreophoran)",
    lines: [
      "M36 176 Q46 160 68 162 Q92 158 108 148 Q150 104 214 108 Q270 116 308 160 Q340 178 376 168 Q342 198 290 190 L286 228 L264 228 L258 194 Q214 204 162 196 L156 228 L134 228 L130 188 Q100 180 84 182 L44 190 Z",
      "M112 144 L108 108 L138 124 M138 124 L148 76 L176 110 M176 110 L204 58 L228 110 M228 110 L260 82 L266 132 M266 132 L298 118 L298 150",
      "M350 176 L362 140 M366 172 L392 148",
    ],
    eye: [62, 172],
  },
  duckbill: {
    title: "Plant-eating dinosaur (ornithischian)",
    lines: [
      "M36 100 Q44 84 70 82 L90 72 L128 40 L112 76 Q124 86 130 102 Q146 122 176 118 Q236 94 290 122 Q334 138 386 132 Q332 164 276 166 Q268 178 256 182 L262 208 L250 228 L268 232 L230 232 L236 204 L218 184 Q188 188 164 176 Q130 160 110 122 Q92 112 66 116 L34 112 Z",
      "M160 172 L150 206 L156 230 M170 176 L164 206",
      "M224 184 L208 212 L214 230 L196 232",
    ],
    eye: [86, 90],
  },
};

// Work out which kind of drawing fits, from the groups the creature belongs to
function kindOf(node) {
  const groups = new Set();
  for (let n = node; n; n = n.parentNode) groups.add(n.name);
  const has = (...names) => names.some((name) => groups.has(name));
  if (has("Aves", "Avialae")) return "bird";
  if (has("Theropoda")) return "theropod";
  if (has("Sauropodomorpha", "Sauropoda")) return "sauropod";
  if (has("Ceratopsia")) return "horned";
  if (has("Thyreophora", "Stegosauria", "Ankylosauria")) return "plated";
  if (has("Ornithischia")) return "duckbill";
  return "theropod";
}

export default function CreatureArt({ node }) {
  const art = ART[kindOf(node)];
  return (
    <figure className="creature" style={{ "--c": period(node.ageMya).color }}>
      <svg viewBox="0 0 420 260" aria-hidden="true">
        <g className="body">
          {art.lines.map((d, i) => (
            <path key={d} d={d} pathLength="1" className={i ? "detail" : "outline"} />
          ))}
          <circle className="eye" cx={art.eye[0]} cy={art.eye[1]} r="5" />
        </g>
        <path className="ground" d="M20 240 H400" pathLength="1" />
      </svg>
      <figcaption>{art.title}</figcaption>
    </figure>
  );
}
