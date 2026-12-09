import * as THREE from "three";

/**
 * Perspective grid floor with a glowing centre tile that follows the mouse.
 * The camera looks at the floor from a low angle — exactly like the screenshot.
 * Returns { dispose() }.
 */
export function createTileScene(canvas) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── Renderer ──────────────────────────────────────────────────────────────
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // ── Scene ─────────────────────────────────────────────────────────────────
  const scene = new THREE.Scene();

  // ── Camera — low-angle perspective looking across the floor ───────────────
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  camera.position.set(0, 5, 10);
  camera.lookAt(0, 0, -6);

  // ── Lights ────────────────────────────────────────────────────────────────
  scene.add(new THREE.AmbientLight(0x111111, 1));

  // The orange point light sits just above the active tile and casts the glow
  const glow = new THREE.PointLight(0xff780a, 0, 20, 1.6);
  glow.position.set(0, 0.5, 0);
  glow.castShadow = true;
  scene.add(glow);

  // Soft fill from above so non-active tiles are faintly visible
  const fill = new THREE.PointLight(0x1a0a00, 2, 40, 2);
  fill.position.set(0, 12, 0);
  scene.add(fill);

  // ── Grid of flat floor tiles ───────────────────────────────────────────────
  const COLS = 22;
  const ROWS = 18;
  const TILE_SIZE = 1.0;
  const GAP = 0.06;
  const STEP = TILE_SIZE + GAP;

  const tileGeo = new THREE.BoxGeometry(TILE_SIZE, 0.06, TILE_SIZE);

  // Dark tile material — slightly reflective
  const tileMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1a,
    metalness: 0.3,
    roughness: 0.8,
  });

  // Emissive tile for the active (hovered) tile
  const activeMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1a,
    emissive: 0xff780a,
    emissiveIntensity: 0.0,
    metalness: 0.4,
    roughness: 0.5,
  });

  const count = COLS * ROWS;
  const mesh = new THREE.InstancedMesh(tileGeo, tileMat, count);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);

  // Store grid world positions for raycasting / distance calc
  const posX = new Float32Array(count);
  const posZ = new Float32Array(count);

  const dummy = new THREE.Object3D();
  const offX = -((COLS - 1) / 2) * STEP;
  const offZ = -((ROWS - 1) / 2) * STEP;

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      const x = offX + c * STEP;
      const z = offZ + r * STEP;
      posX[i] = x;
      posZ[i] = z;
      dummy.position.set(x, 0, z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);

  // Separate single-tile mesh for the glowing active tile (uses emissive mat)
  const activeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(TILE_SIZE, 0.1, TILE_SIZE),
    activeMat,
  );
  activeMesh.position.set(0, 0.02, 0);
  activeMesh.castShadow = false;
  activeMesh.receiveShadow = false;
  scene.add(activeMesh);

  // ── Mouse → world position via ray-plane intersection ────────────────────
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(0, 0);
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitWorld = new THREE.Vector3(0, 0, 0);
  let hovering = false;

  function snapToNearest(wx, wz) {
    // Find the tile closest to the world hit point
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < count; i++) {
      const dx = posX[i] - wx;
      const dz = posZ[i] - wz;
      const d = dx * dx + dz * dz;
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return best;
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    hovering = true;
  }
  function onMouseLeave() {
    hovering = false;
    // Return glow to centre
    hitWorld.set(0, 0, 0);
    targetTile = snapToNearest(0, 0);
  }

  canvas.addEventListener("mousemove", onMouseMove, { passive: true });
  canvas.addEventListener("mouseleave", onMouseLeave, { passive: true });

  // ── State ─────────────────────────────────────────────────────────────────
  let targetTile = snapToNearest(0, 0);
  let currentTile = targetTile;
  // Smooth glow target position
  const glowTarget = new THREE.Vector3(posX[targetTile], 0.5, posZ[targetTile]);
  const glowCurrent = glowTarget.clone();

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

  // ── Animation ─────────────────────────────────────────────────────────────
  let raf = null;
  let time = 0;

  // Idle: the glow drifts slowly around the centre when mouse is not on canvas
  const idlePath = [
    [0, 0], [2, 1], [1, 2], [-1, 2], [-2, 0], [-1, -2], [1, -2], [2, -1],
  ].map(([c, r]) => {
    const cx = Math.round(COLS / 2) + c;
    const cr = Math.round(ROWS / 2) + r;
    return cx * 1 + cr * COLS; // rough index; will be snapped
  });
  let idleIdx = 0;
  let idleTimer = 0;
  const IDLE_INTERVAL = 1800; // ms between hops

  function animate(ts) {
    raf = requestAnimationFrame(animate);
    resize();

    const dt = ts - time;
    time = ts;

    if (!hovering && !reduced) {
      idleTimer += dt;
      if (idleTimer > IDLE_INTERVAL) {
        idleTimer = 0;
        idleIdx = (idleIdx + 1) % idlePath.length;
        targetTile = idlePath[idleIdx];
      }
    } else if (hovering && !reduced) {
      raycaster.setFromCamera(pointer, camera);
      raycaster.ray.intersectPlane(groundPlane, hitWorld);
      targetTile = snapToNearest(hitWorld.x, hitWorld.z);
    }

    // Smooth glow position toward target tile
    glowTarget.set(posX[targetTile], 0.5, posZ[targetTile]);
    glowCurrent.lerp(glowTarget, reduced ? 1 : 0.12);

    // Active tile follows
    activeMesh.position.set(glowCurrent.x, 0.03, glowCurrent.z);
    activeMat.emissiveIntensity = 0.9 + 0.1 * Math.sin(ts * 0.003);

    glow.position.copy(glowCurrent);
    glow.intensity = 4 + 1.5 * Math.sin(ts * 0.0025);

    renderer.render(scene, camera);
  }

  resize();
  raf = requestAnimationFrame(animate);

  return {
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      tileGeo.dispose();
      tileMat.dispose();
      activeMat.dispose();
      activeMesh.geometry.dispose();
      renderer.dispose();
    },
  };
}
