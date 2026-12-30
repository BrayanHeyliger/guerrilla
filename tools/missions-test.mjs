import assert from 'node:assert/strict';
import { today, view, record, claim, claimGift, GIFT } from '../src/game/missions.js';

const p = { coins: 0 };
const at = new Date(2026, 11, 30, 10);
assert.equal(today(p, at).list.length, 3);
assert.equal(claimGift(p, at), GIFT); assert.equal(claimGift(p, at), 0);
const first = view(p, at).list[0];
assert.equal(claim(p, first.id, at), 0, 'not finished yet');
for (let i = 0; i < 3; i++) record(p, { won: true, splats: 9, turf: 800, mode: 'zones' }, at);
assert.equal(claim(p, first.id, at), first.coins); assert.equal(claim(p, first.id, at), 0, 'paid once');
assert.equal(p.coins, GIFT + first.coins);
const next = today(p, new Date(2026, 11, 31, 0, 1));
assert.equal(next.day, '2026-12-31'); assert.equal(next.gift, false); assert.ok(next.list.every((m) => m.have === 0));
for (let d = 1; d < 40; d++) assert.equal(new Set(view({}, new Date(2027, 0, d)).list.map((m) => m.id)).size, 3);
console.log('missions ok');
