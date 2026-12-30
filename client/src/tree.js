// Turns the flat list of taxa into a tree and gives every node a position.

export function buildTree(taxa) {
  const byId = new Map(taxa.map((t) => [t.id, { ...t, children: [] }]));
  const root = [...byId.values()].find((n) => !n.parent);
  for (const node of byId.values()) {
    if (node === root) continue;
    let parent = byId.get(node.parent);
    if (!parent) {
      // e.g. the example data says Pantyrannosauria's parent is "theropoda", which isn't listed
      console.warn(`${node.id}: parent "${node.parent}" not found, attached to the root`);
      parent = root;
    }
    node.parentNode = parent;
    parent.children.push(node);
  }
  countTips(root);
  splitCrowds(root);
  measure(root);
  place(root, 0, 0, 0, 1);
  bound(root);
  slimDown([...byId.values()].find((n) => n.name === "Theropoda"));
  // only what is connected to the root can be searched and visited
  const nodes = [];
  (function collect(n) {
    if (!n.virtual) nodes.push(n);
    n.children.forEach(collect);
  })(root);
  return { root, nodes };
}

function countTips(node) {
  node.children.forEach(countTips);
  node.leaves = node.children.reduce((s, c) => s + c.leaves, 0) || 1;
}

// A group with many direct children is drawn as a series of two-way forks. The extra
// forks are only for drawing: they are not real taxa and don't appear in search.
function splitCrowds(node) {
  if (node.children.length > 2) {
    const halves = [[], []];
    const weight = [0, 0];
    for (const kid of [...node.children].sort((a, b) => b.leaves - a.leaves)) {
      const i = weight[0] <= weight[1] ? 0 : 1;
      halves[i].push(kid);
      weight[i] += kid.leaves;
    }
    node.children = halves.map((kids, i) =>
      kids.length === 1 ? kids[0] : { virtual: true, ageMya: node.ageMya, children: kids, leaves: weight[i] });
  }
  node.children.forEach(splitCrowds);
}

// Layout rule that stops branches running into each other: everything above a branch tip
// fits in a circle (centre `c` along the branch, radius `cr`), and the two branches of a
// fork are given separate wedges wide enough for their circles.
const LEAF = 1;
// A small side branch is enlarged to at least this share of its big sister, so it can be
// seen without zooming in very far.
const MIN_SHARE = 0.6;

// Bottom-up: work out the size of each circle and where the children go
function measure(node) {
  node.children.forEach(measure);
  if (!node.children.length) {
    Object.assign(node, { c: 0.8 * LEAF, cr: 1.15 * LEAF });
    return;
  }
  const [big, small] = [...node.children].sort((a, b) => b.cr - a.cr);
  // `boost` enlarges everything on a branch by the same amount
  big.boost = 1;
  if (small) small.boost = Math.max(1, (MIN_SHARE * big.cr) / small.cr);
  const bigR = big.cr, smallR = small ? small.cr * small.boost : 0;
  if (!small) {
    big.turn = 0.2;
    big.dist = bigR * 1.1 + LEAF;
  } else {
    // share the opening between the two according to their size
    const open = 1.36;
    const wide = Math.min(1.15, Math.max(0.68, (open * bigR) / (bigR + smallR)));
    const narrow = Math.max(0.3, open - wide);
    big.turn = Math.min(0.35, narrow * 0.6); // the bigger branch carries on almost straight
    small.turn = big.turn - wide - narrow;
    big.dist = (bigR * 1.05) / Math.sin(wide);
    small.dist = (smallR * 1.05) / Math.sin(narrow);
    // lean the first fork over, so Theropoda is clearly its own branch off the trunk
    if (node.name === "Dinosauria") {
      big.turn += 0.4;
      small.turn += 0.4;
    }
  }
  // smallest circle, centred on this branch's line, that holds all the children
  const circles = node.children.map((k) => ({ x: k.dist * Math.sin(k.turn), y: k.dist * Math.cos(k.turn), r: k.cr * k.boost }));
  const radius = (c) => Math.max(Math.abs(c), ...circles.map((o) => Math.hypot(o.x, o.y - c) + o.r));
  let low = 0, high = Math.max(...circles.map((o) => o.y + o.r));
  for (let i = 0; i < 40; i++) {
    const a = low + (high - low) / 3, b = high - (high - low) / 3;
    if (radius(a) < radius(b)) high = b;
    else low = a;
  }
  node.c = low;
  node.cr = radius(low);
}

// Top-down: turn those measurements into positions. (x, y) is where the branch starts.
function place(node, x, y, angle, side, scale = 1) {
  const leaf = !node.children.length;
  // the branch stops short of its circle's centre by `c`
  // `scale` includes this branch's own boost; its distance was measured in the parent's size
  const len = node.dist ? node.dist * (scale / node.boost) - node.c * scale : node.cr * 0.3;
  Object.assign(node, { x, y, angle, len, tx: x + Math.sin(angle) * len, ty: y - Math.cos(angle) * len });
  const kids = [...node.children].sort((a, b) => b.cr * b.boost - a.cr * a.boost);
  node.cr *= scale;
  node.width = 0.09 * Math.pow(node.cr, 0.9);
  if (leaf) {
    node.lr = LEAF * scale;
    node.lx = node.tx + Math.sin(angle) * node.c * scale;
    node.ly = node.ty - Math.cos(angle) * node.c * scale;
    return;
  }
  kids.forEach((kid, i) => {
    kid.from = angle;
    // swap sides at each level so the tree grows upwards instead of curling round
    place(kid, node.tx, node.ty, angle + kid.turn * side, i === 0 ? -side : side, scale * kid.boost);
  });
}

// The box around each branch and everything on it (used for zooming and culling)
function bound(node) {
  node.children.forEach(bound);
  const around = (x, y, r) => ({ minX: x - r, maxX: x + r, minY: y - r, maxY: y + r });
  const boxes = node.children.length
    ? [around(node.x, node.y, 0), around(node.tx, node.ty, node.width), ...node.children.map((c) => c.box)]
    : [around(node.x, node.y, 0), around(node.lx, node.ly, node.lr * 1.15)];
  const minX = Math.min(...boxes.map((b) => b.minX)), maxX = Math.max(...boxes.map((b) => b.maxX));
  const minY = Math.min(...boxes.map((b) => b.minY)), maxY = Math.max(...boxes.map((b) => b.maxY));
  Object.assign(node, { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, r: Math.hypot(maxX - minX, maxY - minY) / 2, box: { minX, maxX, minY, maxY } });
}

// Thickness on screen. The theropod branch stays slim however far you zoom in, and the
// bottom trunk is limited too, so neither can hide the branches beside them.
export const screenWidth = (n, k) =>
  n.slim ? Math.min(n.width * k, 8) : n.name === "Dinosauria" ? Math.min(n.width * k, 18) : n.width * k;

// Marks Theropoda and every piece that carries on along the same branch
function slimDown(start) {
  for (let n = start; n?.children.length; n = [...n.children].sort((a, b) => b.cr - a.cr)[0]) n.slim = true;
}

export const label = (n) => n.name || "Common ancestor";

// Geological periods, youngest first: [starts (million years ago), name, colour]
export const PERIODS = [
  [0, "Quaternary", "#f4e285"],
  [2.58, "Neogene", "#8bd450"],
  [23.03, "Paleogene", "#ff9f45"],
  [66, "Late Cretaceous", "#ff6b6b"],
  [100.5, "Early Cretaceous", "#9b7bff"],
  [145, "Jurassic", "#2ec4b6"],
  [201.4, "Triassic", "#4ea8ff"],
  [251.9, "Before the Triassic", "#e58bd0"],
];

export function period(age) {
  if (age == null) return { name: "Age unknown", color: "#a9adc4" };
  // an age exactly on a boundary of 66 belongs to the older period
  const [, name, color] = PERIODS.findLast(([start]) => age >= start) ?? PERIODS[0];
  return { name, color };
}

export const ageText = (age) => (age == null ? "Age unknown" : `${age} million years ago`);
