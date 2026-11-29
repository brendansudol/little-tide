export const CASTLE_Z = -25;
export const HALL = { halfWidth: 7, halfDepth: 8, doorHalfWidth: 1.6 };

export function inCastleGate(x, z) {
  return Math.abs(x) < 1.35 && Math.abs(z - CASTLE_Z) < 1.15;
}

export function moveInHall(position, dx, dz) {
  const limit = (value, max) => Math.max(-max, Math.min(value, max));
  position.x = limit(position.x + dx, HALL.halfWidth - 0.3);
  const nextZ = position.z + dz;
  const atDoor = Math.abs(position.x) < HALL.doorHalfWidth - 0.3;
  position.z = limit(nextZ, HALL.halfDepth - 0.3);
  return atDoor && nextZ > HALL.halfDepth - 0.3;
}

export function createChase() {
  return { x: 0, z: -4.8, heading: 0, rest: 0.8, tags: 0 };
}

export function stepChase(monster, player, jumpHeight, dt) {
  const dx = player.x - monster.x;
  const dz = player.z - monster.z;
  const distance = Math.hypot(dx, dz);
  if (distance > 0.001) monster.heading = Math.atan2(dx, dz);
  if (monster.rest > 0) {
    monster.rest = Math.max(0, monster.rest - dt);
    return false;
  }
  // A full-tilt joystick or a normal walk can outrun her.
  const step = Math.min(distance, 3.55 * dt);
  if (distance > 0) {
    monster.x += dx / distance * step;
    monster.z += dz / distance * step;
  }
  if (distance - step > 0.95 || jumpHeight > 0.75) return false;
  monster.tags++;
  monster.rest = 2.2;
  return true;
}
