
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createTurbineBlade } from "./components/TurbineBlade.js";
import "./style.css";

// -------------------------------------
// 1. Get viewport
// -------------------------------------

const viewport = document.getElementById("viewport");

if (!viewport) {
  throw new Error("Viewport element not found in index.html");
}

// -------------------------------------
// 2. Create scene
// -------------------------------------

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x101827);

// -------------------------------------
// 3. Create camera
// -------------------------------------

const camera = new THREE.PerspectiveCamera(
  50,
  viewport.clientWidth / viewport.clientHeight,
  0.1,
  1000
);

camera.position.set(9, 6, 9);
camera.lookAt(0, 2.5, 0);

// -------------------------------------
// 4. Create renderer
// -------------------------------------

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

viewport.appendChild(renderer.domElement);

// -------------------------------------
// 5. Add lighting
// -------------------------------------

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

// -------------------------------------
// 6. Add grid and axes helpers
// -------------------------------------

const grid = new THREE.GridHelper(
  12,
  24,
  0x3987c9,
  0x344256
);

scene.add(grid);

const axes = new THREE.AxesHelper(3);

scene.add(axes);

// -------------------------------------
// 7. Generate turbine blade
// -------------------------------------

const turbineBlade = createTurbineBlade();

scene.add(turbineBlade);

// -------------------------------------
// 8. Setup OrbitControls
// -------------------------------------

const controls = new OrbitControls(
  camera,
  renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.05;

controls.target.set(0, 2.5, 0);

// -------------------------------------
// 9. Animation loop
// -------------------------------------

function animate() {
  requestAnimationFrame(animate);

  controls.update();

  renderer.render(scene, camera);
}

animate();

// -------------------------------------
// 10. Responsive renderer
// -------------------------------------

function resizeRenderer() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;

  if (width === 0 || height === 0) {
    return;
  }

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

window.addEventListener("resize", resizeRenderer);

const resizeObserver = new ResizeObserver(resizeRenderer);

resizeObserver.observe(viewport);
