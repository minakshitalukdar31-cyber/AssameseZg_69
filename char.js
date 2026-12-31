// Arisha and Vipul: jointed, procedurally built characters with idle/run/jump/crouch/prone/shoot/reload poses
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export const CHARS = {
  arisha: { name: 'Arisha', female: true, skin: 0xc48a64, hair: 0x120d0b, iris: 0x70451f, jacket: 0x223254, pants: 0x55584a, boots: 0x2c211a, info: 'Black braid, navy tactical jacket, cargo trousers' },
  vipul: { name: 'Vipul', female: false, skin: 0xb27a55, hair: 0x1c130d, iris: 0x56331b, jacket: 0x5c6640, pants: 0x1b1c20, boots: 0x241b15, info: 'Trimmed beard, olive field jacket, black tactical trousers' }
};
const weave = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const v = 195 + (x + y) % 2 * 30 + Math.random() * 30; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const mat = (color, roughness = .85, map = null, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, map, metalness });
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 12), ball = (r, ...a) => new THREE.SphereGeometry(r, 20, 14, ...a);
const cube = (w, h, d) => new THREE.BoxGeometry(w, h, d), tube = (r, h) => new THREE.CylinderGeometry(r, r, h, 18);
function part(parent, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; parent.add(o); return o;
}
const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

export function makeCharacter(key) {
  const c = CHARS[key] || CHARS.vipul, f = c.female, P = Math.PI;
  const skin = mat(c.skin, .6), hair = mat(c.hair, .5), jacket = mat(c.jacket, .9, weave), pants = mat(c.pants, .95, weave);
  const boot = mat(c.boots, .55), dark = mat(0x17181c, .6), metal = mat(0x9a9da3, .35, null, .8);
  const root = new THREE.Group(), body = joint(root, 0, 0, 0), hips = joint(body, 0, .99, 0);
  part(hips, cap(.12, .08), pants, 0, .01, 0, f ? 1.2 : 1.12, .8, .84);
  const legs = [-1, 1].map(s => {
    const hip = joint(hips, s * .095, -.02, 0);
    part(hip, cap(f ? .078 : .087, .3), pants, 0, -.22);
    part(hip, cube(.06, .15, .12), pants, s * .083, -.27); part(hip, cube(.066, .022, .126), dark, s * .084, -.19);
    const knee = joint(hip, 0, -.45, 0);
    part(knee, cap(.064, .28), pants, 0, -.19); part(knee, cap(.072, .09), boot, 0, -.39);
    part(knee, cube(.13, .09, .25), boot, 0, -.455, -.05); part(knee, cube(.14, .035, .27), dark, 0, -.505, -.05);
    for (let i = 0; i < 3; i++) part(knee, cube(.07, .012, .012), dark, 0, -.34 - i * .04, -.07);
    return { hip, knee };
  });
  const torso = joint(hips, 0, .06, 0);
  part(torso, cap(.15, .1), jacket, 0, .09, 0, f ? .98 : 1.1, 1, .74);
  part(torso, cap(.17, .17), jacket, 0, .29, 0, f ? 1.04 : 1.2, 1, .72);
  part(torso, tube(.158, .055), dark, 0, .01, 0, f ? 1.04 : 1.12, 1, .8);
  part(torso, cube(.06, .045, .02), metal, 0, .01, -.128); part(torso, cube(.012, .4, .012), metal, 0, .25, -.124);
  for (const s of [-1, 1]) {
    part(torso, cube(.09, .085, .025), jacket, s * .088, .31, -.116); part(torso, cube(.096, .022, .032), dark, s * .088, .36, -.117);
    part(torso, cube(.065, .085, .045), dark, s * .12, .01, -.112);
    part(torso, cube(.075, .085, .014), jacket, s * .048, .46, -.088).rotation.z = s * .55;
  }
  part(torso, tube(.05, .1), skin, 0, .5);
  const head = joint(torso, 0, .63, 0);
  part(head, ball(.112), skin, 0, 0, 0, .9, 1.1, .96); part(head, ball(.075), skin, 0, -.045, -.028, .95, .85, .9);
  const white = mat(0xf2ede6, .3), iris = mat(c.iris, .2), lips = mat(f ? 0xa4544f : 0x8a4d43, .45);
  for (const s of [-1, 1]) {
    part(head, ball(.017), white, s * .037, .012, -.096, 1.15, .72, .6);
    part(head, ball(.0092), iris, s * .037, .012, -.1065); part(head, ball(.0042), dark, s * .037, .012, -.1148);
    part(head, cube(.044, .008, .012), hair, s * .038, .042, -.102).rotation.z = s * (f ? -.12 : -.02);
    part(head, ball(.022), skin, s * .101, -.005, .005, .5, 1.1, .8);
  }
  part(head, cap(.012, .028), skin, 0, -.012, -.108).rotation.x = -.25;
  part(head, cap(.0062, .03), lips, 0, -.052, -.1).rotation.z = P / 2;
  if (f) { // shoulder-length black braid
    part(head, ball(.119, 0, P * 2, 0, P * .56), hair, 0, .012, .008, .93, 1.1, 1).rotation.x = .42;
    for (const s of [-1, 1]) part(head, cap(.022, .11), hair, s * .094, -.01, -.03, .55, 1, 1).rotation.x = .18;
    for (let i = 0; i < 8; i++) part(head, ball(.043 - i * .0029), hair, i % 2 ? .013 : -.013, -.045 - i * .04, .1 + Math.sin(i * .35) * .04, 1, .85, .8);
    part(head, new THREE.TorusGeometry(.02, .007, 8, 16), mat(0x2f6fb5), 0, -.35, .13).rotation.x = P / 2;
  } else { // short hair and trimmed beard
    const beard = mat(0x26190f, .95);
    part(head, ball(.117, 0, P * 2, 0, P * .42), hair, 0, .018, .004, .93, 1.12, 1).rotation.x = .2;
    part(head, ball(.115, 0, P, P * .38, P * .26), hair, 0, .012, .002, .93, 1.1, 1);
    part(head, ball(.081, P, P, P * .58, P * .4), beard, 0, -.042, -.03, .98, .9, .94);
    part(head, cap(.0062, .04), beard, 0, -.039, -.104).rotation.z = P / 2;
  }
  const arms = [-1, 1].map(s => {
    const sh = joint(torso, s * (f ? .2 : .235), .4, 0);
    part(sh, ball(.068), jacket); part(sh, cap(f ? .052 : .063, .19), jacket, 0, -.14);
    const el = joint(sh, 0, -.28, 0);
    part(el, cap(f ? .045 : .054, .15), jacket, 0, -.095); part(el, tube(.05, .03), dark, 0, -.2);
    part(el, ball(.044), dark, 0, -.25, 0, .85, 1.15, 1);
    return { sh, el };
  });
  const gun = joint(torso, .09, .26, -.3), steel = mat(0x222529, .4, null, .6);
  part(gun, cube(.055, .085, .36), steel); part(gun, cube(.03, .03, .34), steel, 0, .012, -.34);
  part(gun, cube(.045, .13, .07), steel, 0, -.095, -.04).rotation.x = .25; part(gun, cube(.045, .075, .17), steel, 0, -.015, .24);
  part(gun, cube(.02, .04, .03), steel, 0, .065, -.1);
  const flash = part(gun, ball(.055), new THREE.MeshBasicMaterial({ color: 0xffc14d }), 0, .012, -.56);
  flash.visible = flash.castShadow = false;
  if (f) root.scale.setScalar(.95);
  let phase = 0, last = 0;
  // st: 0 stand, 1 crouch, 2 prone; shot = seconds since the last shot
  root.userData.pose = ({ speed = 0, air, st = 0, shot = 9, reload }, t) => {
    const dt = Math.min(Math.max(t - last, 0), .1); last = t;
    const run = Math.min(1, speed / 4.5); if (run > .05) phase += dt * (4 + speed * 1.1);
    const s = Math.sin(phase), breathe = Math.sin(t * 2.2) * .005;
    const kick = shot < .12 ? 1 - shot / .12 : 0, [L, R] = arms;
    body.rotation.x = 0; body.position.set(0, 0, 0);
    head.rotation.set(0, Math.sin(t * .7) * .12 * (1 - run), 0);
    hips.position.y = .99 + Math.abs(Math.cos(phase)) * .05 * run;
    torso.position.y = .06 + breathe; torso.rotation.x = -.16 * run;
    legs.forEach(({ hip, knee }, i) => {
      hip.rotation.x = (i ? -s : s) * .8 * run;
      knee.rotation.x = -(.1 + Math.max(0, (i ? -1 : 1) * Math.cos(phase)) * 1.3) * run;
    });
    if (air) [[.9, -1.4], [.25, -.7]].forEach(([h, k], i) => { legs[i].hip.rotation.x = h; legs[i].knee.rotation.x = k; });
    if (st === 1) {
      hips.position.y = .6; torso.rotation.x = -.32;
      legs[0].hip.rotation.x = 1.25 + s * .3 * run; legs[0].knee.rotation.x = -1.9;
      legs[1].hip.rotation.x = .1 - s * .3 * run; legs[1].knee.rotation.x = -1.7;
    }
    if (st === 2) {
      body.rotation.x = -P / 2; body.position.set(0, .18, .95); torso.rotation.x = .12; head.rotation.x = 1.15;
      legs.forEach(({ hip, knee }, i) => { hip.rotation.x = (i ? -s : s) * .25 * run; knee.rotation.x = -.1 - Math.max(0, i ? -s : s) * .6 * run; });
      L.sh.rotation.set(2.75, 0, .25); L.el.rotation.x = .35; R.sh.rotation.set(2.6, 0, -.25); R.el.rotation.x = .5;
      gun.position.set(.07, .78 - kick * .06, -.11); gun.rotation.set(P / 2, 0, 0);
    } else {
      L.sh.rotation.set(1 + breathe * 4, 0, .5); L.el.rotation.x = .65;
      R.sh.rotation.set(.5 + breathe * 4, 0, -.12); R.el.rotation.x = 1.25 + kick * .15;
      gun.position.set(.09, .26, -.3 + kick * .07); gun.rotation.set(kick * .12, 0, 0);
    }
    if (reload) {
      const r = Math.sin(t * 8);
      L.sh.rotation.x = (st === 2 ? 2.2 : .55) + r * .2; L.el.rotation.x = 1.5 + r * .3; gun.rotation.z = .6; gun.rotation.x += .35;
    }
    flash.visible = shot < .06;
  };
  root.userData.pose({}, 0);
  return root;
}
