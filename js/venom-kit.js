(function(THREE){
const GLTFLoader=THREE.GLTFLoader;
/* =====================================================================
 *  VENOM RIG CORE  (pure JS, zero dependencies – works with any renderer)
 *  - VenomRig      : solves a "pose" (small set of parameters) into bone
 *                    local quaternions / positions. IK legs + arms, FK spine,
 *                    fingers, jaw, tongue.
 *  - VenomAnimator : locomotion (idle/walk/run/air) + one-shot clips
 *                    (punch, slash, slam, roar, hit, die ...) blended on top.
 *  Units: all pose offsets are in "body heights" (h = 1 -> full model height).
 * ===================================================================== */
const VQ = {
  id: () => [0, 0, 0, 1],
  mul(a, b) {
    return [
      a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
    ];
  },
  conj: (a) => [-a[0], -a[1], -a[2], a[3]],
  norm(a) {
    const l = Math.hypot(a[0], a[1], a[2], a[3]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l, a[3] / l];
  },
  axis(x, y, z, ang) {
    const l = Math.hypot(x, y, z) || 1, s = Math.sin(ang / 2);
    return [(x / l) * s, (y / l) * s, (z / l) * s, Math.cos(ang / 2)];
  },
  // rotate about model X, then Y, then Z  (q = qz*qy*qx)
  euler(e) {
    if (!e || (e[0] === 0 && e[1] === 0 && e[2] === 0)) return [0, 0, 0, 1];
    const qx = VQ.axis(1, 0, 0, e[0]), qy = VQ.axis(0, 1, 0, e[1]), qz = VQ.axis(0, 0, 1, e[2]);
    return VQ.mul(qz, VQ.mul(qy, qx));
  },
  rot(q, v) {
    const [x, y, z, w] = q, vx = v[0], vy = v[1], vz = v[2];
    const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
    return [vx + w * tx + (y * tz - z * ty), vy + w * ty + (z * tx - x * tz), vz + w * tz + (x * ty - y * tx)];
  },
  fromTo(a, b) { // unit vectors
    const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    if (d > 0.999999) return [0, 0, 0, 1];
    if (d < -0.999999) {
      let ax = V3.cross(a, [1, 0, 0]);
      if (V3.len(ax) < 1e-4) ax = V3.cross(a, [0, 1, 0]);
      ax = V3.norm(ax);
      return [ax[0], ax[1], ax[2], 0];
    }
    const c = V3.cross(a, b);
    return VQ.norm([c[0], c[1], c[2], 1 + d]);
  },
};
const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};

/* ---------- bone name keys (names are normalised: spaces -> '_') ---------- */
const VENOM_BONES = {
  root: 'bip001', pelvis: 'bip001_pelvis', spine: 'bip001_spine', spine1: 'bip001_spine1', spine2: 'bip001_spine2',
  neck: 'bip001_neck', head: 'bip001_head',
  clavL: 'bip001_l_clavicle', upperL: 'bip001_l_upperarm', foreL: 'bip001_l_forearm', handL: 'bip001_l_hand',
  clavR: 'bip001_r_clavicle', upperR: 'bip001_r_upperarm', foreR: 'bip001_r_forearm', handR: 'bip001_r_hand',
  thighL: 'bip001_l_thigh', calfL: 'bip001_l_calf', footL: 'bip001_l_foot', toeL: 'bip001_l_toe0',
  thighR: 'bip001_r_thigh', calfR: 'bip001_r_calf', footR: 'bip001_r_foot', toeR: 'bip001_r_toe0',
  tongueRoot: 'helper_chain_root',
};
for (let i = 1; i <= 10; i++) VENOM_BONES['tongue' + i] = 'bone_chain_' + i;
for (let i = 1; i <= 22; i++) VENOM_BONES['mouth' + (i < 10 ? '0' : '') + i] = 'mouth_' + (i < 10 ? '0' : '') + i;
for (const s of ['l', 'r']) for (let f = 0; f <= 4; f++) {
  VENOM_BONES[`f${s}${f}a`] = `bip001_${s}_finger${f}`;
  VENOM_BONES[`f${s}${f}b`] = `bip001_${s}_finger${f}1`;
  VENOM_BONES[`f${s}${f}c`] = `bip001_${s}_finger${f}2`;
}
const LOWER_JAW = ['mouth01', 'mouth02', 'mouth03', 'mouth04', 'mouth05', 'mouth06', 'mouth18', 'mouth19', 'mouth20'];

/* ---------- the pose parameter set ---------- */
function venomNeutralPose() {
  return {
    hips: [0, 0, 0],
    pelvis: [0, 0, 0], spine: [0, 0, 0], spine1: [0, 0, 0], spine2: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
    clavL: [0, 0, 0], clavR: [0, 0, 0],
    footL: [0, 0, 0], footR: [0, 0, 0], footRotL: [0, 0, 0], footRotR: [0, 0, 0],
    handTL: [0, 0, 0], handTR: [0, 0, 0],               // hand offset from rest, chest frame
    poleL: [0.35, -0.55, -1], poleR: [-0.35, -0.55, -1], // elbow direction, chest frame
    wristL: [0, 0, 0], wristR: [0, 0, 0],
    fistL: 0, fistR: 0, spreadL: 0, spreadR: 0,
    jaw: 0, tongue: 0, tongueWave: 0, tongueAim: [0, 0],
  };
}
function venomLerpField(a, b, t) {
  if (typeof a === 'number') return a + (b - a) * t;
  const o = new Array(a.length);
  for (let i = 0; i < a.length; i++) o[i] = a[i] + (b[i] - a[i]) * t;
  return o;
}
function venomLerpPose(A, B, t) {
  const o = {};
  for (const k in A) o[k] = venomLerpField(A[k], B[k] === undefined ? A[k] : B[k], t);
  return o;
}
function venomClonePose(A) { const o = {}; for (const k in A) o[k] = typeof A[k] === 'number' ? A[k] : A[k].slice(); return o; }

/* =============================== RIG ================================== */
class VenomRig {
  /** d = {names[], parent[], restQ[], restPos[], wQ[], wP[], unit, height}  (world = model space at rest) */
  constructor(d) {
    this.d = d; this.n = d.names.length; this.height = d.height; this.unit = d.unit;
    this.norm = d.names.map((s) => s.replace(/ /g, '_'));
    this.index = {};
    for (const key in VENOM_BONES) {
      const re = new RegExp('^' + VENOM_BONES[key].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '_\\d+$');
      const i = this.norm.findIndex((s) => re.test(s));
      if (i >= 0) this.index[key] = i;
    }
    // topological order
    const seen = new Uint8Array(this.n), order = [];
    const visit = (i) => { if (seen[i]) return; if (d.parent[i] >= 0) visit(d.parent[i]); seen[i] = 1; order.push(i); };
    for (let i = 0; i < this.n; i++) visit(i);
    this.order = order;
    const X = this.index, need = ['pelvis', 'spine', 'spine2', 'head', 'thighL', 'calfL', 'footL', 'thighR', 'calfR', 'footR', 'upperL', 'foreL', 'handL', 'upperR', 'foreR', 'handR'];
    this.missing = need.filter((k) => X[k] === undefined);
    // roles
    this.fk = {}; // boneIdx -> pose field
    for (const k of ['pelvis', 'spine', 'spine1', 'spine2', 'neck', 'head', 'clavL', 'clavR']) if (X[k] !== undefined) this.fk[X[k]] = k;
    if (X.handL !== undefined) this.fk[X.handL] = 'wristL';
    if (X.handR !== undefined) this.fk[X.handR] = 'wristR';
    this.limbs = {
      legL: { u: X.thighL, m: X.calfL, e: X.footL, kind: 'leg', f: 'footL', rf: 'footRotL', pole: [0.12, 0, 1] },
      legR: { u: X.thighR, m: X.calfR, e: X.footR, kind: 'leg', f: 'footR', rf: 'footRotR', pole: [-0.12, 0, 1] },
      armL: { u: X.upperL, m: X.foreL, e: X.handL, kind: 'arm', f: 'handTL', pf: 'poleL' },
      armR: { u: X.upperR, m: X.foreR, e: X.handR, kind: 'arm', f: 'handTR', pf: 'poleR' },
    };
    this.role = {};
    for (const k in this.limbs) {
      const L = this.limbs[k];
      if (L.u === undefined) continue;
      this.role[L.u] = { limb: L, r: 'u' }; this.role[L.m] = { limb: L, r: 'm' }; this.role[L.e] = { limb: L, r: 'e' };
      const wp = d.wP;
      L.r1 = V3.norm(V3.sub(wp[L.m], wp[L.u])); L.r2 = V3.norm(V3.sub(wp[L.e], wp[L.m]));
      L.l1 = V3.len(V3.sub(wp[L.m], wp[L.u])); L.l2 = V3.len(V3.sub(wp[L.e], wp[L.m]));
    }
    // finger curl axes: finger tips curl toward palm (L palm faces -x, R palm faces +x)
    this.fingers = [];
    for (const s of ['l', 'r']) for (let f = 0; f <= 4; f++) {
      const ia = X[`f${s}${f}a`], ib = X[`f${s}${f}b`], ic = X[`f${s}${f}c`];
      if (ia !== undefined) this.fingers.push({ side: s, f, bones: [ia, ib, ic] });
    }
    this.tongue = []; for (let i = 1; i <= 10; i++) if (X['tongue' + i] !== undefined) this.tongue.push(X['tongue' + i]);
    this.jawBones = LOWER_JAW.map((k) => X[k]).filter((i) => i !== undefined);
    this.out = { q: new Float32Array(this.n * 4), p: new Float32Array(this.n * 3), pset: new Uint8Array(this.n) };
    this.D = new Array(this.n); this.pos = new Array(this.n);
  }
  has(key) { return this.index[key] !== undefined; }

  /** Solve pose -> this.out (q = local quats, p = local positions where pset=1) */
  solve(P) {
    const { n, d, order, out } = this, h = this.height, D = this.D, pos = this.pos, X = this.index;
    const fd = new Array(n); // d_b (delta in parent's rest-aligned frame)
    const T = new Array(n);  // extra model-space translation (relative to parent offset)
    const ik = {};           // per-limb IK results
    const hips = V3.mul(P.hips, h);

    // ---- finger / tongue / jaw FK deltas
    const sideSign = { l: -1, r: 1 };
    for (const F of this.fingers) {
      const fist = F.side === 'l' ? P.fistL : P.fistR, spr = F.side === 'l' ? P.spreadL : P.spreadR, sg = sideSign[F.side];
      const curls = F.f === 0 ? [0.25, 0.45, 0.5] : [1.15, 1.35, 1.0];
      const sp = F.f === 0 ? 0 : [-0.28, -0.1, 0.1, 0.28][F.f - 1];
      const claw = spr > 0 ? spr : 0;
      for (let k = 0; k < 3; k++) {
        const ang = (curls[k] * fist + (F.f === 0 ? 0 : 0.5 * claw * curls[k])) * sg;
        const e = [k === 0 ? sp * spr : 0, F.f === 0 ? -0.35 * fist * sg * (k === 0 ? 1 : 0) : 0, ang];
        fd[F.bones[k]] = VQ.euler(e);
      }
    }
    // jaw (lower mouth bones translate down / back)
    const jawT = {};
    if (P.jaw !== 0) for (const i of this.jawBones) jawT[i] = [0, -0.028 * P.jaw * h, -0.006 * P.jaw * h];
    // tongue: stretch along chain + whip wave
    const tg = this.tongue.length ? this.tongue : null;

    for (let oi = 0; oi < n; oi++) {
      const i = order[oi], p = d.parent[i];
      const Dp = p >= 0 ? D[p] : [0, 0, 0, 1];
      let di = fd[i] || null;
      const R = this.role[i];
      if (X.pelvis === i) di = VQ.euler(P.pelvis);
      else if (this.fk[i] !== undefined && !(R && R.r !== 'e')) {
        const f = this.fk[i];
        if (f !== 'pelvis') di = VQ.euler(P[f]);
      }
      // ---- compute pos[i] (before IK use)
      let off = p >= 0 ? VQ.rot(Dp, V3.sub(d.wP[i], d.wP[p])) : [0, 0, 0];
      let pp = p >= 0 ? V3.add(pos[p], off) : d.wP[i].slice();
      if (X.pelvis === i) pp = V3.add(pp, hips);
      if (jawT[i]) pp = V3.add(pp, VQ.rot(Dp, jawT[i]));
      if (tg) {
        const ti = tg.indexOf(i);
        if (ti >= 0 || i === X.tongueRoot) {
          const s = 1 + P.tongue * 1.6;
          pp = V3.add(p >= 0 ? pos[p] : [0, 0, 0], V3.mul(off, ti >= 0 ? s : 1));
        }
      }
      pos[i] = pp;
      // tongue wave rotation (pure FK, in parent's frame)
      if (tg && tg.indexOf(i) >= 0) {
        const ti = tg.indexOf(i);
        const wv = P.tongueWave, am = (0.06 + 0.22 * P.tongue) * (0.4 + ti / 10);
        const ay = P.tongueAim[0] * 0.09 + Math.sin(wv - ti * 0.7) * am * 0.8;
        const ax = P.tongueAim[1] * 0.09 + Math.cos(wv * 0.8 - ti * 0.6) * am;
        di = VQ.euler([ax, ay, 0]);
      }
      // ---- IK
      if (R) {
        const L = R.limb;
        if (R.r === 'u') {
          const H = pos[i];
          let A, pole;
          if (L.kind === 'leg') {
            A = V3.add(d.wP[L.e], V3.mul(P[L.f], h));
            pole = L.pole;
          } else {
            const cs = X.spine2, Dc = D[cs];
            A = V3.add(pos[cs], VQ.rot(Dc, V3.add(V3.sub(d.wP[L.e], d.wP[cs]), V3.mul(P[L.f], h))));
            pole = V3.norm(VQ.rot(Dc, P[L.pf]));
          }
          const sol = VenomRig.twoBone(H, A, L.l1, L.l2, pole);
          ik[L.u] = sol;
          const inv = VQ.conj(Dp);
          di = VQ.fromTo(L.r1, VQ.rot(inv, sol.n1));
        } else if (R.r === 'm') {
          const sol = ik[L.u];
          const inv = VQ.conj(D[p]);
          di = VQ.fromTo(L.r2, VQ.rot(inv, sol.n2));
        } else if (R.r === 'e' && L.kind === 'leg') {
          di = VQ.mul(VQ.conj(Dp), VQ.euler(P[L.rf]));
        }
      }
      D[i] = di ? VQ.mul(Dp, di) : Dp;
      // ---- output local quaternion / position
      const k4 = i * 4;
      if (di && p >= 0) {
        const Pq = d.wQ[p];
        const lq = VQ.norm(VQ.mul(VQ.conj(Pq), VQ.mul(di, VQ.mul(Pq, d.restQ[i]))));
        out.q[k4] = lq[0]; out.q[k4 + 1] = lq[1]; out.q[k4 + 2] = lq[2]; out.q[k4 + 3] = lq[3];
      } else {
        const r = d.restQ[i];
        out.q[k4] = r[0]; out.q[k4 + 1] = r[1]; out.q[k4 + 2] = r[2]; out.q[k4 + 3] = r[3];
      }
      // position override: local = rest + conj(worldQ_new[p]) * (extra) / unit
      let extra = null;
      if (X.pelvis === i) extra = hips;
      else if (jawT[i]) extra = VQ.rot(Dp, jawT[i]);
      else if (tg && (tg.indexOf(i) >= 0)) {
        const s = P.tongue * 1.6; extra = V3.mul(off, s);
      }
      if (extra && p >= 0 && (extra[0] || extra[1] || extra[2])) {
        const Wp = VQ.mul(Dp, d.wQ[p]);
        const loc = VQ.rot(VQ.conj(Wp), extra);
        const rp = d.restPos[i], u = this.unit;
        out.p[i * 3] = rp[0] + loc[0] / u; out.p[i * 3 + 1] = rp[1] + loc[1] / u; out.p[i * 3 + 2] = rp[2] + loc[2] / u;
        out.pset[i] = 1;
      } else out.pset[i] = 0;
    }
    return out;
  }

  static twoBone(H, A, l1, l2, pole) {
    let v = V3.sub(A, H), dist = V3.len(v);
    const mx = (l1 + l2) * 0.999, mn = Math.abs(l1 - l2) * 1.001 + 1e-5;
    const u = V3.mul(v, 1 / (dist || 1));
    dist = Math.min(mx, Math.max(mn, dist));
    const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    const hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let pp = V3.sub(pole, V3.mul(u, V3.dot(pole, u)));
    if (V3.len(pp) < 1e-5) pp = V3.cross(u, [1, 0, 0]);
    pp = V3.norm(pp);
    const K = V3.add(V3.add(H, V3.mul(u, a)), V3.mul(pp, hh));
    const E = V3.add(H, V3.mul(u, dist));
    return { K, E, n1: V3.norm(V3.sub(K, H)), n2: V3.norm(V3.sub(E, K)) };
  }
}

/* ============================ POSE LIBRARY ============================ */
const venomEase = {
  lin: (u) => u,
  in: (u) => u * u,
  out: (u) => 1 - (1 - u) * (1 - u),
  io: (u) => u * u * (3 - 2 * u),
  snap: (u) => 1 - Math.pow(1 - u, 4),
};
/* key.t is in seconds. key.pose overrides fields on top of the live locomotion pose. */
const VENOM_CLIPS = {
  punchR: { dur: 0.62, impact: 0.28, keys: [
    { t: 0, pose: {} },
    { t: 0.16, ease: 'io', pose: { spine: [0.05, -0.2, 0], spine1: [0.05, -0.14, 0], spine2: [0.05, -0.1, 0], pelvis: [0, -0.12, 0], head: [-0.05, 0.15, 0], handTR: [0.1, 0.22, -0.08], poleR: [-0.5, -0.4, -1], fistR: 1, fistL: 1, handTL: [-0.08, 0.2, 0.12] } },
    { t: 0.28, ease: 'snap', ev: 'impact', pose: { spine: [0.1, 0.3, 0], spine1: [0.08, 0.2, 0], spine2: [0.06, 0.15, 0], pelvis: [0, 0.18, 0], head: [-0.05, -0.3, 0], handTR: [0.28, 0.2, 0.62], poleR: [-0.4, -1, -0.1], fistR: 1, fistL: 1, handTL: [-0.08, 0.2, 0.12], clavR: [0, 0, -0.1] } },
    { t: 0.62, ease: 'io', pose: {} },
  ] },
  punchL: { dur: 0.62, impact: 0.28, keys: [
    { t: 0, pose: {} },
    { t: 0.16, ease: 'io', pose: { spine: [0.05, 0.2, 0], spine1: [0.05, 0.14, 0], spine2: [0.05, 0.1, 0], pelvis: [0, 0.12, 0], head: [-0.05, -0.15, 0], handTL: [-0.1, 0.22, -0.08], poleL: [0.5, -0.4, -1], fistL: 1, fistR: 1, handTR: [0.08, 0.2, 0.12] } },
    { t: 0.28, ease: 'snap', ev: 'impact', pose: { spine: [0.1, -0.3, 0], spine1: [0.08, -0.2, 0], spine2: [0.06, -0.15, 0], pelvis: [0, -0.18, 0], head: [-0.05, 0.3, 0], handTL: [-0.28, 0.2, 0.62], poleL: [0.4, -1, -0.1], fistL: 1, fistR: 1, handTR: [0.08, 0.2, 0.12], clavL: [0, 0, 0.1] } },
    { t: 0.62, ease: 'io', pose: {} },
  ] },
  slash: { dur: 0.78, impact: 0.32, keys: [
    { t: 0, pose: {} },
    { t: 0.2, ease: 'io', pose: { spine: [0.0, 0.25, 0.08], spine1: [0, 0.15, 0.04], pelvis: [0, 0.12, 0], handTR: [0.12, 0.62, -0.2], poleR: [-1, -0.2, -0.4], spreadR: 1, fistR: 0.55, head: [-0.1, 0.1, 0] } },
    { t: 0.34, ease: 'snap', ev: 'impact', pose: { spine: [0.15, -0.3, -0.04], spine1: [0.1, -0.2, 0], pelvis: [0, -0.2, 0], handTR: [0.45, -0.3, 0.55], poleR: [-0.3, -1, 0.3], spreadR: 1, fistR: 0.55, head: [-0.05, -0.25, 0] } },
    { t: 0.78, ease: 'io', pose: {} },
  ] },
  slam: { dur: 1.25, impact: 0.62, keys: [
    { t: 0, pose: {} },
    { t: 0.38, ease: 'io', pose: { hips: [0, -0.05, 0], spine: [-0.22, 0, 0], spine1: [-0.2, 0, 0], spine2: [-0.15, 0, 0], neck: [0.15, 0, 0], head: [0.1, 0, 0], handTL: [0.0, 0.62, 0.1], handTR: [0.0, 0.62, 0.1], poleL: [0.8, 0.2, -1], poleR: [-0.8, 0.2, -1], fistL: 1, fistR: 1, clavL: [0, 0, 0.15], clavR: [0, 0, -0.15], footL: [0.03, 0.0, -0.06], footR: [-0.03, 0.0, -0.06], jaw: 1, tongue: 0.4 } },
    { t: 0.62, ease: 'snap', ev: 'impact', pose: { hips: [0, -0.16, 0.06], spine: [0.3, 0, 0], spine1: [0.22, 0, 0], spine2: [0.16, 0, 0], neck: [-0.3, 0, 0], head: [-0.3, 0, 0], handTL: [0.0, -0.14, 0.3], handTR: [0.0, -0.14, 0.3], poleL: [0.8, -0.2, -1], poleR: [-0.8, -0.2, -1], fistL: 1, fistR: 1, footL: [0.05, 0, 0.06], footR: [-0.05, 0, 0.06], jaw: 1, tongue: 0.2 } },
    { t: 0.85, ease: 'lin', pose: { hips: [0, -0.15, 0.05], spine: [0.3, 0, 0], spine1: [0.22, 0, 0], spine2: [0.16, 0, 0], neck: [-0.3, 0, 0], head: [-0.3, 0, 0], handTL: [0.0, -0.14, 0.3], handTR: [0.0, -0.14, 0.3], poleL: [0.8, -0.2, -1], poleR: [-0.8, -0.2, -1], fistL: 1, fistR: 1, footL: [0.05, 0, 0.06], footR: [-0.05, 0, 0.06] } },
    { t: 1.25, ease: 'io', pose: {} },
  ] },
  roar: { dur: 1.7, impact: 0.55, keys: [
    { t: 0, pose: {} },
    { t: 0.35, ease: 'io', pose: { hips: [0, -0.04, 0], spine: [-0.1, 0, 0], spine1: [-0.12, 0, 0], spine2: [-0.1, 0, 0], neck: [-0.15, 0, 0], head: [-0.25, 0, 0], handTL: [0.18, 0.32, 0.12], handTR: [-0.18, 0.32, 0.12], poleL: [1, -0.1, -0.3], poleR: [-1, -0.1, -0.3], spreadL: 1, spreadR: 1, fistL: 0.5, fistR: 0.5, clavL: [0, 0, 0.12], clavR: [0, 0, -0.12], jaw: 1, tongue: 0.7 } },
    { t: 0.55, ease: 'snap', ev: 'impact', pose: { hips: [0, -0.05, 0], spine: [-0.12, 0, 0], spine1: [-0.14, 0, 0], spine2: [-0.12, 0, 0], neck: [-0.18, 0, 0], head: [-0.3, 0, 0], handTL: [0.22, 0.38, 0.15], handTR: [-0.22, 0.38, 0.15], poleL: [1, -0.1, -0.3], poleR: [-1, -0.1, -0.3], spreadL: 1, spreadR: 1, fistL: 0.6, fistR: 0.6, clavL: [0, 0, 0.14], clavR: [0, 0, -0.14], jaw: 1, tongue: 0.8, tongueAim: [0, 1.5] } },
    { t: 1.25, ease: 'lin', pose: { hips: [0, -0.05, 0], spine: [-0.12, 0, 0], spine1: [-0.14, 0, 0], spine2: [-0.12, 0, 0], neck: [-0.18, 0, 0], head: [-0.3, 0, 0], handTL: [0.22, 0.38, 0.15], handTR: [-0.22, 0.38, 0.15], poleL: [1, -0.1, -0.3], poleR: [-1, -0.1, -0.3], spreadL: 1, spreadR: 1, fistL: 0.6, fistR: 0.6, clavL: [0, 0, 0.14], clavR: [0, 0, -0.14], jaw: 1, tongue: 0.7, tongueAim: [0, 1.5] } },
    { t: 1.7, ease: 'io', pose: {} },
  ] },
  cast: { dur: 0.8, impact: 0.3, keys: [
    { t: 0, pose: {} },
    { t: 0.22, ease: 'out', pose: { spine: [0.1, -0.2, 0], spine1: [0.05, -0.1, 0], handTR: [0.3, 0.38, 0.5], poleR: [-0.5, -1, -0.2], fistR: 0, spreadR: 0.8, handTL: [0.0, 0.18, 0.18], fistL: 1, head: [-0.1, 0.1, 0], jaw: 0.6 } },
    { t: 0.3, ease: 'lin', ev: 'impact', pose: { spine: [0.1, -0.2, 0], spine1: [0.05, -0.1, 0], handTR: [0.3, 0.38, 0.5], poleR: [-0.5, -1, -0.2], fistR: 0, spreadR: 0.8, handTL: [0.0, 0.18, 0.18], fistL: 1, head: [-0.1, 0.1, 0], jaw: 0.6 } },
    { t: 0.55, ease: 'lin', pose: { spine: [0.1, -0.2, 0], spine1: [0.05, -0.1, 0], handTR: [0.3, 0.38, 0.5], poleR: [-0.5, -1, -0.2], fistR: 0, spreadR: 0.8, handTL: [0.0, 0.18, 0.18], fistL: 1, head: [-0.1, 0.1, 0], jaw: 0.6 } },
    { t: 0.8, ease: 'io', pose: {} },
  ] },
  tendrils: { dur: 1.5, impact: 0.35, keys: [
    { t: 0, pose: {} },
    { t: 0.3, ease: 'io', ev: 'impact', pose: { hips: [0, -0.03, 0], spine: [-0.1, 0, 0], spine1: [-0.1, 0, 0], handTL: [0.28, 0.3, 0.12], handTR: [-0.28, 0.3, 0.12], poleL: [1, -0.3, -0.3], poleR: [-1, -0.3, -0.3], spreadL: 1, spreadR: 1, fistL: 0.4, fistR: 0.4, head: [-0.2, 0, 0], jaw: 0.7, tongue: 0.4 } },
    { t: 1.15, ease: 'lin', pose: { hips: [0, -0.03, 0], spine: [-0.1, 0, 0], spine1: [-0.1, 0, 0], handTL: [0.3, 0.32, 0.12], handTR: [-0.3, 0.32, 0.12], poleL: [1, -0.3, -0.3], poleR: [-1, -0.3, -0.3], spreadL: 1, spreadR: 1, fistL: 0.4, fistR: 0.4, head: [-0.2, 0, 0], jaw: 0.7, tongue: 0.3 } },
    { t: 1.5, ease: 'io', pose: {} },
  ] },
  tongueLash: { dur: 0.9, impact: 0.28, keys: [
    { t: 0, pose: {} },
    { t: 0.2, ease: 'io', pose: { spine: [-0.12, 0, 0], neck: [-0.2, 0, 0], head: [-0.25, 0, 0], jaw: 1, tongue: 0.15 } },
    { t: 0.3, ease: 'snap', ev: 'impact', pose: { spine: [0.3, 0, 0], spine1: [0.15, 0, 0], neck: [0.15, 0, 0], head: [0.15, 0, 0], jaw: 1, tongue: 1 } },
    { t: 0.6, ease: 'lin', pose: { spine: [0.3, 0, 0], spine1: [0.15, 0, 0], neck: [0.15, 0, 0], head: [0.15, 0, 0], jaw: 1, tongue: 1 } },
    { t: 0.9, ease: 'io', pose: {} },
  ] },
  shield: { dur: 1.6, impact: 0.3, keys: [
    { t: 0, pose: {} },
    { t: 0.3, ease: 'out', ev: 'impact', pose: { hips: [0, -0.06, 0], spine: [0.15, 0, 0], handTL: [-0.2, 0.42, 0.3], handTR: [0.2, 0.42, 0.3], poleL: [0.4, 0.4, -1], poleR: [-0.4, 0.4, -1], fistL: 1, fistR: 1, head: [0.1, 0, 0], footL: [0.03, 0, 0], footR: [-0.03, 0, 0] } },
    { t: 1.3, ease: 'lin', pose: { hips: [0, -0.06, 0], spine: [0.15, 0, 0], handTL: [-0.2, 0.42, 0.3], handTR: [0.2, 0.42, 0.3], poleL: [0.4, 0.4, -1], poleR: [-0.4, 0.4, -1], fistL: 1, fistR: 1, head: [0.1, 0, 0] } },
    { t: 1.6, ease: 'io', pose: {} },
  ] },
  hit: { dur: 0.5, keys: [
    { t: 0, pose: {} },
    { t: 0.08, ease: 'out', pose: { spine: [-0.25, 0.1, 0.05], spine1: [-0.15, 0, 0], neck: [-0.15, 0, 0], head: [-0.25, 0.2, 0], hips: [0, -0.01, -0.04], handTL: [0.1, 0.1, -0.1], handTR: [-0.1, 0.1, -0.1], jaw: 0.8 } },
    { t: 0.5, ease: 'io', pose: {} },
  ] },
  die: { dur: 1.6, hold: true, keys: [
    { t: 0, pose: {} },
    { t: 0.35, ease: 'out', pose: { hips: [0, -0.12, -0.08], spine: [-0.3, 0, 0.05], spine1: [-0.2, 0, 0], head: [-0.4, 0.2, 0], jaw: 1, handTL: [0.1, 0.1, -0.15], handTR: [-0.1, 0.1, -0.15], footL: [0.05, 0, 0.04], footR: [-0.05, 0, -0.06] } },
    { t: 1.0, ease: 'in', pose: { hips: [0, -0.26, -0.05], spine: [0.4, 0, 0.1], spine1: [0.3, 0, 0], spine2: [0.2, 0, 0], neck: [0.25, 0, 0], head: [0.35, 0.1, 0.1], jaw: 0.3, handTL: [0.0, -0.05, 0.05], handTR: [0.0, -0.05, 0.05], footL: [0.08, 0, 0.1], footR: [-0.08, 0, 0.0], fistL: 0, fistR: 0 } },
    { t: 1.6, ease: 'out', pose: { hips: [0, -0.3, 0], spine: [0.45, 0, 0.1], spine1: [0.35, 0, 0], spine2: [0.25, 0, 0], neck: [0.3, 0, 0], head: [0.4, 0.1, 0.1], jaw: 0.2, handTL: [0.0, -0.1, 0.05], handTR: [0.0, -0.1, 0.05], footL: [0.1, 0, 0.12], footR: [-0.1, 0, 0.0] } },
  ] },
  land: { dur: 0.45, keys: [
    { t: 0, pose: { hips: [0, -0.16, 0], spine: [0.35, 0, 0], spine1: [0.2, 0, 0], handTL: [0.1, 0.1, 0.1], handTR: [-0.1, 0.1, 0.1] } },
    { t: 0.45, ease: 'out', pose: {} },
  ] },
  leap: { dur: 0.5, keys: [
    { t: 0, pose: {} },
    { t: 0.2, ease: 'io', ev: 'impact', pose: { hips: [0, -0.14, -0.03], spine: [0.4, 0, 0], spine1: [0.2, 0, 0], handTL: [0.1, 0.1, -0.2], handTR: [-0.1, 0.1, -0.2], footL: [0.03, 0, 0], footR: [-0.03, 0, 0] } },
    { t: 0.5, ease: 'out', pose: {} },
  ] },
  swingHold: { dur: 0.6, hold: true, keys: [
    { t: 0, pose: {} },
    { t: 0.25, ease: 'out', pose: { hips: [0, -0.02, 0], spine: [-0.1, 0, 0], head: [-0.12, 0, 0], handTR: [0.18, 0.78, 0.15], poleR: [-1, 0, -0.6], spreadR: 1, fistR: 0.3, handTL: [0.12, 0.15, 0.1], footL: [0.04, 0.1, 0.06], footR: [-0.04, 0.06, -0.08], jaw: 0.6, tongue: 0.3 } },
    { t: 0.6, ease: 'lin', pose: { hips: [0, -0.02, 0], spine: [-0.1, 0, 0], head: [-0.12, 0, 0], handTR: [0.18, 0.78, 0.15], poleR: [-1, 0, -0.6], spreadR: 1, fistR: 0.3, handTL: [0.12, 0.15, 0.1], footL: [0.04, 0.1, 0.06], footR: [-0.04, 0.06, -0.08], jaw: 0.6, tongue: 0.3 } },
  ] },
  taunt: { dur: 1.8, keys: [
    { t: 0, pose: {} },
    { t: 0.4, ease: 'io', pose: { spine: [-0.15, 0, 0], head: [-0.2, 0.25, 0.15], handTL: [0.0, 0.0, 0.0], jaw: 0.6, tongue: 0.6, handTR: [-0.1, 0.5, 0.2], poleR: [-1, 0, -0.5], spreadR: 1, fistR: 0.5 } },
    { t: 1.4, ease: 'lin', pose: { spine: [-0.15, 0, 0], head: [-0.2, -0.25, -0.15], jaw: 0.6, tongue: 0.8, handTR: [-0.1, 0.5, 0.2], poleR: [-1, 0, -0.5], spreadR: 1, fistR: 0.5 } },
    { t: 1.8, ease: 'io', pose: {} },
  ] },
};

/* ============================ ANIMATOR =============================== */
class VenomAnimator {
  constructor(rig) {
    this.rig = rig; this.time = 0; this.phase = 0;
    this.move = 0;       // 0..1 smoothed locomotion weight
    this.run = 0;        // 0..1 walk->run blend
    this.air = 0;        // 0..1 airborne blend
    this.crouchAmt = 0; this.rage = 0; this.stealth = 0;
    this.clip = null; this.listeners = [];
    this.alt = 0; this.pose = venomNeutralPose();
    this.prev = venomNeutralPose();
  }
  play(name, speed = 1) {
    const c = VENOM_CLIPS[name]; if (!c) return 0;
    this.clip = { name, def: c, t: 0, speed, fired: new Set() };
    return c.dur / speed;
  }
  isPlaying(name) { return this.clip && (!name || this.clip.name === name); }
  stopClip() { this.clip = null; }
  releaseHold() { if (this.clip && this.clip.def.hold) this.clip = null; }
  on(fn) { this.listeners.push(fn); }
  emit(ev, data) { for (const f of this.listeners) f(ev, data); }

  /** st: {speed (body-heights/s), air (bool), vy (h/s), rage 0..1, crouch 0..1} */
  update(dt, st) {
    dt = Math.min(dt, 0.05);
    this.time += dt; this.vyH = st.vy || 0;
    const sp = Math.max(0, st.speed || 0);
    const k = (a, b) => 1 - Math.exp(-b * dt);
    this.move += ((sp > 0.12 ? 1 : 0) - this.move) * k(0, 9);
    this.run += ((sp > 3.0 ? 1 : 0) - this.run) * k(0, 6);
    this.air += ((st.air ? 1 : 0) - this.air) * k(0, 14);
    this.crouchAmt += ((st.crouch || 0) - this.crouchAmt) * k(0, 10);
    this.rage += ((st.rage || 0) - this.rage) * k(0, 4);
    const S = 0.22 + 0.19 * this.run * Math.min(1, sp / 4.8);
    const f = Math.min(3.4, sp / (4 * Math.max(0.12, S)));
    if (this.move > 0.02) this.phase += dt * f * Math.PI * 2 * (this.air > 0.5 ? 0 : 1);
    let P = this.locomotion(sp, S);
    // one-shot layer
    if (this.clip) {
      const c = this.clip; c.t += dt * c.speed;
      const keys = c.def.keys, T = Math.min(c.t, c.def.dur);
      let a = keys[0], b = keys[keys.length - 1];
      for (let i = 0; i < keys.length - 1; i++) if (T >= keys[i].t && T <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; break; }
      const ka = this.merge(P, a.pose), kb = this.merge(P, b.pose);
      const u = b.t > a.t ? Math.min(1, Math.max(0, (T - a.t) / (b.t - a.t))) : 1;
      P = venomLerpPose(ka, kb, (venomEase[b.ease || 'io'])(u));
      for (const kk of keys) if (kk.ev && !c.fired.has(kk) && c.t >= kk.t) { c.fired.add(kk); this.emit(kk.ev, { clip: c.name }); }
      if (c.t >= c.def.dur) { if (c.def.hold) { c.t = c.def.dur; } else { this.emit('clipEnd', { clip: c.name }); this.clip = null; } }
    }
    this.pose = P;
    return this.rig.solve(P);
  }
  merge(base, over) { const o = venomClonePose(base); for (const k in over) o[k] = Array.isArray(over[k]) ? over[k].slice() : over[k]; return o; }

  locomotion(sp, S) {
    const P = venomNeutralPose(), t = this.time, ph = this.phase;
    const w = this.move, run = this.run, air = this.air, rg = this.rage;
    const br = Math.sin(t * 1.9), br2 = Math.sin(t * 1.1 + 1);
    const cr = this.crouchAmt;
    // ---------- idle (menacing hunch, heavy breathing) ----------
    const idle = {
      hips: [0.0, -0.09 - cr * 0.16 + br * 0.012, 0],
      spine: [0.22 + rg * 0.08, 0.0, 0], spine1: [0.16, br2 * 0.035, 0], spine2: [0.11 + br * 0.035, 0, 0],
      neck: [-0.06, 0, 0], head: [-0.05 + br * 0.015, Math.sin(t * 0.5) * 0.12, 0],
      clavL: [0, 0, 0.05 + br * 0.015 + rg * 0.05], clavR: [0, 0, -0.05 - br * 0.015 - rg * 0.05],
      footL: [0.095, 0, 0.025], footR: [-0.095, 0, -0.025],
      handTL: [0.105, -0.025, 0.15], handTR: [-0.105, -0.025, 0.15],
      fistL: 0.55 + rg * 0.4, fistR: 0.55 + rg * 0.4, spreadL: .38 + rg * 0.55, spreadR: .38 + rg * 0.55,
      jaw: 0.1 + 0.08 * (br + 1) + rg * 0.5, tongue: 0.02 + rg * 0.15, tongueWave: t * (2.2 + rg * 4),
    };
    // ---------- locomotion ----------
    const sw = (u) => (u < 0.5 ? S * (1 - 4 * u) : -S + 2 * S * venomEase.io((u - 0.5) * 2));
    const lift = (u, Lh) => (u < 0.5 ? 0 : Lh * Math.sin(Math.PI * (u - 0.5) * 2));
    const frac = (x) => x - Math.floor(x);
    const uL = frac(ph / (Math.PI * 2)), uR = frac(uL + 0.5);
    const Lh = 0.05 + 0.1 * run;
    const bob = (0.023 + 0.032 * run) * Math.cos(ph * 2);
    const sway = (0.012 + 0.006 * run) * Math.sin(ph);
    const armS = 0.14 + 0.23 * run;
    const arms = Math.cos(ph);
    const loco = {
      hips: [sway, -0.12 - 0.06 * run + bob - cr * 0.12, 0.0],
      pelvis: [0, -Math.cos(ph) * (0.1 + 0.1 * run), Math.sin(ph) * 0.03],
      spine: [0.23 + 0.23 * run, Math.cos(ph) * (0.12 + 0.1 * run), 0],
      spine1: [0.15 + 0.12 * run, Math.cos(ph) * (0.1 + 0.08 * run), 0],
      spine2: [0.06 + 0.06 * run, Math.cos(ph) * 0.06, Math.sin(ph) * -0.03],
      neck: [-0.1 - 0.1 * run, -Math.cos(ph) * 0.1, 0], head: [-0.06 - 0.1 * run, -Math.cos(ph) * 0.05, 0],
      clavL: [0, 0, 0.06], clavR: [0, 0, -0.06],
      footL: [0.10, lift(uL, Lh), sw(uL)], footR: [-0.10, lift(uR, Lh), sw(uR)],
      handTL: [0.10 + 0.07 * run, -0.035 + 0.14 * run, 0.15 - arms * armS],
      handTR: [-0.10 - 0.07 * run, -0.035 + 0.14 * run, 0.15 + arms * armS],
      fistL: 0.7 + 0.3 * run, fistR: 0.7 + 0.3 * run,
      spreadL:.45,spreadR:.45,jaw: 0.20 + 0.55 * run, tongue: 0.03 + 0.2 * run, tongueWave: t * (4 + 4 * run),
    };
    // ---------- airborne ----------
    const vy = (this.vyH || 0);
    const rise = Math.max(-1, Math.min(1, vy / 2.0));
    const airP = {
      hips: [0, -0.02, 0],
      spine: [0.12 + 0.1 * (1 - rise), 0, 0], spine1: [0.1, 0, 0], head: [-0.15, 0, 0],
      footL: [0.04, 0.12 + 0.03 * rise, 0.1 + 0.05 * rise], footR: [-0.04, 0.09, -0.08],
      handTL: [0.24, 0.2 + 0.16 * rise, 0.22], handTR: [-0.24, 0.2 + 0.16 * rise, 0.22],
      poleL: [1, -0.3, -0.5], poleR: [-1, -0.3, -0.5], fistL: 0.8, fistR: 0.8, spreadL: 0.4, spreadR: 0.4, jaw: 0.5, tongue: 0.3,
    };
    const out = venomNeutralPose();
    for (const k in out) {
      const a = idle[k] !== undefined ? idle[k] : out[k], b = loco[k] !== undefined ? loco[k] : a, c = airP[k] !== undefined ? airP[k] : null;
      let v = venomLerpField(a, b, w);
      if (c !== null) v = venomLerpField(v, c, air);
      out[k] = v;
    }
    // extra: arm elbow poles tighten when running
    return out;
  }
}
const VenomCore = { VQ, V3, VenomRig, VenomAnimator, VENOM_CLIPS, VENOM_BONES, venomNeutralPose };


/* =====================================================================
 *  VENOM CHARACTER  (three.js layer)
 *  Model: "Venom (Textured) (Rigged)" by CAPTAAINR – CC BY 4.0
 *         https://sketchfab.com/3d-models/venom-textured-rigged-75864609e3c84ba093ada632eb5b24d5
 *
 *  const venom = await Venom.load('venom.glb', { scene, height: 2.3 });
 *  // each frame:  venom.update(dt)
 *  // move it by changing venom.root.position – walk/run/jump anims follow automatically
 *  venom.attack();  venom.cast('tendrils');  venom.on('hit', e => ...)
 * ===================================================================== */
const _UP = new THREE.Vector3(0, 1, 0);
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const _wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const _rand = (a, b) => a + Math.random() * (b - a);

function _softTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); return t;
}

/* ------------------------ sprite particle pool ------------------------ */
class VenomParticles {
  constructor(parent, max = 260) {
    this.tex = _softTexture(); this.list = []; this.free = [];
    for (let i = 0; i < max; i++) {
      const m = new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false });
      const s = new THREE.Sprite(m); s.visible = false; s.frustumCulled = false; parent.add(s);
      this.free.push(s);
    }
  }
  emit(o) {
    const s = this.free.pop(); if (!s) return;
    s.visible = true; s.position.copy(o.pos);
    s.material.color.set(o.color === undefined ? 0xffffff : o.color);
    s.material.blending = o.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    s.material.opacity = o.opacity === undefined ? 1 : o.opacity;
    const p = { s, vel: o.vel ? o.vel.clone() : new THREE.Vector3(), life: o.life || 0.6, max: o.life || 0.6, s0: o.size0 || 0.2, s1: o.size1 === undefined ? (o.size0 || 0.2) : o.size1, op: s.material.opacity, g: o.gravity || 0, drag: o.drag || 0 };
    s.scale.setScalar(p.s0); this.list.push(p);
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]; p.life -= dt;
      if (p.life <= 0) { p.s.visible = false; this.free.push(p.s); this.list[i] = this.list[this.list.length - 1]; this.list.pop(); continue; }
      const u = 1 - p.life / p.max;
      p.vel.y -= p.g * dt; if (p.drag) p.vel.multiplyScalar(Math.max(0, 1 - p.drag * dt));
      p.s.position.addScaledVector(p.vel, dt);
      p.s.scale.setScalar(p.s0 + (p.s1 - p.s0) * u);
      p.s.material.opacity = p.op * (1 - u * u);
    }
  }
}

/* ------------------------------ tendril ------------------------------ */
class VenomTendril {
  constructor(parent, radius, color) {
    this.N = 28; this.R = 7; this.radius = radius;
    this.base = new THREE.Vector3(); this.tip = new THREE.Vector3(); this.ext = 0;
    this.phase = Math.random() * 6.28; this.wiggle = radius * 5; this.arc = 0; this.freq = 14;
    const N = this.N, R = this.R, geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * R * 3); this.nor = new Float32Array(N * R * 3);
    const idx = [];
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < R; j++) {
      const a = i * R + j, b = i * R + (j + 1) % R, c = (i + 1) * R + j, d = (i + 1) * R + (j + 1) % R;
      idx.push(a, c, b, b, c, d);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    geo.setIndex(idx);
    this.mat = new THREE.MeshStandardMaterial({ color: color || 0x08080c, roughness: 0.22, metalness: 0.45, emissive: 0x1a0636, emissiveIntensity: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    this.mesh.visible = false; parent.add(this.mesh);
    this.pts = Array.from({ length: N }, () => new THREE.Vector3());
  }
  update(time) {
    const { N, R, pts, base, tip } = this;
    const dir = _v1.copy(tip).sub(base); const len = dir.length(); if (len < 1e-4) { this.mesh.visible = false; return; }
    dir.divideScalar(len);
    const side = _v2.crossVectors(dir, _UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
    const up2 = _v3.crossVectors(side, dir).normalize();
    const e = this.ext;
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1), sc = s * e, env = Math.sin(Math.PI * Math.min(1, s * 1.05)) * (0.35 + 0.65 * (1 - e * 0.6));
      const w1 = Math.sin(time * this.freq - s * 8 + this.phase), w2 = Math.cos(time * this.freq * 0.83 - s * 7 + this.phase);
      pts[i].copy(base).addScaledVector(dir, len * sc)
        .addScaledVector(side, this.wiggle * env * w1).addScaledVector(up2, this.wiggle * env * w2 + this.arc * Math.sin(Math.PI * sc) * len);
    }
    // parallel-transport frames
    let nx = side.x, ny = side.y, nz = side.z;
    for (let i = 0; i < N; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)];
      let tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      const d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d;
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
      const s = i / (N - 1), r = this.radius * (1 - 0.9 * Math.pow(s, 1.4)) * (0.35 + 0.65 * Math.min(1, e * 3));
      for (let j = 0; j < R; j++) {
        const ang = (j / R) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
        const ox = nx * ca + bx * sa, oy = ny * ca + by * sa, oz = nz * ca + bz * sa, k = (i * R + j) * 3;
        this.pos[k] = pts[i].x + ox * r; this.pos[k + 1] = pts[i].y + oy * r; this.pos[k + 2] = pts[i].z + oz * r;
        this.nor[k] = ox; this.nor[k + 1] = oy; this.nor[k + 2] = oz;
      }
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
    this.mesh.visible = e > 0.01;
  }
}

/* ------------------------------ Venom ------------------------------- */
class Venom {
  /** source: URL | ArrayBuffer | base64 string.  opts: {scene, height, groundY, castShadow} */
  static async load(source, opts = {}) {
    const loader = new GLTFLoader();
    let buf = source;
    if (typeof source === 'string' && !/^(https?:|\.|\/|blob:|data:)/.test(source) && source.length > 400) {
      const bin = atob(source), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      buf = u8.buffer;
    } else if (typeof source === 'string') {
      const r = await fetch(source); if (!r.ok) throw new Error('Could not load ' + source); buf = await r.arrayBuffer();
    }
    // Some sandboxes/previews block blob: URLs, which GLTFLoader uses for embedded images.
    // So: strip the texture out of the GLB, parse the mesh, then load the PNG through a data: URI.
    let png = null;
    try { const r = Venom._stripTexture(buf); buf = r.glb; png = r.png; } catch (e) { console.warn('[Venom] texture split failed, using default loader path', e); }
    const gltf = await new Promise((res, rej) => loader.parse(buf, '', res, rej));
    const v = new Venom(gltf, opts);
    if (png) await v._applyTexture(png);
    return v;
  }
  static _stripTexture(buf) {
    const dv = new DataView(buf), jl = dv.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
    const binStart = 20 + jl; // chunk header (8) + data
    const binLen = dv.getUint32(binStart, true), bin = new Uint8Array(buf, binStart + 8, binLen);
    if (!json.images || !json.images.length) return { glb: buf, png: null };
    const bv = json.bufferViews[json.images[0].bufferView];
    const png = bin.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    delete json.images; delete json.textures; delete json.samplers;
    (json.materials || []).forEach((m) => { if (m.pbrMetallicRoughness) delete m.pbrMetallicRoughness.baseColorTexture; });
    let js = new TextEncoder().encode(JSON.stringify(json)); const pad = (4 - (js.length % 4)) % 4;
    const jb = new Uint8Array(js.length + pad).fill(0x20); jb.set(js);
    const total = 12 + 8 + jb.length + 8 + binLen, out = new ArrayBuffer(total), o = new DataView(out), u8 = new Uint8Array(out);
    o.setUint32(0, 0x46546c67, true); o.setUint32(4, 2, true); o.setUint32(8, total, true);
    o.setUint32(12, jb.length, true); o.setUint32(16, 0x4e4f534a, true); u8.set(jb, 20);
    const bo = 20 + jb.length; o.setUint32(bo, binLen, true); o.setUint32(bo + 4, 0x004e4942, true); u8.set(bin, bo + 8);
    return { glb: out, png };
  }
  async _applyTexture(png) {
    let s = ''; for (let i = 0; i < png.length; i += 0x8000) s += String.fromCharCode.apply(null, png.subarray(i, i + 0x8000));
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('Venom texture failed to decode')); img.src = 'data:image/png;base64,' + btoa(s); });
    const tex = new THREE.Texture(img); tex.flipY = false; tex.encoding = THREE.sRGBEncoding; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8; tex.needsUpdate = true;
    const mat = this.material; mat.map = tex; mat.emissiveMap = tex; mat.emissive = new THREE.Color(0x000000); mat.emissiveIntensity = 1; mat.needsUpdate = true;
  }

  constructor(gltf, opts = {}) {
    this.opts = opts; this.scene = opts.scene || null;
    this.listeners = {}; this.groundY = opts.groundY || 0;
    const model = gltf.scene; model.updateMatrixWorld(true);
    let sk = null; model.traverse((o) => { if (o.isSkinnedMesh && !sk) sk = o; });
    if (!sk) throw new Error('No skinned mesh in model');
    this.mesh = sk; sk.frustumCulled = false; sk.castShadow = opts.castShadow !== false; sk.receiveShadow = true;
    this.material = Array.isArray(sk.material) ? sk.material[0] : sk.material;
    const mat = this.material;
    mat.roughness = 0.6; mat.metalness = 0.0; if (mat.color) mat.color.set(0xffffff);
    if (mat.map) { mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0x000000); mat.emissiveIntensity = 1; }
    this.bones = sk.skeleton.bones;
    // ---- rig data
    const bones = this.bones, names = [], parent = [], restQ = [], restPos = [], wQ = [], wP = [];
    const tp = new THREE.Vector3(), tq = new THREE.Quaternion(), ts = new THREE.Vector3(); let unit = 1;
    bones.forEach((b, i) => {
      names.push(b.name); parent.push(bones.indexOf(b.parent));
      restQ.push([b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w]); restPos.push([b.position.x, b.position.y, b.position.z]);
      b.matrixWorld.decompose(tp, tq, ts); wQ.push([tq.x, tq.y, tq.z, tq.w]); wP.push([tp.x, tp.y, tp.z]);
      if (/pelvis/i.test(b.name)) unit = ts.x;
    });
    const box = new THREE.Box3().setFromObject(model); let mh = box.max.y - box.min.y;
    if (!(mh > 0.001 && Number.isFinite(mh))) mh = 0.68;
    this.rig = new VenomRig({ names, parent, restQ, restPos, wQ, wP, unit, height: mh });
    this.restPos = restPos.map((p) => new THREE.Vector3(p[0], p[1], p[2])); this.posSet = new Uint8Array(bones.length);
    if (this.rig.missing.length) console.warn('[Venom] bones not found:', this.rig.missing);
    this.anim = new VenomAnimator(this.rig);
    this.anim.on((ev, data) => this._onAnim(ev, data));
    // ---- scene graph
    this.height = opts.height || 2.3; this.k = this.height / mh;
    this.root = new THREE.Group(); this.root.name = 'VenomRoot';
    this.model = new THREE.Group(); this.model.add(model); this.model.scale.setScalar(this.k); this.model.position.y = -box.min.y * this.k; this.root.add(this.model);
    this.fxHost = new THREE.Group(); this.fxHost.name = 'VenomFX'; // world-space effects
    this.fxLocal = new THREE.Group(); this.root.add(this.fxLocal);   // effects that follow the body
    if (this.scene) { this.scene.add(this.root); this.scene.add(this.fxHost); }
    this.particles = new VenomParticles(this.fxHost, opts.preview ? 0 : (opts.particleLimit || 100));
    // ---- state
    this._last = new THREE.Vector3().copy(this.root.position); this._init = false;
    this.vel = new THREE.Vector3(); this.speed = 0; this.autoFace = true; this.yawTarget = 0; this.turnRate = 9;
    this.maxHealth = opts.health || 300; this.health = this.maxHealth; this.dead = false;
    this.rageOn = false; this.stealthOn = false; this.crouch = 0; this.time = 0; this._wasAir = false; this._peakFall = 0;
    this.targets = []; this.projectiles = []; this.tendrils = []; this.rings = []; this.sched = [];
    this.cooldowns = {}; this.comboIdx = 0; this._pending = null; this.swinging = null; this.shield = null; this.timers = {};
    this.powers = {
      tendrils: { label: 'Symbiote Tendrils', key: '1', cd: 5, anim: 'tendrils', icon: '🕸' },
      tongue: { label: 'Tongue Lash', key: '2', cd: 3, anim: 'tongueLash', icon: '👅' },
      blast: { label: 'Needle Volley', key: '3', cd: 2.5, anim: 'cast', icon: '🗡' },
      slam: { label: 'Symbiote Slam', key: '4', cd: 7, anim: 'slam', icon: '💥' },
      shield: { label: 'Symbiote Shield', key: '5', cd: 10, anim: 'shield', icon: '🛡' },
      rage: { label: 'Rage Mode', key: '6', cd: 18, anim: 'roar', icon: '🔥' },
      stealth: { label: 'Camouflage', key: '7', cd: 12, anim: null, icon: '👻' },
      roar: { label: 'Terror Roar', key: '8', cd: 12, anim: 'roar', icon: '😱' },
      leap: { label: 'Predator Leap', key: '9', cd: 4, anim: 'leap', icon: '🦘' },
      swing: { label: 'Tendril Swing', key: '0', cd: 1, anim: 'swingHold', icon: '🪢' },
    };
    this._tendrilR = this.height * 0.02;
    this._tmp = new THREE.Vector3();
  }

  /* ------------------------------ events ------------------------------ */
  on(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); return this; }
  off(type, fn) { const l = this.listeners[type]; if (l) this.listeners[type] = l.filter((f) => f !== fn); return this; }
  emit(type, data) { (this.listeners[type] || []).forEach((f) => f(data)); }

  /* --------------------------- helper getters -------------------------- */
  get yaw() { return this.root.rotation.y; }
  forward(out = new THREE.Vector3()) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  left(out = new THREE.Vector3()) { return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }
  boneWorld(key, out = new THREE.Vector3()) { const i = this.rig.index[key]; if (i === undefined) return out.copy(this.root.position); return this.bones[i].getWorldPosition(out); }
  centerWorld(out = new THREE.Vector3()) { out.copy(this.root.position); out.y += this.height * 0.55; return out; }
  _targetPos(t, out) { if (t.isObject3D) return t.getWorldPosition(out); return out.copy(t.position); }
  _targetRadius(t) { return (t.userData && t.userData.radius) || t.radius || this.height * 0.25; }
  /** nearest target within range (world units) inside a cone (cos of half angle) */
  findTarget(range = this.height * 3, cone = -1) {
    let best = null, bd = 1e9; const f = this.forward(), p = this.root.position;
    for (const t of this.targets) {
      this._targetPos(t, _v1); const dx = _v1.x - p.x, dz = _v1.z - p.z, d = Math.hypot(dx, dz);
      if (d > range || d < 1e-4) continue;
      if ((dx * f.x + dz * f.z) / d < cone) continue;
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  /** turn to look at a world point (smooth) */
  lookAtPoint(v) { this.yawTarget = Math.atan2(v.x - this.root.position.x, v.z - this.root.position.z); }
  faceNow(v) { this.lookAtPoint(v); this.root.rotation.y = this.yawTarget; }

  /* ------------------------- gameplay-level API ------------------------ */
  canAct() { const c = this.anim.clip; return !this.dead && (!c || (!c.def.hold && c.t > c.def.dur * 0.62)); }
  attack() {
    if (!this.canAct()) return false;
    this._breakStealth();
    const t = this.findTarget(this.height * 2.2, -0.3); if (t) { this._targetPos(t, _v1); this.faceNow(_v1); }
    const seq = ['punchR', 'punchL', 'slash']; const name = seq[this.comboIdx % 3]; this.comboIdx++;
    this._comboTimer = 1.2; this._pending = { melee: name }; this.anim.play(name, 1.15);
    return true;
  }
  play(clip, speed = 1) { return this.anim.play(clip, speed); }
  ready(name) { return !(this.cooldowns[name] > 0); }
  cooldownFraction(name) { const p = this.powers[name]; return p ? _clamp((this.cooldowns[name] || 0) / p.cd, 0, 1) : 0; }
  /** cast a power by name. opts: {target, point} */
  cast(name, opts = {}) {
    const p = this.powers[name]; if (!p || !this.ready(name)) return false;
    if (name === 'swing') return this.swing(opts.point || opts.anchor);
    if (name === 'stealth') { this.toggleStealth(); this.cooldowns.stealth = p.cd; return true; }
    if (!this.canAct()) return false;
    if (name !== 'shield' && name !== 'roar' && name !== 'rage') this._breakStealth();
    const t = opts.target || (this.targets.length ? this.findTarget(this.height * 8, -0.2) : null);
    if (t && ['tendrils', 'tongue', 'blast', 'slam', 'leap'].includes(name)) { this._targetPos(t, _v1); this.faceNow(_v1); opts = Object.assign({}, opts, { target: t }); }
    this.cooldowns[name] = p.cd; this._pending = { power: name, opts };
    const dur = this.anim.play(p.anim, 1);
    this.emit('power', { name, phase: 'start' });
    return dur || true;
  }
  toggleStealth(on) {
    this.stealthOn = on === undefined ? !this.stealthOn : on;
    this.emit('power', { name: 'stealth', phase: this.stealthOn ? 'start' : 'end' });
  }
  _breakStealth() { if (this.stealthOn) this.toggleStealth(false); }
  setRage(on) { this.rageOn = on; if (on) this.timers.rage = 10; this.emit('power', { name: 'rage', phase: on ? 'start' : 'end' }); }
  /** take damage (shield absorbs). returns remaining health */
  damage(amount, dir) {
    if (this.dead) return 0;
    if (this.shield) { this.shield.pulse = 1; this.shield.hp -= amount; if (this.shield.hp <= 0) this._dropShield(); this.emit('shake', { intensity: 0.05, time: 0.15 }); return this.health; }
    this.health = Math.max(0, this.health - amount); this.emit('damage', { amount, health: this.health });
    if (this.health <= 0) return this.die();
    if (!this.anim.clip || !this.anim.clip.def.hold) this.anim.play('hit', 1);
    return this.health;
  }
  die() { this.dead = true; this.health = 0; this.rageOn = false; this._dropShield(); this.releaseSwing(); this.anim.play('die', 1); this.emit('death', {}); return 0; }
  revive() { this.dead = false; this.health = this.maxHealth; this.anim.releaseHold(); this.anim.clip = null; }
  /** web-style swing: tendril from hand to world point `anchor` (THREE.Vector3). call releaseSwing() to let go */
  swing(anchor) {
    if (!anchor || this.dead) return false;
    this.releaseSwing(); const T = new VenomTendril(this.fxHost, this._tendrilR * 0.8);
    T.wiggle = this._tendrilR * 0.6; T.freq = 9; this.swinging = { anchor: anchor.clone(), t: 0, tendril: T };
    this.anim.play('swingHold', 1); this.emit('power', { name: 'swing', phase: 'start', anchor: anchor.clone() }); return true;
  }
  releaseSwing() {
    if (!this.swinging) return; const s = this.swinging; this.swinging = null;
    this.tendrils.push({ T: s.tendril, t: 0, retract: true, ext0: s.tendril.ext, dur: 0.25, follow: () => this.boneWorld('handR', _v2) });
    this.anim.releaseHold(); this.emit('power', { name: 'swing', phase: 'end' });
  }

  /* ----------------------------- animation ----------------------------- */
  _onAnim(ev, data) {
    if (ev === 'impact') {
      const pd = this._pending; this._pending = null;
      this.emit('impact', data);
      if (pd && pd.melee) this._meleeHit(pd.melee);
      else if (pd && pd.power) this._firePower(pd.power, pd.opts || {});
    } else if (ev === 'clipEnd') { this._pending = null; }
  }
  _schedule(t, fn) { this.sched.push({ t, fn }); }
  _hitArea(power, { range, cone = -1, damage = 10, knock = 3, radius = 0, stun = 0, pull = 0 }, from) {
    const p = from || this.root.position, f = this.forward(); const hits = [];
    for (const t of this.targets) {
      this._targetPos(t, _v1); const dx = _v1.x - p.x, dz = _v1.z - p.z, dd = Math.hypot(dx, dz), tr = this._targetRadius(t);
      if (dd - tr > range) continue;
      if (cone > -1 && dd > tr && (dx * f.x + dz * f.z) / Math.max(dd, 1e-4) < cone) continue;
      const dir = new THREE.Vector3(dx, 0, dz).normalize();
      const info = { power, target: t, damage, knockback: dir.clone().multiplyScalar(pull ? -knock : knock), point: _v1.clone(), direction: dir, stun, pull: !!pull, rage: this.rageOn };
      if (this.rageOn) info.damage = Math.round(damage * 1.5);
      hits.push(info); this.emit('hit', info);
    }
    return hits;
  }
  _meleeHit(name) {
    const H = this.height, f = this.forward(), c = this.centerWorld();
    const dmg = name === 'slash' ? 18 : 12;
    if (name === 'slash') this._spawnSlash();
    else for (let i = 0; i < 6; i++) this.particles.emit({ pos: c.clone().addScaledVector(f, H * 0.5), vel: new THREE.Vector3(_rand(-1, 1), _rand(0, 1.5), _rand(-1, 1)).addScaledVector(f, 1.5), life: 0.35, size0: H * 0.08, size1: H * 0.02, color: 0xb98cff, add: true });
    this._hitArea(name, { range: H * 0.95, cone: 0.1, damage: dmg, knock: H * 1.2 });
    this.emit('shake', { intensity: 0.03, time: 0.12 });
  }

  _firePower(name, o) {
    const H = this.height;
    switch (name) {
      case 'tendrils': this._fxTendrils(o); break;
      case 'tongue': {
        const tip = this.boneWorld('tongue10', _v1).clone();
        this._schedule(0.0, () => this._hitArea('tongue', { range: H * 1.15, cone: 0.3, damage: 14, knock: H * 2.2, pull: 1 }));
        for (let i = 0; i < 8; i++) this.particles.emit({ pos: tip, vel: new THREE.Vector3(_rand(-1, 1), _rand(-0.5, 1), _rand(-1, 1)).multiplyScalar(H * 0.6), life: 0.4, size0: H * 0.05, size1: 0.01, color: 0xc01a3a, add: false, gravity: 4 });
        break;
      }
      case 'blast': this._fxBlast(o); break;
      case 'slam': this._fxSlam(H * 2.0, 35); break;
      case 'shield': this._raiseShield(); break;
      case 'rage': this.setRage(true); this._spawnRing(this.root.position, H * 1.6, 0xff2a4d, 0.7, 0.09); this.emit('shake', { intensity: 0.12, time: 0.5 }); break;
      case 'roar': this._fxRoar(); break;
      case 'leap': {
        const f = this.forward(); let dist = H * 3.2;
        if (o.target) { this._targetPos(o.target, _v1); dist = Math.min(H * 7, Math.hypot(_v1.x - this.root.position.x, _v1.z - this.root.position.z)); }
        const vH = _clamp(dist / 0.9, H * 2.2, H * 6.5);
        this._leapSlam = true;
        this.emit('leap', { velocity: new THREE.Vector3(f.x * vH, H * 3.3, f.z * vH), slam: true });
        break;
      }
    }
  }

  /* ------------------------------ powers FX ----------------------------- */
  _fxTendrils(o) {
    const H = this.height, f = this.forward(), L = this.left();
    let tpos = null;
    if (o.target) tpos = this._targetPos(o.target, new THREE.Vector3());
    const count = 6;
    for (let i = 0; i < count; i++) {
      const T = new VenomTendril(this.fxHost, this._tendrilR * _rand(0.8, 1.15));
      const k = i - (count - 1) / 2;
      const off = new THREE.Vector3(k * 0.07 * H, 0.1 * H, -0.12 * H); // local (x=left, y=up, z=forward)
      const tip = new THREE.Vector3();
      if (tpos) tip.copy(tpos).addScaledVector(L, k * 0.1 * H).add(new THREE.Vector3(0, _rand(0.2, 0.9) * H * 0.6, 0));
      else tip.copy(this.root.position).addScaledVector(f, H * 2.0).addScaledVector(L, k * 0.4 * H).add(new THREE.Vector3(0, _rand(0.1, 0.9) * H, 0));
      T.arc = _rand(0.08, 0.2); T.wiggle = this._tendrilR * 3.2;
      this.tendrils.push({ T, t: -i * 0.035, off, tip, dur: 1.15, bone: 'spine2' });
    }
    this._schedule(0.22, () => {
      this._hitArea('tendrils', { range: H * 2.3, cone: -0.2, damage: 28, knock: H * 1.6, stun: 0.6 });
      const ep = tpos || this.root.position.clone().addScaledVector(f, H * 1.8).setY(this.groundY + 0.2);
      for (let i = 0; i < 14; i++) this.particles.emit({ pos: ep.clone().setY(ep.y + H * 0.3), vel: new THREE.Vector3(_rand(-1, 1), _rand(0.3, 1.5), _rand(-1, 1)).multiplyScalar(H * 1.2), life: 0.5, size0: H * 0.07, size1: H * 0.01, color: i % 2 ? 0x120018 : 0x9a5cff, add: i % 2 === 0, gravity: 5 });
      this.emit('shake', { intensity: 0.07, time: 0.2 });
    });
  }
  _fxBlast(o) {
    const H = this.height, f = this.forward(), count = 5;
    if (!this._needleGeo) { this._needleGeo = new THREE.ConeGeometry(H * 0.03, H * 0.5, 8); this._needleGeo.rotateX(Math.PI / 2); this._needleMat = new THREE.MeshStandardMaterial({ color: 0x050508, roughness: 0.25, metalness: 0.6, emissive: 0x0a0a14, emissiveIntensity: 0.4 }); }
    let aim = null;
    if (o.target) { aim = this._targetPos(o.target, new THREE.Vector3()); aim.y += H * 0.45; }
    for (let i = 0; i < count; i++) this._schedule(i * 0.045, () => {
      const start = this.boneWorld('handR', new THREE.Vector3());
      const dir = aim ? aim.clone().sub(start).normalize() : f.clone();
      const k = i - (count - 1) / 2;
      dir.addScaledVector(this.left(), k * 0.09).add(new THREE.Vector3(0, _rand(-0.03, 0.05), 0)).normalize();
      start.addScaledVector(dir, H * 0.3);
      const m = new THREE.Mesh(this._needleGeo, this._needleMat); m.castShadow = true; m.position.copy(start);
      this.fxHost.add(m); m.lookAt(start.clone().add(dir));
      const pr = { pos: m.position, vel: dir.multiplyScalar(H * 7), life: 1.4, r: H * 0.08, mesh: m, damage: 8, needle: true };
      this.projectiles.push(pr); this.emit('projectile', pr);
    });
  }
  _explode(pos, scale = 1, color = 0x9a5cff) {
    const H = this.height;
    for (let i = 0; i < 22; i++) this.particles.emit({ pos, vel: new THREE.Vector3(_rand(-1, 1), _rand(-0.2, 1.2), _rand(-1, 1)).normalize().multiplyScalar(H * _rand(0.6, 2.4) * scale), life: _rand(0.35, 0.8), size0: H * 0.2 * scale, size1: H * 0.02, color: i % 3 ? color : 0xffffff, add: true, drag: 2 });
    for (let i = 0; i < 12; i++) this.particles.emit({ pos, vel: new THREE.Vector3(_rand(-1, 1), _rand(0, 1), _rand(-1, 1)).multiplyScalar(H * 1.2 * scale), life: _rand(0.5, 1.0), size0: H * 0.16 * scale, size1: H * 0.3 * scale, color: 0x08040f, add: false, opacity: 0.8, gravity: -0.5, drag: 1.5 });
    this._spawnRing(pos, H * 0.9 * scale, color, 0.35, 0.05);
  }
  _needleSplat(pos) {
    const H = this.height;
    for (let i = 0; i < 8; i++) this.particles.emit({ pos, vel: new THREE.Vector3(_rand(-1, 1), _rand(0, 1.2), _rand(-1, 1)).multiplyScalar(H * 0.9), life: _rand(0.3, 0.6), size0: H * 0.07, size1: H * 0.02, color: i % 5 === 0 ? 0x6b6b7a : 0x040406, add: false, opacity: 0.9, gravity: 6 });
  }
  _spawnRing(pos, radius, color, dur = 0.5, thick = 0.08, vertical = false) {
    const geo = new THREE.RingGeometry(1 - thick, 1, 56);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    if (!vertical) m.rotation.x = -Math.PI / 2; m.position.copy(pos); if (!vertical) m.position.y = Math.max(this.groundY + 0.06, pos.y);
    m.scale.setScalar(0.05); this.fxHost.add(m); this.rings.push({ m, t: 0, dur, radius });
  }
  _fxSlam(radius, damage) {
    const H = this.height, p = this.root.position.clone(); p.y = this.groundY;
    this._spawnRing(p, radius, 0x8a3cff, 0.55, 0.12); this._spawnRing(p, radius * 0.7, 0xffffff, 0.4, 0.05);
    for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, sp = _rand(0.8, 3.2) * H; this.particles.emit({ pos: p.clone().setY(p.y + 0.1), vel: new THREE.Vector3(Math.cos(a) * sp, _rand(0.5, 2.2) * H * 0.6, Math.sin(a) * sp), life: _rand(0.5, 1.1), size0: H * 0.12, size1: H * 0.3, color: i % 4 ? 0x1b1424 : 0x9a5cff, add: i % 4 === 0, opacity: 0.8, gravity: 4, drag: 1.4 }); }
    this._hitArea('slam', { range: radius, damage, knock: H * 3.2, stun: 1.0 });
    this.emit('shake', { intensity: 0.28, time: 0.5 });
  }
  _fxRoar() {
    const H = this.height, p = this.root.position.clone(); p.y = this.groundY + 0.1;
    for (let i = 0; i < 3; i++) this._schedule(i * 0.18, () => this._spawnRing(p.clone().setY(p.y + H * 0.45), H * 3.2, 0xb48cff, 0.9, 0.04));
    const hp = this.boneWorld('head', new THREE.Vector3());
    const f = this.forward();
    for (let i = 0; i < 18; i++) this.particles.emit({ pos: hp.clone().addScaledVector(f, H * 0.2), vel: new THREE.Vector3(_rand(-0.4, 0.4), _rand(-0.2, 0.4), _rand(-0.4, 0.4)).addScaledVector(f, _rand(2, 5)).multiplyScalar(H * 0.8), life: 0.7, size0: H * 0.12, size1: H * 0.35, color: 0x7a2cff, add: true, opacity: 0.6 });
    this._hitArea('roar', { range: H * 3.4, damage: 6, knock: H * 2.0, stun: 2.0 });
    this.emit('shake', { intensity: 0.2, time: 0.9 });
  }
  _raiseShield() {
    const H = this.height;
    if (!this._shieldMat) {
      this._shieldMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
        uniforms: { uTime: { value: 0 }, uPulse: { value: 0 }, uOp: { value: 0 } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); vP=position; gl_Position=projectionMatrix*mv; }',
        fragmentShader: 'uniform float uTime; uniform float uPulse; uniform float uOp; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.2); float w=0.5+0.5*sin(vP.y*14.0+vP.x*9.0-uTime*3.0)*sin(vP.z*11.0+uTime*2.0); vec3 c=mix(vec3(0.03,0.0,0.08),vec3(0.62,0.35,1.0),f*0.9+uPulse*0.5); float a=(0.28+f*0.75+w*0.18+uPulse*0.5)*uOp; gl_FragColor=vec4(c,clamp(a,0.0,0.95)); }',
      });
    }
    this._dropShield(true);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(H * 0.68, 32, 20), this._shieldMat);
    mesh.position.y = H * 0.5; mesh.scale.setScalar(0.2); this.fxLocal.add(mesh);
    this.shield = { mesh, t: 0, life: 5, hp: 120, pulse: 0 };
    this.emit('power', { name: 'shield', phase: 'start' });
  }
  _dropShield(silent) {
    if (!this.shield) return;
    this.fxLocal.remove(this.shield.mesh); this.shield.mesh.geometry.dispose(); this.shield = null;
    if (!silent) this.emit('power', { name: 'shield', phase: 'end' });
  }
  _spawnSlash() {
    const H = this.height, g = new THREE.Mesh(new THREE.RingGeometry(0.62, 1.0, 36, 1, 0.2, 2.3), new THREE.MeshBasicMaterial({ color: 0xe2ccff, transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.position.set(0, H * 0.62, H * 0.55); g.rotation.z = _rand(-0.5, 0.5) - 0.4; g.scale.setScalar(H * 0.5); this.fxLocal.add(g);
    this.rings.push({ m: g, t: 0, dur: 0.28, radius: H * 0.95, local: true, flat: true });
    for (let i = 0; i < 3; i++) { const claw = new THREE.Mesh(new THREE.PlaneGeometry(H * 0.9, H * 0.018), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); claw.position.set((i - 1) * H * 0.07, H * 0.62 + (i - 1) * H * 0.03, H * 0.7); claw.rotation.z = g.rotation.z + 0.9; this.fxLocal.add(claw); this.rings.push({ m: claw, t: 0, dur: 0.22, radius: 1, local: true, fade: true }); }
  }

  /* --------------------------- per-frame update --------------------------- */
  update(dt) {
    dt = Math.min(Math.max(dt, 1e-4), 0.05); this.time += dt;
    const r = this.root, p = r.position, H = this.height;
    if (!this._init) { this._last.copy(p); this._init = true; }
    this.vel.set((p.x - this._last.x) / dt, (p.y - this._last.y) / dt, (p.z - this._last.z) / dt); this._last.copy(p);
    const sp = Math.hypot(this.vel.x, this.vel.z); this.speed += (sp - this.speed) * Math.min(1, dt * 12);
    if (this.autoFace && sp > 0.4 && !this.dead && !this.swinging) this.yawTarget = Math.atan2(this.vel.x, this.vel.z);
    const dy = _wrapAngle(this.yawTarget - r.rotation.y), step = this.turnRate * dt; r.rotation.y += _clamp(dy, -step, step);
    // air / landing
    const air = p.y > this.groundY + 0.08 && !this.dead;
    if (air) this._peakFall = Math.max(this._peakFall, -this.vel.y);
    if (this._wasAir && !air) {
      this.emit('land', { speed: this._peakFall });
      if (this._peakFall > H * 1.4) { this.anim.play('land', 1); if (this._leapSlam) { this._fxSlam(H * 1.6, 25); } }
      this._leapSlam = false; this._peakFall = 0;
    }
    this._wasAir = air;
    // combo timer
    if (this._comboTimer > 0) { this._comboTimer -= dt; if (this._comboTimer <= 0) this.comboIdx = 0; }
    // timers / cooldowns
    for (const k in this.cooldowns) if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    if (this.rageOn && this.timers.rage !== undefined) { this.timers.rage -= dt; if (this.timers.rage <= 0) this.setRage(false); }
    if (this.stealthOn) { this.timers.stealth = (this.timers.stealth === undefined ? 7 : this.timers.stealth) - dt; if (this.timers.stealth <= 0) { this.toggleStealth(false); } } else this.timers.stealth = undefined;
    // animate bones
    const o = this.anim.update(dt, { speed: this.speed / H, air, vy: this.vel.y / H, rage: this.rageOn ? 1 : 0, crouch: this.crouch });
    const rig = this.rig, bones = this.bones;
    for (let i = 0; i < bones.length; i++) {
      bones[i].quaternion.set(o.q[i * 4], o.q[i * 4 + 1], o.q[i * 4 + 2], o.q[i * 4 + 3]);
      if (o.pset[i]) { bones[i].position.set(o.p[i * 3], o.p[i * 3 + 1], o.p[i * 3 + 2]); this.posSet[i] = 1; }
      else if (this.posSet[i]) { bones[i].position.copy(this.restPos[i]); this.posSet[i] = 0; }
    }
    r.updateMatrixWorld(true);
    if (!this.opts.preview) this._updateFX(dt);
  }

  _updateFX(dt) {
    const H = this.height, T = this.time, mat = this.material;
    // scheduled callbacks
    for (let i = this.sched.length - 1; i >= 0; i--) { const s = this.sched[i]; s.t -= dt; if (s.t <= 0) { this.sched.splice(i, 1); s.fn(); } }
    // rage look + particles
    const rg = this.anim.rage;
    if (mat.emissiveMap) { mat.emissive.setRGB(1.0, 0.12, 0.3); mat.emissiveIntensity = rg * (0.55 + 0.25 * Math.sin(T * 7)); }
    if (!this.rageLight) { this.rageLight = new THREE.PointLight(0xa040ff, 0, H * 3, 2); this.rageLight.position.set(0, H * 0.6, H * 0.3); this.fxLocal.add(this.rageLight); }
    this.rageLight.intensity = rg * (6 + 3 * Math.sin(T * 9)) * H * 0.4;
    if (this.rageOn && !this.dead) {
      this._rageAcc = (this._rageAcc || 0) + dt * 70;
      while (this._rageAcc > 1) {
        this._rageAcc -= 1;
        const keys = ['spine2', 'spine1', 'upperL', 'upperR', 'head', 'handL', 'handR', 'thighL', 'thighR'], b = this.boneWorld(keys[(Math.random() * keys.length) | 0], new THREE.Vector3());
        b.x += _rand(-1, 1) * H * 0.07; b.z += _rand(-1, 1) * H * 0.07;
        if (Math.random() < 0.7) this.particles.emit({ pos: b, vel: new THREE.Vector3(_rand(-0.3, 0.3), _rand(0.5, 1.4), _rand(-0.3, 0.3)).multiplyScalar(H * 0.7), life: _rand(0.6, 1.1), size0: H * 0.09, size1: H * 0.2, color: 0x050208, add: false, opacity: 0.85 });
        else this.particles.emit({ pos: b, vel: new THREE.Vector3(_rand(-0.4, 0.4), _rand(0.8, 1.6), _rand(-0.4, 0.4)).multiplyScalar(H * 0.7), life: _rand(0.3, 0.6), size0: H * 0.05, size1: H * 0.01, color: 0xb25cff, add: true });
      }
    }
    // stealth
    const wantOp = this.stealthOn ? 0.1 : 1; this._op = this._op === undefined ? 1 : this._op; this._op += (wantOp - this._op) * Math.min(1, dt * 6);
    const trans = this._op < 0.985; mat.transparent = trans; mat.opacity = this._op; mat.depthWrite = !trans || this._op > 0.5;
    if (this.stealthOn && Math.random() < 0.6) { const b = this.boneWorld(['spine2', 'thighL', 'thighR', 'head', 'upperL', 'upperR'][(Math.random() * 6) | 0], new THREE.Vector3()); this.particles.emit({ pos: b, vel: new THREE.Vector3(_rand(-1, 1), _rand(-0.2, 1), _rand(-1, 1)).multiplyScalar(H * 0.3), life: 0.5, size0: H * 0.05, size1: H * 0.01, color: 0x7a5cff, add: true, opacity: 0.6 }); }
    // shield
    if (this.shield) {
      const s = this.shield; s.t += dt; s.pulse = Math.max(0, s.pulse - dt * 3);
      const grow = Math.min(1, s.t / 0.25); s.mesh.scale.setScalar(0.2 + 0.8 * (1 - Math.pow(1 - grow, 3)) + 0.015 * Math.sin(T * 10));
      const fade = s.t > s.life - 0.5 ? (s.life - s.t) / 0.5 : 1;
      this._shieldMat.uniforms.uTime.value = T; this._shieldMat.uniforms.uPulse.value = s.pulse; this._shieldMat.uniforms.uOp.value = Math.max(0, fade) * grow;
      if (s.t >= s.life) this._dropShield();
    }
    // tendrils
    for (let i = this.tendrils.length - 1; i >= 0; i--) {
      const d = this.tendrils[i]; d.t += dt; const T2 = d.T;
      let e;
      if (d.retract) { e = d.ext0 * (1 - _clamp(d.t / d.dur, 0, 1)); if (d.follow) T2.base.copy(d.follow()); }
      else {
        const u = d.t / d.dur; const out = _clamp(d.t / 0.2, 0, 1), back = _clamp((u - 0.62) / 0.38, 0, 1);
        e = out * (1 - back * back); e = d.t < 0 ? 0 : e;
        this.boneWorld(d.bone, T2.base); const f = this.forward(), L = this.left();
        T2.base.addScaledVector(L, d.off.x).addScaledVector(_UP, d.off.y).addScaledVector(f, d.off.z);
      }
      if (d.tip) T2.tip.copy(d.tip);
      T2.ext = e; T2.update(this.time);
      if (d.t >= (d.dur || 1) || (d.retract && d.t >= d.dur)) { this.fxHost.remove(T2.mesh); T2.mesh.geometry.dispose(); T2.mat.dispose(); this.tendrils.splice(i, 1); }
    }
    if (this.swinging) {
      const s = this.swinging; s.t += dt; const T2 = s.tendril; this.boneWorld('handR', T2.base); T2.tip.copy(s.anchor);
      T2.ext = _clamp(s.t / 0.18, 0, 1); T2.wiggle = this._tendrilR * 0.5 * (1 - T2.ext * 0.8); T2.update(this.time);
    }
    // projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i]; pr.life -= dt; pr.pos.addScaledVector(pr.vel, dt);
      if (pr.needle) { if (Math.random() < 0.5) this.particles.emit({ pos: pr.pos, vel: new THREE.Vector3(_rand(-1, 1), _rand(-1, 1), _rand(-1, 1)).multiplyScalar(H * 0.1), life: 0.3, size0: H * 0.06, size1: H * 0.01, color: 0x050508, add: false, opacity: 0.8 }); }
      else if (Math.random() < 0.9) this.particles.emit({ pos: pr.pos, vel: new THREE.Vector3(_rand(-1, 1), _rand(-1, 1), _rand(-1, 1)).multiplyScalar(H * 0.2), life: 0.35, size0: H * 0.18, size1: H * 0.02, color: Math.random() < 0.5 ? 0x7a2cff : 0x0a0010, add: Math.random() < 0.5, opacity: 0.8 });
      let hit = pr.life <= 0 || pr.pos.y < this.groundY + 0.1;
      if (!hit) for (const t of this.targets) { this._targetPos(t, _v2); _v2.y += H * 0.45; if (_v2.distanceTo(pr.pos) < this._targetRadius(t) + pr.r + H * 0.3) { hit = true; break; } }
      if (hit) {
        if (pr.needle) this._needleSplat(pr.pos.clone());
        else this._explode(pr.pos.clone(), 1);
        this._hitArea('blast', { range: H * (pr.needle ? 0.45 : 0.9), damage: pr.damage, knock: H * (pr.needle ? 0.8 : 2.4), stun: 0.25 }, pr.pos);
        this.emit('shake', { intensity: 0.03, time: 0.1 });
        this.fxHost.remove(pr.mesh); if (pr.mesh.children) pr.mesh.children.forEach((c) => c.material.dispose()); this.projectiles.splice(i, 1);
      }
    }
    // rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.t += dt; const u = _clamp(r.t / r.dur, 0, 1);
      if (r.flat || r.fade) { r.m.material.opacity = (1 - u) * 0.95; if (r.flat) r.m.scale.setScalar(r.radius * (0.45 + 0.9 * (1 - Math.pow(1 - u, 2)))); }
      else { r.m.scale.setScalar(Math.max(0.05, r.radius * (1 - Math.pow(1 - u, 3)))); r.m.material.opacity = 0.9 * (1 - u); }
      if (u >= 1) { (r.local ? this.fxLocal : this.fxHost).remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.rings.splice(i, 1); }
    }
    this.particles.update(dt);
  }

  /** Remove everything from the scene */
  dispose() { if (this.root.parent) this.root.parent.remove(this.root); if (this.fxHost.parent) this.fxHost.parent.remove(this.fxHost); }
}



Venom.prototype.poseOnly=function(dt, {speed=0,air=false,vy=0,web=false}={}){
 if(web&&!this.anim.isPlaying('swingHold'))this.anim.play('swingHold');
 else if(!web&&this.anim.isPlaying('swingHold'))this.anim.releaseHold();
 const o=this.anim.update(Math.max(.001,Math.min(.05,dt)),{speed:speed/this.height,air,vy:vy/this.height,rage:0,crouch:0});
 for(let i=0;i<this.bones.length;i++){const b=this.bones[i];b.quaternion.fromArray(o.q,i*4);if(o.pset[i]){b.position.fromArray(o.p,i*3);this.posSet[i]=1}else if(this.posSet[i]){b.position.copy(this.restPos[i]);this.posSet[i]=0}}
};
window.VenomKit=Venom;

})(window.THREE);
