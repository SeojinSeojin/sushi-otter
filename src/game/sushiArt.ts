/** Sushi visuals: 3D low-poly pieces on colour-coded plates, plus matching SVG icons for the UI. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Sushi } from './rules';

export const SUSHI_INFO: Record<Sushi, { name: string; rim: string }> = {
  salmon: { name: 'Salmon', rim: '#f08a5d' },
  tamago: { name: 'Tamago', rim: '#f2c94c' },
  maki: { name: 'Maki', rim: '#6fbf73' },
  onigiri: { name: 'Onigiri', rim: '#6c9bd2' },
};

export const ICONS: Record<Sushi, string> = {
  salmon: '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="25" rx="14" ry="8" fill="#fffaf0" stroke="#d9cbb6" stroke-width="1.5"/><path d="M5 21c3-8 27-9 30 0-4 4-26 4-30 0z" fill="#f08a5d"/><path d="M12 15l3 7M19 14l2 8M26 15l1 7" stroke="#fde0cf" stroke-width="1.8" stroke-linecap="round"/></svg>',
  tamago: '<svg viewBox="0 0 40 40"><rect x="6" y="20" width="28" height="11" rx="5" fill="#fffaf0" stroke="#d9cbb6" stroke-width="1.5"/><rect x="5" y="12" width="30" height="11" rx="4" fill="#f2c94c" stroke="#d9a92a" stroke-width="1.2"/><rect x="17" y="10" width="7" height="22" rx="1.5" fill="#2f3b2f"/></svg>',
  maki: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#2f3b2f"/><circle cx="20" cy="20" r="10.5" fill="#fffaf0"/><circle cx="20" cy="20" r="4.5" fill="#6fbf73"/></svg>',
  onigiri: '<svg viewBox="0 0 40 40"><path d="M20 5c4 0 15 20 15 25 0 4-4 5-15 5S5 34 5 30C5 25 16 5 20 5z" fill="#fffaf0" stroke="#d9cbb6" stroke-width="1.5"/><rect x="12" y="25" width="16" height="10" rx="1.5" fill="#2f3b2f"/></svg>',
};

const m = (c: string, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const M = { rice: m('#fbf6ea', 0.95), salmon: m('#f28c5e', 0.6), stripe: m('#fde3d2', 0.6), egg: m('#f3c94d', 0.7), nori: m('#2c3a2e', 0.9), cuke: m('#7cc47f', 0.7), plate: m('#fbf7ef', 0.5) };
const G = {
  riceBlock: new RoundedBoxGeometry(0.62, 0.22, 0.36, 3, 0.1),
  slab: new RoundedBoxGeometry(0.72, 0.1, 0.42, 3, 0.05),
  stripe: new THREE.BoxGeometry(0.04, 0.02, 0.4),
  egg: new RoundedBoxGeometry(0.7, 0.16, 0.42, 2, 0.04),
  band: new THREE.BoxGeometry(0.14, 0.42, 0.46),
  roll: new THREE.CylinderGeometry(0.28, 0.28, 0.3, 16),
  rollTop: new THREE.CylinderGeometry(0.23, 0.23, 0.31, 16),
  rollCore: new THREE.CylinderGeometry(0.09, 0.09, 0.32, 10),
  plate: new THREE.CylinderGeometry(0.62, 0.5, 0.08, 28),
  rim: new THREE.TorusGeometry(0.58, 0.05, 6, 28),
};
function onigiriGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.42); s.quadraticCurveTo(0.08, 0.46, 0.36, -0.1); s.quadraticCurveTo(0.42, -0.28, 0.2, -0.28);
  s.lineTo(-0.2, -0.28); s.quadraticCurveTo(-0.42, -0.28, -0.36, -0.1); s.quadraticCurveTo(-0.08, 0.46, 0, 0.42);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  g.translate(0, 0.28, -0.12);
  return g;
}
const oniGeo = onigiriGeo();
const oniNori = new THREE.BoxGeometry(0.34, 0.2, 0.36);
const rimMats = Object.fromEntries(Object.entries(SUSHI_INFO).map(([k, v]) => [k, m(v.rim, 0.6)])) as Record<Sushi, THREE.MeshStandardMaterial>;

export function buildSushi(type: Sushi): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z); mesh.castShadow = true; g.add(mesh); return mesh; };
  if (type === 'salmon') {
    add(G.riceBlock, M.rice, 0, 0.11, 0);
    add(G.slab, M.salmon, 0, 0.26, 0);
    for (const x of [-0.2, 0, 0.2]) { const s = add(G.stripe, M.stripe, x, 0.315, 0); s.rotation.y = 0.5; }
  } else if (type === 'tamago') {
    add(G.riceBlock, M.rice, 0, 0.11, 0);
    add(G.egg, M.egg, 0, 0.29, 0);
    add(G.band, M.nori, 0, 0.2, 0);
  } else if (type === 'maki') {
    add(G.roll, M.nori, 0, 0.15, 0);
    add(G.rollTop, M.rice, 0, 0.155, 0);
    add(G.rollCore, M.cuke, 0, 0.16, 0);
  } else {
    const o = add(oniGeo, M.rice, 0, 0, 0);
    o.scale.setScalar(0.95);
    add(oniNori, M.nori, 0, 0.1, 0);
  }
  return g;
}

/** A colour-rimmed plate carrying one piece of sushi. */
export function buildPlate(type: Sushi): THREE.Group {
  const outer = new THREE.Group();
  outer.userData.type = type;
  const g = new THREE.Group();
  g.scale.setScalar(0.88); // a little smaller than the belt slot so neighbours never touch
  outer.add(g);
  const plate = new THREE.Mesh(G.plate, M.plate);
  plate.position.y = 0.04; plate.receiveShadow = true; plate.castShadow = true;
  g.add(plate);
  const rim = new THREE.Mesh(G.rim, rimMats[type]);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.08;
  g.add(rim);
  const s = buildSushi(type);
  s.position.y = 0.08;
  s.name = 'sushi';
  g.add(s);
  g.userData.type = type;
  return outer;
}
