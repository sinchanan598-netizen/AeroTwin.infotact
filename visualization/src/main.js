import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import "./style.css";

// =====================================
// 1. SCENE SETUP
// =====================================

const viewport = document.getElementById("viewport");

if (!viewport) {
  throw new Error("Viewport element not found in index.html");
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101827);

// =====================================
// 2. CAMERA
// =====================================

const camera = new THREE.PerspectiveCamera(
  50,
  viewport.clientWidth / viewport.clientHeight,
  0.1,
  1000
);

camera.position.set(9, 6, 9);
camera.lookAt(0, 2.5, 0);

// =====================================
// 3. RENDERER
// =====================================

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

viewport.appendChild(renderer.domElement);

// =====================================
// 4. LIGHTING
// =====================================

const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(
  0xffffff,
  2.5
);

directionalLight.position.set(5, 10, 7);
directionalLight.castShadow = true;
scene.add(directionalLight);

// Additional fill light
const fillLight = new THREE.DirectionalLight(0x5599ff, 0.8);
fillLight.position.set(-5, 4, -5);
scene.add(fillLight);

// =====================================
// 5. GRID AND AXES
// =====================================

const grid = new THREE.GridHelper(
  12,
  24,
  0x3987c9,
  0x344256
);

scene.add(grid);

const axes = new THREE.AxesHelper(3);
scene.add(axes);

// =====================================
// 6. TURBINE BLADE GEOMETRY
// Generic NACA 0012 prototype
// =====================================

function createTurbineBlade() {

  const span = 5;
  const stations = 30;
  const samples = 40;

  const vertices = [];
  const indices = [];

  // -------------------------------------
  // Generate NACA 0012 airfoil
  // -------------------------------------

  function createAirfoil(chord) {

    const points = [];

    // Upper surface
    for (let i = 0; i <= samples; i++) {

      const x = 1 - i / samples;

      const thickness =
        5 * 0.12 *
        (
          0.2969 * Math.sqrt(x)
          - 0.1260 * x
          - 0.3516 * x * x
          + 0.2843 * x * x * x
          - 0.1015 * x * x * x * x
        );

      points.push({
        x: x * chord,
        z: thickness * chord
      });
    }

    // Lower surface
    for (let i = samples - 1; i >= 1; i--) {

      const x = 1 - i / samples;

      const thickness =
        5 * 0.12 *
        (
          0.2969 * Math.sqrt(x)
          - 0.1260 * x
          - 0.3516 * x * x
          + 0.2843 * x * x * x
          - 0.1015 * x * x * x * x
        );

      points.push({
        x: x * chord,
        z: -thickness * chord
      });
    }

    return points;
  }

  const ringSize = samples * 2;

  // -------------------------------------
  // Generate blade sections
  // -------------------------------------

  for (let j = 0; j <= stations; j++) {

    const t = j / stations;

    const y = t * span;

    // Blade taper
    const chord = 1.2 - 0.75 * t;

    // Blade twist
    const twist = THREE.MathUtils.degToRad(
      20 * (1 - t)
    );

    const airfoil = createAirfoil(chord);

    for (const point of airfoil) {

      const x = point.x - chord * 0.25;
      const z = point.z;

      // Apply twist
      const rotatedX =
        x * Math.cos(twist) +
        z * Math.sin(twist);

      const rotatedZ =
        -x * Math.sin(twist) +
        z * Math.cos(twist);

      vertices.push(
        rotatedX,
        y,
        rotatedZ
      );
    }
  }

  // -------------------------------------
  // Connect blade sections
  // -------------------------------------

  for (let j = 0; j < stations; j++) {

    for (let i = 0; i < ringSize; i++) {

      const next = (i + 1) % ringSize;

      const a = j * ringSize + i;
      const b = j * ringSize + next;

      const c = (j + 1) * ringSize + i;
      const d = (j + 1) * ringSize + next;

      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  // -------------------------------------
  // Close root and tip
  // -------------------------------------

  const rootContour = [];
  const tipContour = [];

  for (let i = 0; i < ringSize; i++) {

    const rootIndex = i * 3;
    const tipIndex = (stations * ringSize + i) * 3;

    rootContour.push(
      new THREE.Vector2(
        vertices[rootIndex],
        vertices[rootIndex + 2]
      )
    );

    tipContour.push(
      new THREE.Vector2(
        vertices[tipIndex],
        vertices[tipIndex + 2]
      )
    );
  }

  const rootTriangles =
    THREE.ShapeUtils.triangulateShape(rootContour, []);

  const tipTriangles =
    THREE.ShapeUtils.triangulateShape(tipContour, []);

  // Root cap
  for (const triangle of rootTriangles) {

    const [a, b, c] = triangle;

    indices.push(a, c, b);
  }

  // Tip cap
  const tipOffset = stations * ringSize;

  for (const triangle of tipTriangles) {

    const [a, b, c] = triangle;

    indices.push(
      tipOffset + a,
      tipOffset + b,
      tipOffset + c
    );
  }

  // -------------------------------------
  // Create final geometry
  // -------------------------------------

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );

  geometry.setIndex(indices);

  geometry.computeVertexNormals();

  // -------------------------------------
  // Blade material
  // -------------------------------------

  const material = new THREE.MeshStandardMaterial({
  color: 0x55b7ff,
  metalness: 0.2,
  roughness: 0.65,
  side: THREE.DoubleSide,
  flatShading: false
});

  const blade = new THREE.Mesh(geometry, material);

  blade.castShadow = true;
  blade.receiveShadow = true;

  scene.add(blade);

  return blade;
}

// Generate turbine blade
const turbineBlade = createTurbineBlade();

// =====================================
// 7. CAMERA CONTROLS
// =====================================

const controls = new OrbitControls(
  camera,
  renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.target.set(0, 2.5, 0);

// =====================================
// 8. ANIMATION LOOP
// =====================================

function animate() {

  requestAnimationFrame(animate);

  controls.update();

  renderer.render(scene, camera);
}

animate();

// =====================================
// 9. RESPONSIVE RESIZING
// =====================================

function resizeRenderer() {

  const width = viewport.clientWidth;
  const height = viewport.clientHeight;

  if (width === 0 || height === 0) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

window.addEventListener("resize", resizeRenderer);

const resizeObserver = new ResizeObserver(resizeRenderer);
resizeObserver.observe(viewport);
