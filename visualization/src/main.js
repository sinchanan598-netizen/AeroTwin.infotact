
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

if (!viewport.clientWidth || !viewport.clientHeight) {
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

// ========================================
// 4. RENDERER
// ========================================

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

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

const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 2.5);
mainLight.position.set(6, 10, 8);
mainLight.castShadow = true;
mainLight.shadow.mapSize.set(2048, 2048);
mainLight.shadow.bias = -0.0002;
mainLight.shadow.normalBias = 0.02;
scene.add(mainLight);

const fillLight = new THREE.DirectionalLight(0x5599ff, 0.8);
fillLight.position.set(-6, 4, -5);
scene.add(fillLight);

// ========================================
// 6. GRID AND AXES
// ========================================

const grid = new THREE.GridHelper(
  12,
  24,
  0x263a52,
  0x18283b
);

grid.position.y = -0.03;
grid.material.transparent = true;
grid.material.opacity = 0.35;

scene.add(grid);

// Keep axes hidden during the main demonstration.
const axes = new THREE.AxesHelper(3);
axes.visible = false;
scene.add(axes);

// ========================================
// 7. CREATE TURBINE BLADE
// ========================================

const turbineBlade = createTurbineBlade();
const geometry = turbineBlade.geometry;
const positions = geometry.attributes.position;

geometry.computeBoundingBox();

const bladeBounds = geometry.boundingBox;

const bladeSize = bladeBounds.getSize(
  new THREE.Vector3()
);

const bladeCenter = bladeBounds.getCenter(
  new THREE.Vector3()
);

if (bladeSize.x === 0 || bladeSize.y === 0) {
  throw new Error("Invalid turbine blade dimensions.");
}

// ========================================
// 8. TEMPERATURE CONFIGURATION
// ========================================

// Synthetic demonstration data only.
// These are NOT actual PINN predictions.

const MIN_TEMPERATURE = 300;
const MAX_TEMPERATURE = 900;

const temperatureValues = new Float32Array(positions.count);
const colorValues = new Float32Array(positions.count * 3);

// ========================================
// 9. HEATMAP COLOR GRADIENT
// ========================================

const colorStops = [
  { value: 0.00, color: new THREE.Color(0x0000ff) },
  { value: 0.25, color: new THREE.Color(0x00bfff) },
  { value: 0.50, color: new THREE.Color(0x00ff66) },
  { value: 0.75, color: new THREE.Color(0xffff00) },
  { value: 1.00, color: new THREE.Color(0xff0000) }
];

function getHeatmapColor(value) {

  const normalized = THREE.MathUtils.clamp(value, 0, 1);

  for (let i = 0; i < colorStops.length - 1; i++) {

    const current = colorStops[i];
    const next = colorStops[i + 1];

    if (normalized <= next.value) {

      const localValue =
        (normalized - current.value) /
        (next.value - current.value);

      return current.color.clone().lerp(
        next.color,
        localValue
      );
    }
  }

  return colorStops[colorStops.length - 1].color.clone();
}

// ========================================
// 10. GENERATE TEMPERATURE DATA
// ========================================

for (let i = 0; i < positions.count; i++) {

  const x = positions.getX(i);
  const y = positions.getY(i);

  const spanPosition = THREE.MathUtils.clamp(
    (y - bladeBounds.min.y) / bladeSize.y,
    0,
    1
  );

  const chordPosition = THREE.MathUtils.clamp(
    (x - bladeBounds.min.x) / bladeSize.x,
    0,
    1
  );

  // Synthetic temperature distribution.
  const chordEffect = Math.sin(
    chordPosition * Math.PI
  );

  const normalizedTemperature = THREE.MathUtils.clamp(
    0.10 +
    0.65 * spanPosition +
    0.25 * chordEffect,
    0,
    1
  );

  const temperature =
    MIN_TEMPERATURE +
    normalizedTemperature *
    (MAX_TEMPERATURE - MIN_TEMPERATURE);

  temperatureValues[i] = temperature;

  const color = getHeatmapColor(normalizedTemperature);

  colorValues[i * 3] = color.r;
  colorValues[i * 3 + 1] = color.g;
  colorValues[i * 3 + 2] = color.b;
}

// ========================================
// 11. ATTACH DATA TO GEOMETRY
// ========================================

geometry.setAttribute(
  "temperature",
  new THREE.BufferAttribute(temperatureValues, 1)
);

geometry.setAttribute(
  "color",
  new THREE.BufferAttribute(colorValues, 3)
);

// ========================================
// 12. HEATMAP DEBUG CHECK
// ========================================

let minimumTemperature = Infinity;
let maximumTemperature = -Infinity;

for (let i = 0; i < temperatureValues.length; i++) {
  minimumTemperature = Math.min(
    minimumTemperature,
    temperatureValues[i]
  );

  maximumTemperature = Math.max(
    maximumTemperature,
    temperatureValues[i]
  );
}

console.log("========== HEATMAP DEBUG ==========");

console.log("Vertex count:", positions.count);

console.log("Color attribute count:", geometry.attributes.color.count);

console.log(
  "Temperature attribute count:",
  geometry.attributes.temperature.count
);

console.log(
  "First vertex RGB:",
  geometry.attributes.color.getX(0),
  geometry.attributes.color.getY(0),
  geometry.attributes.color.getZ(0)
);

const lastVertex = positions.count - 1;

console.log(
  "Last vertex RGB:",
  geometry.attributes.color.getX(lastVertex),
  geometry.attributes.color.getY(lastVertex),
  geometry.attributes.color.getZ(lastVertex)
);

console.log(
  "Temperature range:",
  minimumTemperature,
  maximumTemperature
);

console.log("===================================");

// ========================================
// 13. HEATMAP MATERIAL
// ========================================

const heatmapMaterial = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  vertexColors: true,
  side: THREE.DoubleSide,
  toneMapped: false
});

turbineBlade.material = heatmapMaterial;

turbineBlade.castShadow = true;
turbineBlade.receiveShadow = true;

scene.add(turbineBlade);

// ========================================
// 14. TEMPERATURE LEGEND
// ========================================

const legend = document.createElement("div");

legend.innerHTML = `
  <div style="
    font-size:15px;
    font-weight:700;
    color:#60baff;
    margin-bottom:5px;
  ">
    Temperature Heatmap
  </div>

  <div style="
    font-size:11px;
    color:#f4c76b;
    margin-bottom:12px;
  ">
    DEMONSTRATION DATA - NOT PINN OUTPUT
  </div>

  <div style="
    height:14px;
    border-radius:5px;
    background:linear-gradient(
      to right,
      blue,
      deepskyblue,
      lime,
      yellow,
      red
    );
  "></div>

  <div style="
    display:flex;
    justify-content:space-between;
    margin-top:6px;
    font-size:11px;
    color:#e5edf8;
  ">
    <span>300 K</span>
    <span>600 K</span>
    <span>900 K</span>
  </div>
`;

Object.assign(legend.style, {
  position: "absolute",
  right: "18px",
  bottom: "18px",
  width: "260px",
  padding: "15px",
  background: "rgba(19,34,55,0.95)",
  border: "1px solid #344e6d",
  borderRadius: "10px",
  zIndex: "3",
  boxShadow: "0 8px 25px rgba(0,0,0,0.3)",
  pointerEvents: "none",
  fontFamily: "Segoe UI, Arial, sans-serif"
});

viewport.appendChild(legend);

// ========================================
// 15. SURFACE NORMAL VISUALIZATION
// ========================================

const normalHelpers = new THREE.Group();

const normals = geometry.attributes.normal;

const stations = 30;
const ringSize = 80;

const selectedSections = [0, 15, 30];
const sampleStep = 8;

let arrowCount = 0;

for (const section of selectedSections) {

  for (let i = 0; i < ringSize; i += sampleStep) {

    const vertexIndex = section * ringSize + i;

    if (vertexIndex >= positions.count) continue;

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
// 16. KEYBOARD CONTROLS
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
      "Surface normals:",
      normalHelpers.visible ? "ON" : "OFF"
    );
  }
});

// ========================================
// 17. ORBIT CONTROLS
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

const cameraDistance = bladeSize.y * 1.8;

camera.position.set(
  bladeCenter.x,
  bladeCenter.y + 2,
  bladeCenter.z + cameraDistance
);

camera.lookAt(bladeCenter);
controls.update();

// ========================================
// 18. ANIMATION LOOP
// ========================================

function animate() {

  requestAnimationFrame(animate);

  controls.update();

  renderer.render(scene, camera);
}

animate();

// ========================================
// 19. RESPONSIVE RESIZING
// ========================================

function resizeRenderer() {

  const width = viewport.clientWidth;
  const height = viewport.clientHeight;

  if (!width || !height) return;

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

// ========================================
// 20. FINAL STATUS
// ========================================

console.log("========== AEROTWIN STATUS ==========");

console.log("Heatmap: ACTIVE");
console.log("Data source: SYNTHETIC DEMONSTRATION DATA");
console.log("Normal arrows:", arrowCount);
console.log("Press N to toggle surface normals.");

console.log("=====================================");
