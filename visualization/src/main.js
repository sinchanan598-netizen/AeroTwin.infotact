
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import "./style.css";

// 1. Create scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101827);

// 2. Create camera
const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

camera.position.set(7, 4, 8);
camera.lookAt(0, 2.5, 0);

// 3. Create renderer
const viewport = document.getElementById("viewport");

const renderer = new THREE.WebGLRenderer({ antialias: true });

renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

viewport.appendChild(renderer.domElement);

// 4. Add lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 2.5);
directionalLight.position.set(5, 10, 7);
scene.add(directionalLight);

// 5. Add grid and axes
const grid = new THREE.GridHelper(12, 24, 0x3987c9, 0x344256);
scene.add(grid);

const axes = new THREE.AxesHelper(3);
scene.add(axes);


// =====================================
// 6. GENERATE TURBINE BLADE GEOMETRY
// Generic NACA 0012 prototype
// =====================================

function createTurbineBlade() {
  const span = 5;
  const stations = 30;
  const samples = 40;

  const vertices = [];
  const indices = [];

  // Generate NACA 0012 airfoil cross-section
  function createAirfoil(chord) {
    const points = [];

    // Upper surface: trailing edge to leading edge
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

    // Lower surface: leading edge to trailing edge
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

  // Generate blade sections along its span
  for (let j = 0; j <= stations; j++) {
    const t = j / stations;

    const y = t * span;

    // Taper: wider root, narrower tip
    const chord = 1.2 - 0.75 * t;

    // Twist: gradually changes along blade length
    const twist = THREE.MathUtils.degToRad(20 * (1 - t));

    const airfoil = createAirfoil(chord);

    for (const point of airfoil) {
      const x = point.x - chord * 0.25;
      const z = point.z;

      // Rotate airfoil around the span axis
      const rotatedX =
        x * Math.cos(twist) + z * Math.sin(twist);

      const rotatedZ =
        -x * Math.sin(twist) + z * Math.cos(twist);

      vertices.push(
        rotatedX,
        y,
        rotatedZ
      );
    }
  }

  // Connect consecutive airfoil sections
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

  // Create mesh geometry
  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    color: 0x55b7ff,
    metalness: 0.55,
    roughness: 0.3,
    side: THREE.DoubleSide
  });

  const blade = new THREE.Mesh(geometry, material);

  // Position blade in the 3D scene
  blade.position.y = 0;

  scene.add(blade);

  return blade;
}

// Generate blade
const turbineBlade = createTurbineBlade();

// 7. Enable camera controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// 8. Animation loop
function animate() {
  requestAnimationFrame(animate);

  controls.update();
  renderer.render(scene, camera);
}

animate();

// 9. Handle browser resizing
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
});
