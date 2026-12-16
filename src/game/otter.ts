/** A procedural chibi sea otter: sitting upright, cream face, little paws held up for sushi. */
import * as THREE from 'three';

const mat = (c: string, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const dark = new THREE.MeshBasicMaterial({ color: '#2b1e18' });
const blush = new THREE.MeshBasicMaterial({ color: '#f29b9b', transparent: true, opacity: 0.6, depthWrite: false });

export interface Otter {
  root: THREE.Group; head: THREE.Group; paws: THREE.Object3D[]; body: THREE.Mesh;
  belly: THREE.Mesh; cheeks: THREE.Mesh[];
  /** open dot eyes (with shines) and happy closed ^ ^ eyes; toggle with setHappy */
  eyes: THREE.Mesh[]; happyEyes: THREE.Mesh[];
  /** a wide open smile, shown when happy */
  smile: THREE.Mesh;
}
const happyGeo = new THREE.TorusGeometry(0.07, 0.02, 6, 14, Math.PI);
/** Swap between open eyes and happy closed ^ ^ eyes. */
export function setHappy(o: Otter, happy: boolean): void {
  for (const e of o.eyes) e.visible = !happy;
  for (const e of o.happyEyes) e.visible = happy;
  o.smile.visible = happy;
}

export function buildOtter(fur: string, face = '#f3e2c8'): Otter {
  const furM = mat(fur), faceM = mat(face), noseM = mat('#3a2a22', 0.5);
  const root = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.35, 6, 14), furM);
  body.position.y = 0.62; body.scale.set(1, 1, 0.92); body.castShadow = true;
  root.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 10), faceM);
  belly.position.set(0, 0.55, 0.2); belly.scale.set(1, 1.2, 0.6);
  root.add(belly);
  const eyes: THREE.Mesh[] = [], happyEyes: THREE.Mesh[] = [], cheeks: THREE.Mesh[] = [];
  const head = new THREE.Group();
  head.position.set(0, 1.22, 0.04);
  root.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 14), furM);
  skull.scale.set(1.1, 0.92, 1); skull.castShadow = true;
  head.add(skull);
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), faceM);
  mask.position.set(0, -0.05, 0.13); mask.scale.set(1.12, 0.85, 0.8);
  head.add(mask);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), furM);
    ear.position.set(s * 0.36, 0.2, -0.02); ear.scale.set(1, 0.8, 0.6);
    head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), dark);
    eye.position.set(s * 0.15, 0.05, 0.37);
    head.add(eye); eyes.push(eye);
    const happy = new THREE.Mesh(happyGeo, dark);
    happy.position.set(s * 0.15, 0.03, 0.39); happy.visible = false;
    head.add(happy); happyEyes.push(happy);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    shine.position.set(s * 0.15 + 0.02, 0.08, 0.42);
    head.add(shine); eyes.push(shine);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.06, 10), blush);
    cheek.position.set(s * 0.25, -0.06, 0.38); cheek.rotation.y = s * 0.5;
    head.add(cheek); cheeks.push(cheek);
    for (const w of [-0.03, 0.03]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 4), dark);
      wh.rotation.z = Math.PI / 2 + s * (0.15 + w * 3); wh.position.set(s * 0.22, -0.1 + w, 0.42);
      head.add(wh);
    }
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), noseM);
  nose.position.set(0, -0.06, 0.45); nose.scale.set(1.3, 0.8, 0.9);
  head.add(nose);
  // happy open mouth: a little pink half-disc under the nose
  const smile = new THREE.Mesh(new THREE.CircleGeometry(0.085, 16, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: '#c8505e' }));
  smile.position.set(0, -0.15, 0.405); smile.rotation.x = -0.25; smile.visible = false;
  head.add(smile);
  const paws: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), furM);
    paw.position.set(s * 0.17, 0.86, 0.36); paw.scale.set(1, 0.85, 1);
    paw.castShadow = true;
    root.add(paw); paws.push(paw);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), furM);
    foot.position.set(s * 0.22, 0.14, 0.3); foot.scale.set(1, 0.6, 1.3);
    root.add(foot);
  }
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.5, 4, 8), furM);
  tail.position.set(0.15, 0.18, -0.45); tail.rotation.set(Math.PI / 2.4, 0, 0.4);
  root.add(tail);
  return { root, head, paws, body, belly, cheeks, eyes, happyEyes, smile };
}
