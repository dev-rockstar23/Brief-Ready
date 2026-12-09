import * as THREE from "three";

const TILE_ROWS = 10;
const TILE_COLS = 20;
const TILE_GAP = 0.14;
const WAVE_SPEED = 0.00055;
const HOVER_RADIUS = 2.8;      // world-space radius of the hover "push"
const HOVER_LIFT = 2.2;        // max units a tile rises under the cursor
const IDLE_AMPLITUDE = 0.38;   // gentle background wave height
const AMBIENT_OPACITY = 0.13;  // resting tile opacity
const HOVER_OPACITY = 0.72;    // tile opacity at cursor centre

/**
 * Creates an interactive rising-tile Three.js scene.
 * Returns { dispose() }.
 */
export function createTileScene(canvas) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── Renderer ─────────────────────────────────────────────────────────────
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  // ── Scene / camera ────────────────────────────────────────────────────────
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 5.5, 16);
  camera.lookAt(0, 0, 0);

  // ── Lighting ──────────────────────────────────────────────────────────────
  const ambient = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambient);
  const spotLight = new THREE.PointLight(0xff780a, 6, 18, 2);
  spotLight.position.set(0, 6, 4);
  scene.add(spotLight);

  // ── Geometry / material ───────────────────────────────────────────────────
  const tileW = 1;
  const tileH = 0.7;
  const geo = new THREE.BoxGeometry(tileW - TILE_GAP, 0.07, tileH - TILE_GAP);

  // Per-instance colour array — orange base, lerps to white at hover
  const count = TILE_ROWS * TILE_COLS;
  const colors = new Float32Array(count * 3);
  const baseColor = new THREE.Color(0xff780a);
  const hoverColor = new THREE.Color(0xfff0e0);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = baseColor.r;
    colors[i * 3 + 1] = baseColor.g;
    colors[i * 3 + 2] = baseColor.b;
  }
  const colorAttr = new THREE.InstancedBufferAttribute(colors, 3);
  geo.setAttribute("instanceColor", colorAttr);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,       // tinted per-instance via instanceColor
    transparent: true,
    opacity: AMBIENT_OPACITY,
    metalness: 0.1,
    roughness: 0.6,
  });
  mat.onBeforeCompile = (shader) => {
    // Inject per-instance opacity driven by a second buffer attribute
    shader.vertexShader = shader.vertexShader
      .replace("#include <color_pars_vertex>",
        "#include <color_pars_vertex>\nattribute float instanceOpacity;\nvarying float vInstanceOpacity;")
      .replace("#include <color_vertex>",
        "#include <color_vertex>\nvInstanceOpacity = instanceOpacity;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <color_pars_fragment>",
        "#include <color_pars_fragment>\nvarying float vInstanceOpacity;")
      .replace("vec4 diffuseColor = vec4( diffuse, opacity );",
        "vec4 diffuseColor = vec4( diffuse, vInstanceOpacity );");
  };

  const opacities = new Float32Array(count).fill(AMBIENT_OPACITY);
  const opacityAttr = new THREE.InstancedBufferAttribute(opacities, 1);
  geo.setAttribute("instanceOpacity", opacityAttr);

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = null; // suppress default; we use attribute
  scene.add(mesh);

  // ── Grid layout ───────────────────────────────────────────────────────────
  const dummy = new THREE.Object3D();
  const baseX = -((TILE_COLS - 1) / 2) * tileW;
  const baseZ = -((TILE_ROWS - 1) / 2) * tileH;

  // Store world-space (x, z) for each tile for hover distance calc
  const tileWorldX = new Float32Array(count);
  const tileWorldZ = new Float32Array(count);
  for (let r = 0; r < TILE_ROWS; r++) {
    for (let c = 0; c < TILE_COLS; c++) {
      const i = r * TILE_COLS + c;
      tileWorldX[i] = baseX + c * tileW;
      tileWorldZ[i] = baseZ + r * tileH;
    }
  }

  // ── Mouse tracking ────────────────────────────────────────────────────────
  // Project mouse into the y=0 plane via raycasting
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(999, 999); // off-screen initially
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hoverWorld = new THREE.Vector3(999, 0, 999);

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function onMouseLeave() {
    pointer.set(999, 999);
    hoverWorld.set(999, 0, 999);
  }

  canvas.addEventListener("mousemove", onMouseMove, { passive: true });
  canvas.addEventListener("mouseleave", onMouseLeave, { passive: true });

  // ── Resize ────────────────────────────────────────────────────────────────
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  // ── Animation loop ────────────────────────────────────────────────────────
  let raf = null;

  function animate(time) {
    raf = requestAnimationFrame(animate);
    resize();

    // Update hover world position
    if (!reduced) {
      raycaster.setFromCamera(pointer, camera);
      raycaster.ray.intersectPlane(groundPlane, hoverWorld);
      // Move the spotlight to follow the cursor
      spotLight.position.set(hoverWorld.x, 6, hoverWorld.z + 2);
    }

    for (let r = 0; r < TILE_ROWS; r++) {
      for (let c = 0; c < TILE_COLS; c++) {
        const i = r * TILE_COLS + c;
        const wx = tileWorldX[i];
        const wz = tileWorldZ[i];

        let y = 0;
        let op = AMBIENT_OPACITY;

        if (!reduced) {
          // Background wave
          const phase = (r * 1.1 + c * 0.7);
          y = Math.sin(time * WAVE_SPEED + phase) * IDLE_AMPLITUDE;

          // Hover push
          const dx = wx - hoverWorld.x;
          const dz = wz - hoverWorld.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          if (dist < HOVER_RADIUS) {
            const t = 1 - dist / HOVER_RADIUS;
            const smooth = t * t * (3 - 2 * t); // smoothstep
            y += smooth * HOVER_LIFT;
            op = AMBIENT_OPACITY + smooth * (HOVER_OPACITY - AMBIENT_OPACITY);

            // Colour shift: orange → warm white
            const cr = baseColor.r + smooth * (hoverColor.r - baseColor.r);
            const cg = baseColor.g + smooth * (hoverColor.g - baseColor.g);
            const cb = baseColor.b + smooth * (hoverColor.b - baseColor.b);
            colors[i * 3] = cr;
            colors[i * 3 + 1] = cg;
            colors[i * 3 + 2] = cb;
          } else {
            colors[i * 3] = baseColor.r;
            colors[i * 3 + 1] = baseColor.g;
            colors[i * 3 + 2] = baseColor.b;
          }
        }

        opacities[i] = op;

        dummy.position.set(wx, y, wz);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
    }

    colorAttr.needsUpdate = true;
    opacityAttr.needsUpdate = true;
    mesh.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }

  resize();
  raf = requestAnimationFrame(animate);

  return {
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    },
  };
}
