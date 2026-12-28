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
  grow(root, 0, 0, 100, 0, 1);
  bound(root);
  return { root, nodes: [...byId.values()] };
}

export const SHAPE = { bigLen: 0.84, smallLen: 0.5, bigTurn: 0.3, smallTurn: 1.05, leaf: 0.5 };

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

// Each node is a branch from (x, y) to its tip (tx, ty). Children sprout from the tip:
// the bigger one carries on almost straight, the smaller one leans out to the side.
function grow(node, x, y, length, angle, side) {
  const leaf = !node.children.length;
  const len = leaf ? length * 0.5 : length;
  Object.assign(node, { x, y, angle, len, tx: x + Math.sin(angle) * len, ty: y - Math.cos(angle) * len });
  if (leaf) {
    node.lr = length * SHAPE.leaf;
    node.lx = node.tx + Math.sin(angle) * node.lr * 0.8;
    node.ly = node.ty - Math.cos(angle) * node.lr * 0.8;
    return;
  }
  const kids = [...node.children].sort((a, b) => b.leaves - a.leaves || b.ageMya - a.ageMya);
  kids.forEach((kid, i) => {
    const big = i === 0;
    let turn = (big ? SHAPE.bigTurn : -SHAPE.smallTurn) * side;
    if (kids.length === 1) turn = 0.2 * side;
    kid.from = angle;
    // swap sides at each level so the tree grows upwards instead of curling round
    grow(kid, node.tx, node.ty, length * (big ? SHAPE.bigLen : SHAPE.smallLen), angle + turn, big ? -side : side);
  });
}

// The box around each branch and everything on it (used for zooming and culling)
function bound(node) {
  node.children.forEach(bound);
  const around = (x, y, r) => ({ minX: x - r, maxX: x + r, minY: y - r, maxY: y + r });
  const boxes = node.children.length
    ? [around(node.x, node.y, 0), around(node.tx, node.ty, node.len * 0.1), ...node.children.map((c) => c.box)]
    : [around(node.x, node.y, 0), around(node.lx, node.ly, node.lr * 1.15)];
  const minX = Math.min(...boxes.map((b) => b.minX)), maxX = Math.max(...boxes.map((b) => b.maxX));
  const minY = Math.min(...boxes.map((b) => b.minY)), maxY = Math.max(...boxes.map((b) => b.maxY));
  Object.assign(node, { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, r: Math.hypot(maxX - minX, maxY - minY) / 2, box: { minX, maxX, minY, maxY } });
}

export const label = (n) => n.name || "Common ancestor";

export const period = (age) =>
  age >= 145 ? { name: "Jurassic", color: "#2ec4b6" }
  : age >= 100.5 ? { name: "Early Cretaceous", color: "#9b7bff" }
  : { name: "Late Cretaceous", color: "#ff6b6b" };
