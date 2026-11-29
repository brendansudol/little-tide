import assert from 'node:assert/strict';
import test from 'node:test';
import { CASTLE_Z, HALL, createChase, inCastleGate, moveInHall, stepChase } from '../dist/candy/rules.js';

test('both ends of the gate lead inside, while passing the towers stays outdoors', () => {
  for (const side of [-1, 1]) {
    assert.ok(inCastleGate(0, CASTLE_Z + side));
    assert.equal(inCastleGate(0, CASTLE_Z + side * 2.8), false);
    assert.equal(inCastleGate(side * 4, CASTLE_Z), false);
  }
});

test('the mint doorway is the only way out of the hall', () => {
  const player = { x: 0, z: 0 };
  assert.equal(moveInHall(player, 20, -20), false);
  assert.ok(player.x < HALL.halfWidth && player.z > -HALL.halfDepth);
  assert.equal(moveInHall(player, 0, 20), false);
  assert.ok(player.z < HALL.halfDepth);
  assert.equal(moveInHall(player, -player.x, -1), false);
  assert.equal(moveInHall(player, 0, 2), true);
});

test('Sugarella turns after the player, tags once, and gives them time to get away', () => {
  for (const fps of [30, 60, 120]) {
    const monster = createChase();
    const player = { x: 0, z: 5 };
    const advance = seconds => {
      for (let i = 0; i < Math.round(seconds * fps); i++) stepChase(monster, player, 0, 1 / fps);
    };
    advance(1.8);
    assert.ok(monster.z > -2 && monster.z < 0);
    player.x = 4;
    advance(1);
    assert.ok(monster.x > 1 && monster.heading > 0);
    advance(1.5);
    assert.equal(monster.tags, 1);
    const taggedX = monster.x;
    player.x = -4;
    advance(0.5);
    assert.equal(monster.x, taggedX);
    assert.equal(monster.tags, 1);
  }
});

test('jumping clears a tag and a new visit starts a fresh chase', () => {
  const monster = createChase();
  monster.rest = 0;
  const player = { x: monster.x, z: monster.z };
  assert.equal(stepChase(monster, player, 1, 1 / 60), false);
  assert.equal(stepChase(monster, player, 0, 1 / 60), true);
  assert.equal(monster.tags, 1);
  assert.equal(createChase().tags, 0);
});
