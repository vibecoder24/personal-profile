// A grey-box room: the placeholder every unbuilt room shows while the spine
// is proven. A few matte grey volumes where the furniture will go and one
// small piece in the room's accent, so the mood change reads.

import * as THREE from 'three';
import { clay, rb, sphere, cyl } from './room.js';

export function build({ index = 1, accent = 0xf29a4a } = {}) {
  const g = new THREE.Group();
  const grey = clay(0xbdb9b2, 0.9), greyDark = clay(0xa8a49d, 0.9);

  // a seeded scatter so each grey room reads as its own place
  let seed = index * 7919 + 13;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

  // a long low block against the back wall (sofa, bed, bench)
  const low = rb(1.6 + rnd() * 0.8, 0.5 + rnd() * 0.2, 0.8, grey, 0.08);
  low.position.set(-1.2 + rnd() * 0.8, low.geometry.parameters.height / 2, -0.7);
  g.add(low);
  // a tall block (shelf, wardrobe, ladder)
  const tall = rb(0.7, 1.7 + rnd() * 0.6, 0.4, greyDark, 0.06);
  tall.position.set(1.4 + rnd() * 0.6, tall.geometry.parameters.height / 2, -0.95);
  g.add(tall);
  // a small table-height block front-left, clear of where the figure stands
  const table = rb(0.9, 0.42, 0.6, grey, 0.05);
  table.position.set(-1.6 + rnd() * 0.5, 0.21, 1.3);
  g.add(table);
  // a round thing (plant, lamp, globe)
  const ball = sphere(0.24, grey, 24);
  ball.position.set(2.0, 1.1, 0.4);
  g.add(ball);
  const post = cyl(0.03, 0.04, 0.9, greyDark, 12);
  post.position.set(2.0, 0.45, 0.4);
  g.add(post);
  // the accent: one small cube on the table
  const cube = rb(0.22, 0.22, 0.22, clay(accent, 0.75), 0.04);
  cube.position.set(table.position.x + 0.2, 0.53, 1.25);
  cube.rotation.y = 0.4;
  g.add(cube);

  return {
    group: g,
    // the figure stands in the open middle of the room, turned a little to the viewer
    spot: { x: 0.0, z: 0.5, ry: 0.35, mode: 'stand' },
  };
}
