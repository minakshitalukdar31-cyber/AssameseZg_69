const express = require('express'), app = express(), http = require('http').createServer(app);
const io = require('socket.io')(http);
['manifest.json', 'icon-192.png', 'icon-512.png'].forEach(f => app.get('/' + f, (q, res) => res.sendFile(__dirname + '/' + f)));
['index.html', 'music.mp3', 'manifest.json', 'icon-192.png', 'icon-512.png', 'lobby.png', 'headliner.ttf'].forEach(f => app.get(f === 'index.html' ? '/' : '/' + f, (q, res) => res.sendFile(__dirname + '/' + f)));

// dmg, ms between shots, magazine, reserve, reload ms, spread, pellets
const W = {
  ar: [24, 100, 30, 120, 2100, .012, 1], smg: [17, 70, 35, 140, 1700, .022, 1],
  shotgun: [13, 900, 6, 30, 2600, .07, 8], sniper: [85, 1400, 5, 20, 3000, .001, 1],
  pistol: [20, 250, 12, 48, 1300, .015, 1]
};
const HEAL = { bandage: [3000, 20], medkit: [6000, 100], drink: [4000, 35] };
// map boxes: x, z, width, depth, height
const MAP = [[0,-131,82,2,1.2],[-61.5,41,41,2,1.2],[61.5,41,41,2,1.2],[-82,111,2,140,1.2],[82,111,2,140,1.2],[0,181,164,2,1.2],[-41,-45,2,174,1.2],[41,-45,2,174,1.2],
  [0,0,20,16,.8],[0,8.5,4,1,.4],[0,-8.5,4,1,.4],[-10.5,0,1,4,.4],[10.5,0,1,4,.4],[0,-4,4,4,14,.8]];
[[-14,-30],[12,-30],[-36,-12],[36,12],[-12,33],[14,33],[-15,14],[15,-14]].forEach(([x, z]) => MAP.push([x, z, .7, .7, 3, 0, 'tree']));
// wall with a doorway or window in the middle
function wall(x, z, len, alongX, y, door, m) {
  const gap = 1.8, side = (len - gap) / 2;
  const add = (off, l, h, dy) => MAP.push(alongX ? [x + off, z, l, .4, h, y + dy, m] : [x, z + off, .4, l, h, y + dy, m]);
  add(-(gap + side) / 2, side, 3, 0); add((gap + side) / 2, side, 3, 0); add(0, gap, .6, 2.4);
  if (!door) add(0, gap, 1.1, 0);
}
const HOUSES = [[-24,-22,'plaster',0],[24,-22,'stone',1],[-24,22,'stone',0],[24,22,'plaster',1],[0,26,'plaster',0],
  [-18,-62,'plaster',2],[18,-62,'stone',3],[-18,-116,'stone',3],[18,-116,'plaster',2]];
HOUSES.forEach(([x, z, m]) => {
  for (const y of [0, 3]) {
    wall(x, z + 4, 10, true, y, !y, m); wall(x, z - 4, 10, true, y, false, m);
    wall(x - 5, z, 7.6, false, y, false, m); wall(x + 5, z, 7.6, false, y, false, m);
  }
  MAP.push([x + 2.2, z, 5.2, 7.6, .2, 2.8, 'wood']);
  for (let i = 1; i <= 8; i++) MAP.push([x - 4.8 + i * .55, z - 2.8, .55, 1.6, i * .375, 0, 'wood']);
});
// Saraighat Bridge: railings, truss posts, trees, rocks, fences; the river is only crossable on the bridge
for (const x of [-3.2, 3.2]) { MAP.push([x, -89, .3, 30, 1.1, 0, 'rail']); for (let z = -104; z <= -74; z += 6) MAP.push([x, z, .4, .4, 5, 0, 'rail']); }
[[-10,-45],[11,-50],[-30,-50],[31,-48],[-33,-72],[33,-74],[-9,-74],[10,-73],[-30,-104],[30,-104],[-9,-108],[9,-122],[-33,-127],[33,-127]].forEach(([x, z]) => MAP.push([x, z, .7, .7, 3, 0, 'tree']));
[[-6,-56],[8,-68],[-25,-75],[26,-103],[-12,-103],[7,-112]].forEach(([x, z]) => MAP.push([x, z, 1.8, 1.8, 1.1, 0, 'rock']));
MAP.push([-11,-60,.2,12,.9,0,'wood'], [11,-62,.2,8,.9,0,'wood'], [-28,-107,10,.2,.9,0,'wood'], [28,-107,10,.2,.9,0,'wood']);
const box = (x, z, w, d, h, m, y = 0) => MAP.push([x, z, w, d, h, y, m]);
// 地獄の天国: torii gates, stone lanterns, forest
for (const z of [62, 92]) { box(-44.5, z, .8, .8, 7, 'wood'); box(-37.5, z, .8, .8, 7, 'wood'); box(-41, z, 9, .6, .5, 'wood', 5.8); box(-41, z, 10.6, 1.1, .7, 'wood', 7); }
for (let z = 50; z <= 104; z += 11) for (const x of [-46, -36]) { box(x, z, .5, .5, 1.2, 'stone'); box(x, z, 1.1, 1.1, .5, 'stone', 1.2); }
for (let i = 0; i < 60; i++) { const x = -78 + i * 17 % 73, z = 46 + i * 29 % 61; if (Math.abs(x + 41) > 8) box(x, z, .7, .7, 3, 'tree'); }
// Mumbai Gate: four piers, three arched ways
for (const [x, w] of [[30.5, 3], [36, 4], [46, 4], [51.5, 3]]) box(x, 85, w, 10, 12, 'sand');
box(41, 85, 24, 10, 3, 'sand', 9); box(33, 85, 2, 10, 4, 'sand', 5); box(49, 85, 2, 10, 4, 'sand', 5);
// Oxford University: U-shaped school with roof stairs, gym, pool, court, apartments
box(-50, 130, 30, 8, 6, 'brick'); box(-61, 142, 8, 16, 6, 'brick'); box(-39, 142, 8, 16, 6, 'brick');
for (let i = 1; i <= 15; i++) box(-64 + i * .6, 125, .6, 2, i * .4, 'concrete');
box(-24, 128, 14, .6, 6, 'concrete'); box(-31, 136, .6, 16, 6, 'concrete'); box(-17, 136, .6, 16, 6, 'concrete'); box(-28.5, 144, 5, .6, 6, 'concrete'); box(-19.5, 144, 5, .6, 6, 'concrete');
box(-68, 157, 12, .8, .4, 'concrete'); box(-68, 171, 12, .8, .4, 'concrete'); box(-74, 164, .8, 14, .4, 'concrete'); box(-62, 164, .8, 14, .4, 'concrete');
for (const [x, z] of [[-22, 117], [-9, 117], [-8, 132], [-8, 148]]) box(x, z, 8, 7, 9, 'concrete');
box(-22, 150.5, .3, .3, 3.5, 'rail'); box(-22, 169.5, .3, .3, 3.5, 'rail');
box(-57, 165, .2, 14, 1.1, 'rail'); box(-37, 165, .2, 14, 1.1, 'rail'); box(-47, 172, 20, .2, 1.1, 'rail');
// Tata Steel & Logistics: warehouse, containers, gantry crane
box(22, 120, 20, .6, 6, 'brick'); box(12, 126, .6, 12, 6, 'brick'); box(32, 126, .6, 12, 6, 'brick'); box(15.5, 132, 7, .6, 6, 'brick'); box(28.5, 132, 7, .6, 6, 'brick');
box(17.5, 132.5, 3, .2, 4, 'green'); box(26.5, 132.5, 3, .2, 4, 'green');
const COL = ['red', 'blue', 'green', 'yellow'];
for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) { const x = 57 + i * 9, z = 116 + j * 7; box(x, z, 6, 2.6, 2.6, COL[(i + j) % 4]); if ((i + j) % 3 === 0) box(x, z, 6, 2.6, 2.6, COL[(i + j + 2) % 4], 2.6); }
for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(11 + i * 10, 160 + j * 9, 6, 2.6, 2.6, COL[(i + j * 2) % 4]);
for (const x of [34, 50]) { for (const z of [146, 154]) box(x, z, 1.2, 1.2, 16, 'yellow'); box(x, 150, 1, 8, 1, 'yellow', 16); }
for (const z of [146, 154]) box(42, z, 19, 1.2, 1.5, 'yellow', 16);
const river = (x, z) => z > -100 && z < -78 && Math.abs(x) > 2.8 && !(x > 18.3 && x < 21.7 && z > -84);
const SPAWNS = [[-41,46],[-70,100],[41,46],[74,100],[-30,176],[-74,130],[45,176],[44,116],[-32,-56],[32,-68],[-30,-120],[30,-120],[0,-60],[-34,-34],[34,-34],[-34,34],[34,34],[0,-33],[0,34],[-34,0],[34,0]];
const PICKS = [['shotgun',-12,0],['sniper',0,-28],['smg',14,12],['ar',-10,22],['pistol',24,-12],['ar',0,-70],['sniper',0,-89],['shotgun',-18,-62],['smg',14,-115],['sniper',-41,95],['smg',41,70],['ar',-50,152],['shotgun',22,126]];
// cars: type (0 sports, 1 SUV, 2 hatchback), x, z, heading
const CARS = [[0,-12,24,0],[1,30,8,0],[2,-30,-8,0],[1,0,-66,0],[0,-8,-115,0],[1,6,52,0],[2,-6,100,0],[0,40,122,0]];
// loot: type, x, z (inside houses, around Mumbai Gate, in Tata Steel & Logistics)
const LOOT = [['vest',-22,-21],['helmet',26,-21],['medkit',-22,23],['bandage',26,23],['drink',2,27],['vest',-16,-61],['helmet',20,-61],['medkit',-16,-115],['bandage',20,-115],
  ['vest',41,72],['helmet',33,76],['medkit',49,76],['drink',41,85],['vest',18,125],['helmet',26,125],['medkit',22,123],['bandage',50,130],['drink',50,158]];
const ARMOR = { vest: 50, helmet: 30 }, ITEM = { medkit: 'medkit', bandage: 'bandage', drink: 'drink' };
// helmet soaks head damage, vest soaks body damage, until they break
function hurt(q, body, head) {
  let total = body + head;
  for (const [k, dmg, part] of [['helmet', head, .5], ['vest', body, .4]]) {
    if (!q[k] || !dmg) continue;
    const soak = Math.min(q[k], dmg * part); q[k] -= soak; total -= soak;
    if (q[k] < .5) { q[k] = 0; io.to(q.id).emit('broke', k); }
  }
  q.hp = Math.max(0, Math.round(q.hp - total));
}
const P = {}, R = {};
const solid = (x, z) => Math.abs(x) > (z > 41 ? 81 : 39.5) || z > 180 || z < -129.5 || river(x, z) || MAP.some(b => Math.abs(x - b[0]) < b[2] / 2 && Math.abs(z - b[1]) < b[3] / 2 && (b[5] || 0) + b[4] > .45 && (b[5] || 0) < 1.6);
function freeCar(r, p) {
  const c = r.cars?.[p.car]; p.car = null;
  p.seat = 0;
  if (c) { if (c.driver === p.id) c.driver = null; c.riders = c.riders.filter(i => i !== p.id); send(r, 'cars', r.cars); }
  return c;
}
let seq = 0;
const H = s => [1.8, 1.2, .5][s] || 1.8;

const online = () => io.emit('online', Object.values(P).map(p => ({ id: p.id, name: p.name, busy: !!p.room })));
const members = r => r.ids.map(i => P[i]).filter(Boolean);
const cfg = r => P[r.host].set;
const label = p => p.team === 0 ? 'Blue team' : p.team === 1 ? 'Red team' : p.name;
// '' when the match can start, otherwise what is missing
function need(r) {
  const size = cfg(r).size, n = r.ids.length;
  if (size === 'ffa') return n > 1 ? '' : 'Need 2 players';
  const [a, b] = size.slice(1).split('v').map(Number);
  if (n !== a + b) return `Need ${a + b} players (${n} now)`;
  const blue = r.ids.filter(i => !r.team[i]).length;
  return size[0] === 'm' || blue === a || blue === b ? '' : `Set the teams to ${a} and ${b}`;
}
function party(r) {
  const count = t => r.ids.filter(i => r.team[i] === t).length;
  r.ids.forEach(i => { r.team[i] ??= count(0) > count(1) ? 1 : 0; });
  const d = { host: r.host, ...cfg(r), wait: need(r), list: members(r).map(m => ({ id: m.id, name: m.name, t: r.team[m.id] })) };
  members(r).forEach(p => io.to(p.id).emit('party', d));
}
const send = (r, e, d) => members(r).forEach(p => io.to(p.id).emit(e, d));
const ammo = w => [W[w][2], W[w][3]];
const me = p => io.to(p.id).emit('me', { hp: p.hp, guns: p.guns, cur: p.cur, ammo: p.ammo[p.cur], heals: p.heals, vest: p.vest, helmet: p.helmet });

// ray vs box (slab method): distance or Infinity
function ray(o, d, min, max) {
  let a = 0, b = Infinity;
  for (let i = 0; i < 3; i++) {
    let t = (min[i] - o[i]) / (d[i] || 1e-9), u = (max[i] - o[i]) / (d[i] || 1e-9);
    a = Math.max(a, Math.min(t, u)); b = Math.min(b, Math.max(t, u));
  }
  return a <= b ? a : Infinity;
}
function spawn(r, p) {
  const alive = members(r).filter(m => m !== p && m.hp > 0), foes = alive.filter(m => m.team !== p.team);
  const near = s => Math.min(999, ...foes.map(f => Math.hypot(f.p[0] - s[0], f.p[2] - s[1])));
  const taken = s => alive.some(m => Math.hypot(m.p[0] - s[0], m.p[2] - s[1]) < 2);
  // Blue starts around Clock Tower, Red around Saraighat Bridge, free for all uses both
  const side = SPAWNS.filter(s => p.team === 0 ? s[1] > -36 && s[1] < 41 : p.team === 1 ? s[1] < -50 : true);
  const s = side.sort((a, b) => taken(a) - taken(b) || near(b) - near(a))[0];
  freeCar(r, p);
  p.vest = p.helmet = p.lean = 0;
  Object.assign(p, { p: [s[0], 0, s[1]], hp: 100, st: 0, yaw: Math.atan2(s[0], s[1]), safe: Date.now() + 2500,
    ammo: {}, heals: { bandage: 5, medkit: 2, drink: 3 }, busy: 0, last: 0, moved: Date.now() });
  p.guns.forEach(g => p.ammo[g] = ammo(g));
  io.to(p.id).emit('spawn', { p: p.p, yaw: p.yaw }); me(p);
}
function start(r) {
  r.on = true; r.match = (r.match || 0) + 1; r.score = {};
  const { size, points } = cfg(r); r.points = points;
  const order = r.ids.map(i => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  r.picks = PICKS.map(k => [...k]);
  members(r).forEach(p => { p.score = 0; p.hp = 0; p.guns = [...p.load]; p.cur = p.guns[0];
    p.team = size === 'ffa' ? p.id : size[0] === 'm' ? +(order.indexOf(p.id) >= order.length / 2) : r.team[p.id]; });
  r.cars = CARS.map(([t, x, z, yaw], i) => ({ i, t, x, z, yaw, fuel: 100, driver: null, riders: [], last: 0 }));
  members(r).forEach(p => p.car = null);
  r.loot = LOOT.map(([t, x, z], i) => ({ i, t, x, z, on: true }));
  send(r, 'start', { map: MAP, picks: r.picks, houses: HOUSES, cars: r.cars, loot: r.loot });
  members(r).forEach(p => spawn(r, p));
}
const snap = r => members(r).map(p => ({ id: p.id, name: p.name, p: p.p, yaw: p.yaw, st: p.st, hp: p.hp, score: p.score, c: p.char, j: p.j, car: p.car, seat: p.seat, w: p.cur, l: p.lean, t: p.team, ts: r.score[p.team] || 0 }));
function end(r, winner) { r.on = false; send(r, 'state', snap(r)); send(r, 'over', winner); }
function leave(p) {
  const r = R[p.room]; if (!r) return;
  freeCar(r, p);
  r.ids = r.ids.filter(i => i !== p.id); p.room = null; delete r.team[p.id];
  io.to(p.id).emit('party', { list: [] });
  if (!r.ids.length) delete R[r.key];
  else {
    if (r.host === p.id) r.host = r.ids[0];
    party(r); send(r, 'feed', p.name + ' left');
    if (r.on && new Set(members(r).map(m => m.team)).size < 2) end(r, label(members(r)[0]));
  }
  online();
}
function die(r, p, q, verb) {
  freeCar(r, q); io.to(q.id).emit('note', 'Respawning in 3s'); send(r, 'feed', p.name + ' ' + verb + ' ' + q.name);
  const m = r.match;
  setTimeout(() => { if (r.on && r.match === m && q.room === r.key) spawn(r, q); }, 3000);
  if (p.team === q.team) return; // no point for a teammate
  p.score++; r.score[p.team] = (r.score[p.team] || 0) + 1; io.to(p.id).emit('kill', q.name);
  if (r.on && r.score[p.team] >= r.points) end(r, label(p));
}
// runs fn later only if the same life in the same match is still going
function later(r, p, ms, fn) {
  const m = r.match, life = p.safe;
  setTimeout(() => { if (r.on && r.match === m && p.room === r.key && p.safe === life && p.hp > 0) fn(); }, ms);
}

io.on('connection', s => {
  let p;
  const on = (e, fn) => s.on(e, (d, cb) => { try { fn(d, cb); } catch (x) { console.error(e, x.message); } });
  const live = () => p && R[p.room] && R[p.room].on && p.hp > 0 && R[p.room];
  on('login', (n, cb) => {
    n = String(n).trim().slice(0, 14);
    if (p || !/^[\w ]{2,14}$/.test(n)) return cb('Use 2–14 letters or numbers');
    if (Object.values(P).some(q => q.name.toLowerCase() === n.toLowerCase())) return cb('That name is taken');
    p = P[s.id] = { id: s.id, name: n, load: ['ar', 'pistol'], char: 'arisha', set: { size: 'ffa', points: 20 } };
    cb(); online();
  });
  on('settings', d => {
    if (!p) return;
    if (/^(ffa|m([1-5])v\2|c(1v[234]|2v[34]|3v4))$/.test(d.size)) p.set.size = d.size;
    if ([5, 8, 12, 16, 20].includes(d.points)) p.set.points = d.points;
    const r = R[p.room]; if (r && r.host === p.id && !r.on) party(r);
  });
  on('team', id => { const r = p && R[p.room]; if (r && !r.on && r.ids.includes(id) && (r.host === p.id || id === p.id)) { r.team[id] = r.team[id] ? 0 : 1; party(r); } });
  on('char', c => { if (p) p.char = c === 'vipul' ? 'vipul' : 'arisha'; });
  on('load', l => { if (p && W[l[0]] && W[l[1]] && l[0] !== l[1]) p.load = [l[0], l[1]]; });
  on('invite', id => {
    const t = P[id]; if (!p || !t || t === p || t.room) return;
    if (!p.room) { p.room = 'r' + ++seq; R[p.room] = { key: p.room, host: p.id, ids: [p.id], inv: new Set(), team: {} }; party(R[p.room]); online(); }
    const r = R[p.room];
    if (r.host !== p.id || r.on || r.ids.length + r.inv.size >= 10) return;
    r.inv.add(id); io.to(id).emit('request', { key: r.key, from: p.name });
  });
  on('reply', d => {
    const r = R[d.key]; if (!p || !r || !r.inv.delete(p.id)) return;
    if (!d.ok) { io.to(r.host).emit('note', p.name + ' declined'); if (r.ids.length === 1 && !r.inv.size) leave(P[r.host]); return; }
    if (p.room && R[p.room].ids.length === 1) leave(p);
    if (p.room || r.on || r.ids.length >= 10) return;
    r.ids.push(p.id); p.room = r.key; party(r); online();
  });
  on('start', () => { const r = p && R[p.room]; if (r && r.host === p.id && !r.on && !need(r)) start(r); });
  on('leave', () => p && leave(p));
  on('enter', () => {
    const r = live(); if (!r || p.car != null) return;
    const c = r.cars.find(c => !c.driver && Math.hypot(c.x - p.p[0], c.z - p.p[2]) < 4);
    if (!c) return;
    c.driver = p.id; p.car = c.i; c.last = Date.now(); p.busy = 0; send(r, 'cars', r.cars);
  });
  on('sit', () => {
    const r = live(); if (!r || p.car != null) return;
    const c = r.cars.find(c => c.riders.length < 3 && Math.hypot(c.x - p.p[0], c.z - p.p[2]) < 4);
    if (!c) return;
    c.riders.push(p.id); p.car = c.i; p.seat = 1; p.st = 1; p.p = [c.x, 0, c.z]; send(r, 'cars', r.cars);
  });
  on('drive', d => {
    const r = live(); if (!r || p.car == null || p.seat || !d.every(Number.isFinite)) return;
    const [x, z, yaw, speed, boost] = d, c = r.cars[p.car], now = Date.now(), dt = Math.min((now - c.last) / 1000, .5);
    c.last = now;
    const max = (c.fuel > 0 ? 32 : 10) * dt + 1;
    if (Math.abs(speed) > .5) c.fuel = Math.max(0, c.fuel - dt * (boost ? 3 : 1));
    if (Math.hypot(x - c.x, z - c.z) > max || solid(x, z)) return;
    c.x = x; c.z = z; c.yaw = yaw; p.p = [x, 0, z]; p.yaw = yaw; p.st = 1; p.j = false; p.lean = 0;
    c.riders.forEach(i => { if (P[i]) P[i].p = [x, 0, z]; });
    // anyone on foot in the way of a moving car gets hurt, teammates too
    const v = Math.min(Math.abs(speed), 30);
    if (v > 4) for (const q of members(r)) {
      if (q === p || q.car != null || q.hp <= 0 || now < q.safe || now - (q.rammed || 0) < 1000 || q.p[1] > 1.5) continue;
      const dx = q.p[0] - x, dz = q.p[2] - z;
      if (Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) > 1.35 || Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) > 2.6) continue;
      q.rammed = now; hurt(q, v * 3, 0); me(q); io.to(q.id).emit('hurt');
      if (!q.hp) die(r, p, q, 'ran over');
    }
  });
  on('exit', () => {
    const r = live(); if (!r || p.car == null) return;
    const c = r.cars[p.car];
    // step out beside the car, on whichever side is free
    const spot = [-1.9, 1.9].map(k => [c.x + Math.cos(c.yaw) * k, c.z - Math.sin(c.yaw) * k]).concat([[c.x + Math.sin(c.yaw) * 3.2, c.z + Math.cos(c.yaw) * 3.2]]).find(q => !solid(...q)) || [c.x, c.z];
    p.p = [spot[0], 0, spot[1]]; p.st = 0; p.moved = Date.now(); s.emit('spawn', { p: p.p }); freeCar(r, p);
  });
  on('move', d => {
    const r = live(); if (!r || p.car != null || !d.p.every(Number.isFinite)) return;
    const now = Date.now(), max = 11 * Math.min((now - p.moved) / 1000, .5) + .5;
    p.moved = now; p.st = d.st; p.j = !!d.j; p.lean = d.l === 1 || d.l === -1 ? d.l : 0; p.yaw = +d.yaw || 0;
    const inside = river(d.p[0], d.p[2]) || MAP.some(([x, z, w, dp, h, y = 0]) => Math.abs(d.p[0] - x) < w / 2 && Math.abs(d.p[2] - z) < dp / 2 && d.p[1] < y + h - .5 && d.p[1] + 1 > y);
    if (!inside && d.p[1] >= 0 && d.p[1] < 8 && Math.hypot(d.p[0] - p.p[0], d.p[2] - p.p[2]) <= max) p.p = d.p;
    else s.emit('spawn', { p: p.p });
  });
  on('switch', g => { if (live() && p.guns.includes(g)) { p.cur = g; p.busy = 0; me(p); } });
  on('reload', () => {
    const r = live(); if (!r || p.busy) return;
    const g = p.cur, a = p.ammo[g], token = p.busy = Math.random();
    send(r, 'rl', [p.id, W[g][4]]);
    later(r, p, W[g][4], () => {
      if (p.busy !== token) return;
      const n = Math.min(W[g][2] - a[0], a[1]); a[0] += n; a[1] -= n; p.busy = 0; me(p);
    });
  });
  on('heal', k => {
    const r = live(); if (!r || p.busy || !HEAL[k] || !p.heals[k] || p.hp >= 100) return;
    const token = p.busy = Math.random();
    s.emit('note', 'Using ' + k + ' (' + HEAL[k][0] / 1000 + 's)');
    later(r, p, HEAL[k][0], () => {
      if (p.busy !== token) return;
      p.heals[k]--; p.hp = Math.min(100, p.hp + HEAL[k][1]); p.busy = 0; me(p);
    });
  });
  on('pick', () => {
    const r = live(); if (!r || p.car != null) return;
    const l = r.loot.find(l => l.on && p.p[1] < 1.5 && Math.hypot(l.x - p.p[0], l.z - p.p[2]) < 2);
    if (l) {
      l.on = false; if (ARMOR[l.t]) p[l.t] = ARMOR[l.t]; else p.heals[ITEM[l.t]]++;
      const m = r.match; send(r, 'loot', r.loot); me(p);
      setTimeout(() => { if (r.on && r.match === m) { l.on = true; send(r, 'loot', r.loot); } }, 40000);
      return;
    }
    const k = r.picks.find(k => Math.hypot(k[1] - p.p[0], k[2] - p.p[2]) < 2.5 && !p.guns.includes(k[0]));
    if (!k) return;
    const i = p.guns.indexOf(p.cur), old = p.cur;
    p.guns[i] = p.cur = k[0]; p.ammo[k[0]] = p.ammo[k[0]] || ammo(k[0]); k[0] = old; p.busy = 0;
    send(r, 'picks', r.picks); me(p);
  });
  on('shoot', dir => {
    const r = live(); if (!r || (p.car != null && !p.seat)) return;
    const [dmg, gap, , , , spread, pellets] = W[p.cur], a = p.ammo[p.cur], now = Date.now();
    const len = Math.hypot(...dir);
    if (!len || !a[0] || now - p.last < gap * .85) return;
    p.last = now; a[0]--; p.busy = 0; p.safe = Math.min(p.safe, now);
    const o = [p.p[0], p.p[1] + H(p.st) - .15, p.p[2]];
    if (p.lean && p.car == null) { // peeking moves the eye sideways, never through a wall
      const side = [Math.cos(p.yaw) * p.lean, 0, -Math.sin(p.yaw) * p.lean];
      if (MAP.every(([x, z, w, dp, h, y = 0]) => ray(o, side, [x - w / 2, y, z - dp / 2], [x + w / 2, y + h, z + dp / 2]) > .65)) { o[0] += side[0] * .55; o[2] += side[2] * .55; }
    }
    send(r, 'bang', { id: p.id, w: p.cur, p: o });
    const hits = new Map();
    for (let n = 0; n < pellets; n++) {
      const d = dir.map(v => v / len + (Math.random() - .5) * spread);
      let best = Math.min(...MAP.map(([x, z, w, dp, h, y = 0]) => ray(o, d, [x - w / 2, y, z - dp / 2], [x + w / 2, y + h, z + dp / 2]))), hit, head;
      for (const q of members(r)) {
        if (q.team === p.team || q.hp <= 0 || now < q.safe) continue;
        const k = (q.lean || 0) * .35, x = q.p[0] + Math.cos(q.yaw) * k, y = q.p[1], z = q.p[2] - Math.sin(q.yaw) * k, t = ray(o, d, [x - .4, y, z - .4], [x + .4, y + H(q.st), z + .4]);
        if (t < best) { best = t; hit = q; head = o[1] + d[1] * t > y + H(q.st) - .35; }
      }
      if (hit) { const h = hits.get(hit) || hits.set(hit, [0, 0]).get(hit); h[head ? 1 : 0] += dmg * (head ? 1.7 : 1); }
    }
    for (const [q, [body, head]] of hits) {
      hurt(q, body, head); me(q); s.emit('hit'); io.to(q.id).emit('hurt');
      if (!q.hp) die(r, p, q, 'eliminated');
    }
    if (p.room) me(p);
  });
  on('ping2', (_, cb) => cb());
  s.on('disconnect', () => { if (p) { Object.values(R).forEach(r => r.inv.delete(s.id)); leave(p); delete P[s.id]; online(); } });
});

setInterval(() => Object.values(R).forEach(r => r.on && (send(r, 'state', snap(r)), send(r, 'cars', r.cars))), 50);
http.listen(process.env.PORT || 3000, () => console.log('DANGER SHOOTER running'));
