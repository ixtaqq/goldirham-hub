// Strikes the coin. Text is drawn to a canvas as a height mask, blurred on the
// GPU into a bevel, and turned into normal, albedo and roughness maps.
import {
  ACESFilmicToneMapping,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DataTexture,
  Group,
  HalfFloatType,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NoColorSpace,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  UnsignedByteType,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

const FACE = '"Hanken Grotesk", system-ui, sans-serif';
const TAU = Math.PI * 2;

const GOLD = new Color().setRGB(1.0, 0.66, 0.2, LinearSRGBColorSpace);
const SILVER = new Color().setRGB(0.98, 1.1, 1.3, LinearSRGBColorSpace);

/* ---------- the die: a rim, a number, and one small line ---------- */
function drawDie(size, { lines, unit, small }) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 1024, size / 1024);
  ctx.textAlign = "center";
  ctx.strokeStyle = ctx.fillStyle = "#f00";

  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.arc(0, 0, 497, 0, TAU);
  ctx.stroke();

  // Large enough to read, small enough to stay clear of the rim.
  let px = small ? 520 : unit ? 460 : 190;
  const room = small ? 790 : unit ? 740 : 700;
  const face = (n) => (ctx.font = `700 ${n}px ${FACE}`);
  face(px);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  px = Math.min(px, (px * room) / widest);
  face(px);
  const lead = px * 1.02;
  const top = px * 0.35 - ((lines.length - 1) * lead) / 2 - (unit ? 44 : 0);
  lines.forEach((line, i) => ctx.fillText(line, 0, top + i * lead));
  if (unit) {
    face(72);
    ctx.letterSpacing = "2px";
    ctx.fillText(unit, 0, top + 128);
  }
  return c;
}

/* ---------- the press: mask to maps ---------- */
const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BLUR = `varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
void main(){ vec4 s = vec4(0.0); float w = 0.0;
  for (int i = -8; i <= 8; i++) { float x = float(i); float g = exp(-x * x / 24.0); s += texture2D(t, vUv + d * x) * g; w += g; }
  gl_FragColor = s / w; }`;
const HEIGHT = `float height(vec2 p){ vec4 a = texture2D(tight, p); vec4 b = texture2D(wide, p); return a.r * 0.72 + b.r * 0.36; }`;
const NORMAL = `varying vec2 vUv; uniform sampler2D tight; uniform sampler2D wide; uniform float px; uniform float depth;
${HEIGHT}
void main(){ vec2 e = vec2(px, 0.0);
  float dx = height(vUv + e.xy) - height(vUv - e.xy);
  float dy = height(vUv + e.yx) - height(vUv - e.yx);
  vec2 c = vUv * 2.0 - 1.0;
  vec3 n = normalize(vec3(-dx * depth + c.x * 0.05, -dy * depth + c.y * 0.05, 1.0));
  gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }`;
const TONE = `varying vec2 vUv; uniform sampler2D tight; uniform sampler2D wide;
void main(){ vec4 a = texture2D(tight, vUv); vec4 b = texture2D(wide, vUv);
  float cavity = clamp((b.r - a.r) * 1.7, 0.0, 1.0);
  float up = smoothstep(0.25, 0.85, a.r);
  float alb = mix(0.56, 1.0, up) * (1.0 - cavity * 0.62);
  gl_FragColor = vec4(alb, alb, alb, 1.0); }`;
const ROUGH = `varying vec2 vUv; uniform sampler2D tight;
void main(){ vec4 a = texture2D(tight, vUv); float up = smoothstep(0.25, 0.85, a.r);
  float r = mix(0.46, 0.25, up);
  gl_FragColor = vec4(1.0, r, 1.0, 1.0); }`;

function createPress(renderer) {
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const scene = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2));
  scene.add(quad);
  const mat = (fragmentShader, uniforms) =>
    new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const blur = mat(BLUR, { t: { value: null }, d: { value: new Vector2() } });
  const normal = mat(NORMAL, { tight: { value: null }, wide: { value: null }, px: { value: 0 }, depth: { value: 0 } });
  const tone = mat(TONE, { tight: { value: null }, wide: { value: null } });
  const rough = mat(ROUGH, { tight: { value: null }, wide: { value: null } });
  const target = (size, type) =>
    new WebGLRenderTarget(size, size, { type, format: RGBAFormat, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  const pass = (material, to) => {
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(scene, cam);
  };

  return function strike(size, die) {
    const src = new CanvasTexture(drawDie(size, die));
    src.colorSpace = NoColorSpace;
    src.minFilter = LinearFilter;
    src.generateMipmaps = false;
    const [a, tight, b, wide] = [0, 1, 2, 3].map(() => target(size, HalfFloatType));
    const step = (from, dx, dy, to) => {
      blur.uniforms.t.value = from;
      blur.uniforms.d.value.set(dx / size, dy / size);
      pass(blur, to);
    };
    const s = size / 1024;
    step(src, 0.5 * s, 0, a);
    step(a.texture, 0, 0.5 * s, tight);
    step(src, 1.9 * s, 0, b);
    step(b.texture, 0, 1.9 * s, wide);

    const maps = [normal, tone, rough].map((m) => {
      m.uniforms.tight.value = tight.texture;
      m.uniforms.wide.value = wide.texture;
      if (m === normal) {
        m.uniforms.px.value = 1 / size;
        m.uniforms.depth.value = 6.2 * s;
      }
      const out = new WebGLRenderTarget(size, size, {
        type: UnsignedByteType,
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
        magFilter: LinearFilter,
        anisotropy: 8,
      });
      pass(m, out);
      return out;
    });
    renderer.setRenderTarget(null);
    for (const t of [a, tight, b, wide]) t.dispose();
    src.dispose();
    return { normal: maps[0].texture, tone: maps[1].texture, rough: maps[2].texture };
  };
}

/* ---------- the light: softboxes baked into an environment ---------- */
function createStudio(renderer) {
  const room = new Scene();
  const box = (color, power, w, h, x, y, z) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: new Color("#4a3c30"), side: BackSide })));
  box("#fff4e0", 9, 9, 4, -3, 8, 5);
  box("#ffffff", 7, 2.2, 10, -9, 1, 2);
  box("#ffe3b8", 5, 1.4, 9, 9, 0, 3);
  // What the flat of the coin faces: bright above, falling away below.
  box("#fff6e6", 4.2, 9, 3.2, -1.5, 5, 8.6);
  box("#fff0d8", 1.9, 9, 2.6, 0, 1.6, 9.6);
  box("#8a5f2c", 0.9, 10, 3, 1, -2.6, 9.2);
  box("#c98a3a", 1.6, 12, 4, 0, -9, 3);
  const pm = new PMREMGenerator(renderer);
  const env = pm.fromScene(room, 0.03).texture;
  pm.dispose();
  return env;
}

// Tangents that run round the face give the turning "cartwheel" sheen of struck metal.
function cartwheelMap() {
  const n = 128;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = Math.atan2(y - n / 2 + 0.5, x - n / 2 + 0.5);
      const i = (y * n + x) * 4;
      data[i] = (-Math.sin(a) * 0.5 + 0.5) * 255;
      data[i + 1] = (Math.cos(a) * 0.5 + 0.5) * 255;
      data[i + 2] = 255;
      data[i + 3] = 255;
    }
  const t = new DataTexture(data, n, n, RGBAFormat);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

/* ---------- a coin body ---------- */
const THICK = 0.13;

function createBody(env, wheel) {
  const group = new Group();
  const metal = (color) =>
    new MeshPhysicalMaterial({ color, metalness: 1, roughness: 1, envMap: env, envMapIntensity: 1, anisotropy: 0.55, anisotropyMap: wheel });
  const front = new Mesh(new CircleGeometry(0.985, 160), metal(GOLD));
  front.position.z = THICK / 2;
  const back = new Mesh(new CircleGeometry(0.985, 160), metal(SILVER));
  back.position.z = -THICK / 2;
  back.rotation.x = Math.PI;
  const h = THICK / 2;
  const profile = [
    [0.984, -h],
    [0.996, -h + 0.006],
    [1, -h + 0.018],
    [1, h - 0.018],
    [0.996, h - 0.006],
    [0.984, h],
  ].map(([x, y]) => new Vector2(x, y));
  const edge = new Mesh(
    new LatheGeometry(profile, 200),
    new MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.3, envMap: env }),
  );
  edge.rotation.x = Math.PI / 2;
  group.add(front, back, edge);
  const dress = (mesh, maps) => {
    const m = mesh.material;
    const fresh = !m.normalMap;
    m.normalMap = maps.normal;
    m.map = maps.tone;
    m.roughnessMap = maps.rough;
    if (fresh) m.needsUpdate = true;
  };
  return { group, setFront: (m) => dress(front, m), setBack: (m) => dress(back, m) };
}

/* ---------- the mint ---------- */
export async function createMint(canvas, { size = 1024 } = {}) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  // The dies need the real typeface; a fallback face would strike the wrong letters.
  await document.fonts.load(`700 100px "Hanken Grotesk"`, "0123456789").catch(() => {});

  renderer.setClearColor(0, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = SRGBColorSpace;

  const strike = createPress(renderer);
  const body = createBody(createStudio(renderer), cartwheelMap());
  const scene = new Scene();
  scene.add(body.group);
  // The canvas is 1.5 coin diameters across, so a turning coin never clips.
  const camera = new PerspectiveCamera(20, 1, 0.1, 50);
  camera.position.z = 1.5 / Math.tan((10 * Math.PI) / 180);

  const dies = new Map();
  const die = (spec) => {
    const key = JSON.stringify(spec);
    if (!dies.has(key)) dies.set(key, strike(spec.small ? size / 2 : size, spec));
    return dies.get(key);
  };
  return {
    body,
    prepare: die,
    wear({ front, back }) {
      body.setFront(die(front));
      body.setBack(die(back));
    },
    setSize(px, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(px, px, false);
    },
    render: () => renderer.render(scene, camera),
  };
}
