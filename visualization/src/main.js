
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

if (viewport.clientWidth === 0 || viewport.clientHeight === 0) {
  throw new Error("AeroTwin viewport has zero dimensions.");
}

// ========================================
// 2. SCENE
// ========================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x0b1220);

// ========================================
// 3. CAMERA
// ========================================

const camera = new THREE.PerspectiveCamera(
  42,
  viewport.clientWidth / viewport.clientHeight,
  0.1,
  100
);

camera.position.set(0, 4.5, 9);
camera.lookAt(0, 2.5, 0);
// ========================================
// 4. RENDERER
// ========================================

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setSize(
  viewport.clientWidth,
  viewport.clientHeight
);

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 2)
);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

renderer.domElement.style.display = "block";
renderer.domElement.style.width = "100%";
renderer.domElement.style.height = "100%";

viewport.appendChild(renderer.domElement);

// ========================================
// 5. LIGHTING
// ========================================

// Ambient lighting
const ambientLight = new THREE.AmbientLight(
  0xffffff,
  1.2
);

scene.add(ambientLight);

// Main directional light
const mainLight = new THREE.DirectionalLight(
  0xffffff,
  3.0
);

mainLight.position.set(6, 10, 8);
mainLight.castShadow = true;

mainLight.shadow.mapSize.set(2048, 2048);

mainLight.shadow.camera.left = -7;
mainLight.shadow.camera.right = 7;
mainLight.shadow.camera.top = 8;
mainLight.shadow.camera.bottom = -7;

mainLight.shadow.bias = -0.0002;
mainLight.shadow.normalBias = 0.02;

scene.add(mainLight);

// Blue fill light
const fillLight = new THREE.DirectionalLight(
  0x5599ff,
  1.3
);

fillLight.position.set(-6, 4, -5);

scene.add(fillLight);

// Rim lighting
const rimLight = new THREE.PointLight(
  0x55b7ff,
  25,
  20
);

rimLight.position.set(0, 5, -5);

scene.add(rimLight);

// ========================================
// 6. GRID AND AXES
// ========================================

const grid = new THREE.GridHelper(
  12,
  24,
  0x3987c9,
  0x263a52
);

grid.position.y = -0.03;

scene.add(grid);

const axes = new THREE.AxesHelper(3);

scene.add(axes);

// ========================================
// 7. TURBINE BLADE
// ========================================

const turbineBlade = createTurbineBlade();

// Improve the blade material appearance.
// Preserve the existing geometry and validation.

if (turbineBlade.material) {

  turbineBlade.material.color.set(0x9bbbd3);

  turbineBlade.material.metalness = 0.75;

  turbineBlade.material.roughness = 0.3;

  turbineBlade.material.envMapIntensity = 1;

  turbineBlade.material.needsUpdate = true;
}

turbineBlade.castShadow = true;
turbineBlade.receiveShadow = true;

scene.add(turbineBlade);

// ========================================
// 8. MODEL CENTERING AND FRAMING
// ========================================

const bladeBounds = new THREE.Box3().setFromObject(
  turbineBlade
);

const bladeCenter = bladeBounds.getCenter(
  new THREE.Vector3()
);

const bladeSize = bladeBounds.getSize(
  new THREE.Vector3()
);

const bladeMaxDimension = Math.max(
  bladeSize.x,
  bladeSize.y,
  bladeSize.z
);

const cameraDistance = bladeMaxDimension * 1.9;

camera.position.set(
  cameraDistance,
  cameraDistance * 0.75,
  cameraDistance
);

camera.lookAt(bladeCenter);

// ========================================
// 9. SURFACE NORMAL VISUALIZATION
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

normalHelpers.visible = false;

// ========================================
// 10. NORMAL ARROW KEYBOARD TOGGLE
// ========================================

window.addEventListener("keydown", (event) => {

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

console.log("================================");
console.log("AEROTWIN SURFACE NORMAL INSPECTION");
console.log("================================");

console.log("Normal arrows:", arrowCount);
console.log("Sections:", selectedSections);
console.log("Press N to toggle normal arrows.");

console.log("================================");

// ========================================
// 11. ORBIT CONTROLS
// ========================================

const controls = new OrbitControls(
  camera,
  renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.05;

controls.enableZoom = true;
controls.enableRotate = true;
controls.enablePan = true;

controls.minDistance = 3;
controls.maxDistance = 25;

controls.target.copy(bladeCenter);

controls.update();

// ========================================
// 12. ANIMATION LOOP
// ========================================

function animate() {

  requestAnimationFrame(animate);

  controls.update();

  renderer.render(scene, camera);
}

animate();

// ========================================
// 13. RESPONSIVE RESIZING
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

const resizeObserver = new ResizeObserver(
  resizeRenderer
);

resizeObserver.observe(viewport);

console.log(
  "AeroTwin 3D visualization initialized successfully."
);
