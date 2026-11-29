import * as THREE from '../vendor/three.module.js';
import { HALL } from './rules.js';

function ballroomFloor() {
  const canvas = document.createElement('canvas');
  canvas.width = 896;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 7; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#f6d9ca' : '#fff0d6';
      ctx.fillRect(col * 128, row * 128, 128, 128);
    }
  }
  ctx.strokeStyle = '#cf888c';
  ctx.lineWidth = 7;
  ctx.strokeRect(19, 19, canvas.width - 38, canvas.height - 38);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = '#edb2bd';
  ctx.beginPath();
  ctx.arc(0, 0, 137, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#fff0d6';
  ctx.stroke();
  ctx.fillStyle = '#fff0d6';
  ctx.beginPath();
  ctx.moveTo(-67, -34);
  ctx.lineTo(-32, -9);
  ctx.lineTo(0, -56);
  ctx.lineTo(32, -9);
  ctx.lineTo(67, -34);
  ctx.lineTo(50, 35);
  ctx.lineTo(-50, 35);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 });
}

export function buildCastleHall({ mesh, ball, mat, cream, pink, mint, yellow, chocolate }) {
  const hall = new THREE.Scene();
  hall.background = new THREE.Color('#ebc8dc');
  hall.add(new THREE.HemisphereLight('#fff3e8', '#c39fbd', 2.2));
  const sun = new THREE.DirectionalLight('#fff1d8', 2.5);
  sun.position.set(-8, 17, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 });
  sun.shadow.normalBias = 0.025;
  hall.add(sun);

  const { halfWidth: w, halfDepth: d, doorHalfWidth: door } = HALL;
  const lavender = mat('#996bac');
  const berry = mat('#954183', { roughness: 0.28 });
  const glaze = mat('#dc73ba', { roughness: 0.25 });
  const box = (parent, material, x, y, z, width, height, depth) =>
    mesh(new THREE.BoxGeometry(width, height, depth), material, parent, x, y, z);
  box(hall, lavender, 0, -0.26, 0, w * 2 + 0.6, 0.5, d * 2 + 0.6);
  const tiles = mesh(new THREE.PlaneGeometry(w * 2, d * 2), ballroomFloor(), hall, 0, 0.01, 0);
  tiles.rotation.x = -Math.PI / 2;
  const walls = [];
  function waferWall(x, z, length, angle) {
    const wall = new THREE.Group();
    wall.position.set(x, 0, z);
    wall.rotation.y = angle;
    hall.add(wall);
    walls.push(wall);
    box(wall, lavender, 0, 1.32, 0, length, 2.64, 0.32);
    box(wall, pink, 0, 0.45, 0, length, 0.11, 0.4);
    box(wall, cream, 0, 2.64, 0, length, 0.18, 0.46);
    for (let i = 1; i < length; i += 2) {
      const along = i - length / 2;
      ball(wall, cream, along, 2.5, 0.08, 0.54, 0.28, 0.2);
      ball(wall, mint, along, 1.45, 0.16, 0.16, 0.22, 0.09);
    }
  }
  waferWall(0, -d, 2 * w, 0);
  waferWall(-w, 0, 2 * d, Math.PI / 2);
  waferWall(w, 0, 2 * d, -Math.PI / 2);
  for (const side of [-1, 1]) {
    box(hall, lavender, side * (w + door) / 2, 0.28, d, w - door, 0.56, 0.32);
    box(hall, cream, side * (w + door) / 2, 0.58, d, w - door, 0.12, 0.42);
    mesh(new THREE.CylinderGeometry(0.15, 0.19, 2, 14), mint, hall, side * door, 1, d);
    for (let y = 0.3; y < 2; y += 0.5) {
      mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 14), cream, hall, side * door, y, d);
    }
  }
  mesh(new THREE.TorusGeometry(door, 0.16, 12, 36, Math.PI), mint, hall, 0, 2, d);
  box(hall, mint, 0, 0.025, d - 0.55, door * 2, 0.025, 1.1);

  // Sugarella is a glossy bonbon with crimped wrappers, little fangs and a sugar crown.
  const monster = new THREE.Group();
  monster.name = 'Sugarella';
  hall.add(monster);
  const bonbon = new THREE.Group();
  monster.add(bonbon);
  ball(bonbon, berry, 0, 1.13, 0, 0.86, 0.9, 0.68);
  const feet = [];
  for (const side of [-1, 1]) {
    feet.push(ball(monster, glaze, side * 0.42, 0.25, 0.12, 0.31, 0.25, 0.41));
    const wrapper = mesh(new THREE.CylinderGeometry(0.48, 0.115, 0.63, 6), glaze, bonbon, side * 0.97, 1.58, 0);
    wrapper.rotation.z = -side * 1.12;
    ball(bonbon, yellow, side * 0.73, 1.45, 0, 0.14);
    ball(bonbon, cream, side * 0.3, 1.42, 0.57, 0.225, 0.26, 0.13);
    ball(bonbon, chocolate, side * 0.28, 1.41, 0.69, 0.105, 0.14, 0.065);
    ball(bonbon, cream, side * 0.28 - 0.027, 1.46, 0.744, 0.035);
    ball(bonbon, pink, side * 0.53, 1.09, 0.53, 0.14, 0.075, 0.07);
  }
  ball(bonbon, chocolate, 0, 1.01, 0.65, 0.295, 0.15, 0.045);
  for (const side of [-1, 1]) {
    const fang = mesh(new THREE.ConeGeometry(0.075, 0.15, 8), cream, bonbon, side * 0.17, 1.02, 0.7);
    fang.rotation.z = Math.PI;
  }
  mesh(new THREE.CylinderGeometry(0.4, 0.32, 0.23, 20), yellow, bonbon, 0, 2, 0);
  for (let i = 0; i < 5; i++) {
    const angle = i * 2 * Math.PI / 5;
    const x = 0.29 * Math.sin(angle), z = 0.29 * Math.cos(angle);
    mesh(new THREE.ConeGeometry(0.17, 0.34, 8), yellow, bonbon, x, 2.19, z);
    ball(bonbon, pink, x, 2.36, z, 0.065);
  }
  const sprinkles = new THREE.Group();
  sprinkles.visible = false;
  hall.add(sprinkles);
  const sprinkleShape = new THREE.CapsuleGeometry(0.035, 0.16, 2, 5);
  const colors = [mint, yellow, pink, cream];
  for (let i = 0; i < 16; i++) {
    const sprinkle = mesh(sprinkleShape, colors[i % colors.length], sprinkles);
    sprinkle.castShadow = false;
  }
  let tagTime = -Infinity;
  function sprinkleTag(position, time) {
    tagTime = time;
    sprinkles.position.set(position.x, 1.3, position.z);
  }
  function update(chase, time, camera) {
    monster.position.set(chase.x, 0.02, chase.z);
    monster.rotation.y = chase.heading;
    const stride = chase.rest > 0 ? 0 : Math.sin(time * 12);
    bonbon.position.y = Math.abs(stride) * 0.14;
    bonbon.rotation.z = stride * 0.09;
    feet[0].position.z = 0.12 + stride * 0.17;
    feet[1].position.z = 0.12 - stride * 0.17;
    const age = time - tagTime;
    sprinkles.visible = chase.tags > 0 && age < 0.75;
    if (sprinkles.visible) {
      sprinkles.children.forEach((piece, i) => {
        const angle = i * 2.4;
        const radius = 0.3 + age * (1.6 + i % 3 * 0.4);
        piece.position.set(Math.cos(angle) * radius, age * (4 + i % 4 - 9 * age), Math.sin(angle) * radius);
        piece.rotation.set(angle + age * 6, 0, angle - age * 8);
        piece.scale.setScalar(1 - age / 0.75);
      });
    }
    // Cut away the wall between the orbiting camera and the players.
    walls[0].visible = camera.position.z > -d;
    walls[1].visible = camera.position.x > -w;
    walls[2].visible = camera.position.x < w;
  }
  return { scene: hall, update, sprinkleTag };
}
