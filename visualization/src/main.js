
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createTurbineBlade } from "./components/TurbineBlade.js";
import "./style.css";

// ========================================
// 1. VIEWPORT SETUP
// ========================================

const viewport =
  document.querySelector("#scene-container") ||
  document.querySelector("#viewport") ||
  document.querySelector("#app") ||
  document.body;

// ========================================
// 2. SCENE
// ========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101827);

// ========================================
// 3. CAMERA
// ========================================

const camera = new THREE.PerspectiveCamera(
  50,
  viewport.clientWidth / viewport.clientHeight,
  0.1,
  1000
);

camera.position.set(9, 6, 9);
camera.lookAt(0, 2.5, 0);

// ========================================
// 4. RENDERER
// ========================================

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(
  viewport.clientWidth,
  viewport.clientHeight
);

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 2)
);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

renderer.domElement.style.display = "block";
renderer.domElement.style.width = "100%";
renderer.domElement.style.height = "100%";

viewport.appendChild(renderer.domElement);

// ========================================
// 5. LIGHTING
// ========================================

const ambientLight = new THREE.AmbientLight(
  0xffffff,
  1.5
);

scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(
  0xffffff,
  2.5
);

directionalLight.position.set(5, 10, 7);
directionalLight.castShadow = true;

scene.add(directionalLight);

const fillLight = new THREE.DirectionalLight(
  0x5599ff,
  0.8
);

fillLight.position.set(-5, 4, -5);
scene.add(fillLight);

// ========================================
// 6. GRID AND AXES
// ========================================

const grid = new THREE.GridHelper(
  12,
  24,
  0x3987c9,
  0x344256
);

scene.add(grid);

const axes = new THREE.AxesHelper(3);
scene.add(axes);

// ========================================
// 7. TURBINE BLADE
// ========================================

const turbineBlade = createTurbineBlade();

scene.add(turbineBlade);

// ========================================
// 8. SURFACE NORMAL VISUALIZATION
// ========================================

const normalHelpers = new THREE.Group();

const geometry = turbineBlade.geometry;

const positions = geometry.attributes.position;
const normals = geometry.attributes.normal;

const stations = 30;
const ringSize = 80;

const selectedSections = [0, 15, 30];
const sampleStep = 8;

let arrowCount = 0;

for (const section of selectedSections) {

  for (let i = 0; i < ringSize; i += sampleStep) {

    const vertexIndex = section * ringSize + i;

    if (vertexIndex >= positions.count) {
      continue;
    }

    const origin = new THREE.Vector3(
      positions.getX(vertexIndex),
      positions.getY(vertexIndex),
      positions.getZ(vertexIndex)
    );

    const direction = new THREE.Vector3(
      normals.getX(vertexIndex),
      normals.getY(vertexIndex),
      normals.getZ(vertexIndex)
    ).normalize();

    const arrow = new THREE.ArrowHelper(
      direction,
      origin,
      0.35,
      0x00ff66,
      0.09,
      0.05
    );

    normalHelpers.add(arrow);
    arrowCount++;
  }
}

scene.add(normalHelpers);

// Hide arrows by default
normalHelpers.visible = false;

// ========================================
// 9. NORMAL ARROW KEYBOARD TOGGLE
// ========================================

window.addEventListener("keydown", (event) => {

  // Ignore keyboard shortcuts while typing
  const target = event.target;

  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target.isContentEditable
  ) {
    return;
  }

  if (event.key.toLowerCase() === "n") {

    normalHelpers.visible = !normalHelpers.visible;

    console.log(
      "Surface normal visualization:",
      normalHelpers.visible ? "ON" : "OFF"
    );
  }
});

// Normal inspection output
console.log("================================");
console.log("SURFACE NORMAL INSPECTION");
console.log("================================");

console.log("Surface normal arrows:", arrowCount);

console.log(
  "Normal arrows per section:",
  arrowCount / selectedSections.length
);

console.log(
  "Normal inspection sections:",
  selectedSections
);

console.log("Normal arrows initially hidden: true");
console.log("Press N to toggle normal arrows.");
console.log("================================");

// ========================================
// 10. ORBIT CONTROLS
// ========================================

const controls = new OrbitControls(
  camera,
  renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.05;

controls.target.set(0, 2.5, 0);

controls.update();

// ========================================
// 11. ANIMATION LOOP
// ========================================

function animate() {

  requestAnimationFrame(animate);

  controls.update();

  renderer.render(scene, camera);
}

animate();

// ========================================
// 12. RESPONSIVE RESIZING
// ========================================

function resizeRenderer() {

  const width = viewport.clientWidth;
  const height = viewport.clientHeight;

  if (width === 0 || height === 0) {
    return;
  }

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );
}

window.addEventListener("resize", resizeRenderer);

const resizeObserver = new ResizeObserver(resizeRenderer);

resizeObserver.observe(viewport);

console.log("AeroTwin 3D visualization initialized successfully.");
