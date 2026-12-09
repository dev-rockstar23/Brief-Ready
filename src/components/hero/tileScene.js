import * as THREE from "three";

const TILE_COLOR = 0xff780a;
const TILE_ROWS = 8;
const TILE_COLS = 16;
const TILE_GAP = 0.18;
const RISE_AMPLITUDE = 1.1;
const WAVE_SPEED = 0.0008;

/**
 * Creates a subtle rising-tile three.js scene on the given canvas element.
 * Returns { dispose() } to clean up when the component unmounts.
 *
 * Respects prefers-reduced-motion: if the media query matches the tiles are
 * placed at a fixed offset without any animation.
 */
export function createTileScene(canvas) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --- Renderer ---
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  // --- Scene / camera ---
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 4, 14);
  camera.lookAt(0, 0, 0);

  // --- Geometry & material ---
  const tileW = 1;
  const tileH = 0.6;
  const geo = new THREE.BoxGeometry(tileW - TILE_GAP, 0.08, tileH - TILE_GAP);
  const mat = new THREE.MeshBasicMaterial({ color: TILE_COLOR, transparent: true, opacity: 0.18 });

  const count = TILE_ROWS * TILE_COLS;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);

  // Precompute grid positions
  const dummy = new THREE.Object3D();
  const baseX = -((TILE_COLS - 1) / 2);
  const baseZ = -((TILE_ROWS - 1) / 2) * tileH;

  function setTile(index, row, col, yOffset) {
    dummy.position.set(baseX + col * tileW, yOffset, baseZ + row * tileH);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  }

  // Initial placement
  for (let r = 0; r < TILE_ROWS; r++) {
    for (let c = 0; c < TILE_COLS; c++) {
      const index = r * TILE_COLS + c;
      setTile(index, r, c, 0);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;

  // --- Resize handling ---
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  // --- Animation ---
  let raf = null;

  function animate(time) {
    raf = requestAnimationFrame(animate);
    resize();

    if (!reduced) {
      for (let r = 0; r < TILE_ROWS; r++) {
        for (let c = 0; c < TILE_COLS; c++) {
          const index = r * TILE_COLS + c;
          const phase = (r + c) * 0.55;
          const y = Math.sin(time * WAVE_SPEED + phase) * RISE_AMPLITUDE * 0.5;
          setTile(index, r, c, y);
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  resize();
  raf = requestAnimationFrame(animate);

  return {
    dispose() {
      cancelAnimationFrame(raf);
      mesh.geometry.dispose();
      mat.dispose();
      renderer.dispose();
    },
  };
}
