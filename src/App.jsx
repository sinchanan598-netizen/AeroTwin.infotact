import PredictionChart from "./components/PredictionChart";
import HeatPlayback from "./components/HeatPlayback";
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import "./styles.css";
import "./layout.css";
import About from "./components/About";

function heatColor(temp) {
  const stops = [
    [400, "#164bff"],
    [550, "#00cfff"],
    [700, "#00e5a0"],
    [850, "#ffe600"],
    [1000, "#ff8500"],
    [1200, "#ff1717"],
  ];

  for (let i = 0; i < stops.length - 1; i++) {
    if (temp <= stops[i + 1][0]) {
      const f = THREE.MathUtils.clamp(
        (temp - stops[i][0]) / (stops[i + 1][0] - stops[i][0]),
        0, 1
      );
      return new THREE.Color(stops[i][1]).lerp(
        new THREE.Color(stops[i + 1][1]), f
      );
    }
  }

  return new THREE.Color("#ff1717");
}

function bladeTemperature(base, u, v) {
  const leadingEdge = 100 * Math.exp(-Math.pow((u - 0.15) / 0.23, 2));
  const tipHeating = 220 * v;
  const centerHeating = 45 * Math.sin(v * Math.PI);

  return base + leadingEdge + tipHeating + centerHeating;
}

function createBlade(baseTemperature) {
  const rows = 100;
  const columns = 70;
  const positions = [];
  const colors = [];
  const indices = [];

  // Two surfaces of the airfoil blade
  for (let side = 0; side < 2; side++) {
    const offset = positions.length / 3;

    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const y = -1.3 + v * 2.6;
      const chord = 1.55 * (1 - 0.30 * v);
      const sweep = 0.28 * v;
      const twist = 0.24 * v;

      for (let i = 0; i <= columns; i++) {
        const u = i / columns;

        const thickness =
          5 * 0.12 * chord *
          (
            0.2969 * Math.sqrt(Math.max(u, 0.0001)) -
            0.1260 * u -
            0.3516 * u * u +
            0.2843 * u * u * u -
            0.1015 * u * u * u * u
          );

        const x = (u - 0.5) * chord;
        const z = side === 0 ? thickness : -thickness;

        const rx = x * Math.cos(twist) - z * Math.sin(twist);
        const rz = x * Math.sin(twist) + z * Math.cos(twist);

        positions.push(rx + sweep, y, rz);

        const temp = bladeTemperature(baseTemperature, u, v);
        const color = heatColor(temp);

        colors.push(color.r, color.g, color.b);
      }
    }

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const a = offset + j * (columns + 1) + i;
        const b = a + columns + 1;

        if (side === 0) {
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        } else {
          indices.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geometry.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(colors, 3)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    metalness: 0.2,
    roughness: 0.38,
  });

  return new THREE.Mesh(geometry, material);
}

function TemperatureGraph({ data }) {
  const points = data.map((value, i) => {
    const x = 35 + (i / (data.length - 1)) * 290;
    const min = 350;
    const max = 1400;
    const y = 125 - ((value - min) / (max - min)) * 95;
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="graph-card">
      <div className="graph-heading">
        <div>
          <span className="eyebrow">THERMAL ANALYSIS</span>
          <h3>Blade Temperature Profile</h3>
        </div>
        <span className="graph-unit">K</span>
      </div>

      <svg viewBox="0 0 360 165" className="temperature-graph">
        {[30, 65, 100, 135].map((y) => (
          <line
            key={y}
            x1="35" y1={y} x2="325" y2={y}
            stroke="#284056"
            strokeDasharray="4 5"
          />
        ))}

        <defs>
          <linearGradient id="graphFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00cfff" stopOpacity=".35" />
            <stop offset="100%" stopColor="#00cfff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <polygon
          points={`35,135 ${points} 325,135`}
          fill="url(#graphFill)"
        />

        <polyline
          points={points}
          fill="none"
          stroke="#00d9ff"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {data.map((value, i) => {
          const x = 35 + (i / (data.length - 1)) * 290;
          const y = 125 - ((value - 350) / 1050) * 95;

          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="3.5"
              fill="#ffffff"
              stroke="#00d9ff"
              strokeWidth="2"
            />
          );
        })}

        <text x="35" y="153" fill="#8ca9bf" fontSize="10">ROOT</text>
        <text x="325" y="153" fill="#8ca9bf" fontSize="10" textAnchor="end">TIP</text>
      </svg>
    </div>
  );
}

export default function App() {
  const mountRef = useRef(null);
  const [page, setPage] = useState("3D Blade");
  const [temperature, setTemperature] = useState(520);
  const [bladeGeometry, setBladeGeometry] = useState(null);

  const graphData = useMemo(
    () => Array.from({ length: 9 }, (_, i) =>
      bladeTemperature(temperature, 0.15, i / 8)
    ),
    [temperature]
  );

  const average = Math.round(
    graphData.reduce((sum, value) => sum + value, 0) / graphData.length
  );

  const maximum = Math.round(Math.max(...graphData));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#07111f");

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );

    camera.position.set(3.8, 1.2, 6.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.5;
    controls.maxDistance = 10;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 1.8));

    const keyLight = new THREE.DirectionalLight(0xffffff, 3);
    keyLight.position.set(3, 5, 5);
    scene.add(keyLight);

    const blueLight = new THREE.PointLight(0x00aaff, 35);
    blueLight.position.set(-3, 1, 3);
    scene.add(blueLight);

    const warmLight = new THREE.PointLight(0xff6a22, 22);
    warmLight.position.set(2, 2, -3);
    scene.add(warmLight);

    const blade = createBlade(temperature);
    scene.add(blade);
    setBladeGeometry(blade.geometry);

    // Metallic mounting root
    const root = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.31, 0.35, 48),
      new THREE.MeshStandardMaterial({
        color: "#8296a9",
        metalness: 0.85,
        roughness: 0.25,
      })
    );
    root.position.y = -1.47;
    scene.add(root);

    const grid = new THREE.GridHelper(12, 32, 0x16415c, 0x10263a);
    grid.position.y = -1.67;
    scene.add(grid);

    let animationId;

    function animate() {
      animationId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    function resize() {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }

    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      controls.dispose();
      blade.geometry.dispose();
      blade.material.dispose();
      root.geometry.dispose();
      root.material.dispose();
      grid.geometry.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [temperature]);

  return (
    <div className="dashboard">
      <nav className="sidebar">
        <div className="brand">
          <div className="brand-icon">A</div>
          <div>
            <h2>AEROTWIN</h2>
            <p>PHYSICS INFORMED NEURAL NETWORKS</p>
          </div>
        </div>
        {["3D Blade", "Thermal Analytics", "Model Performance", "About"].map((name) => (
          <button
            key={name}
            className={page === name ? "active" : ""}
            onClick={() => setPage(name)}
          >
            {name}
          </button>
        ))}
      </nav>

      <header className="topbar">
        <div className="live-status">
          <span className="live-dot" />
          3D THERMAL VISUALIZATION
        </div>
      </header>

      <main className="visualization">
        <div className="scene-container" ref={mountRef} />

        <div className="scene-heading">
          <span>SIMULATION / 01</span>
          <h1>Turbine Blade</h1>
          <p>3D Thermal Distribution Model</p>
        </div>

        <div className="model-label">
          <span className="live-dot" /> 3D MODEL ACTIVE
        </div>

        <div className="temperature-panel">
          <div className="panel-title">
            <span>BASE TEMPERATURE</span>
            <strong>{temperature} K</strong>
          </div>

          <input
            type="range"
            min="400"
            max="900"
            step="10"
            value={temperature}
            onChange={(e) => setTemperature(Number(e.target.value))}
          />

          <div className="range-labels">
            <span>400 K</span>
            <span>900 K</span>
          </div>

          <div className="heat-legend">
            <span>Blade temperature distribution</span>
            <div className="heat-gradient" />
            <div className="range-labels">
              <span>Cool</span>
              <span>Hot</span>
            </div>
          </div>
        </div>

        <div className="bottom-info">
          <span>DRAG TO ROTATE</span>
          <span>SCROLL TO ZOOM</span>
          <span>RIGHT CLICK TO PAN</span>
        </div>

        <div
          style={{
            position: "absolute",
            bottom: 50,
            left: "32%",
            width: "36%",
            color: "white",
            zIndex: 5,
          }}
        >
          <HeatPlayback geometry={bladeGeometry} />
        </div>
      </main>

      {page === "About" && <About />}

      {page === "Thermal Analytics" && (
        <section className="page">
          <h1>Thermal Analytics (demo formula)</h1>
        <div className="stats-row">
          <div className="stat-card">
            <span>AVERAGE TEMPERATURE</span>
            <strong>{average} K</strong>
          </div>
          <div className="stat-card">
            <span>MAXIMUM TEMPERATURE</span>
            <strong className="hot-value">{maximum} K</strong>
          </div>
        </div>
          <TemperatureGraph data={graphData} />
        </section>
      )}

      {page === "Model Performance" && (
        <section className="page">
          <h1>Model Performance</h1>
          <h3>Inverse discovery: diffusivity estimate (PINN, mock data)</h3>
          <img src="/convergence.png" alt="Diffusivity convergence graph" />
          <PredictionChart temperature={temperature} actualData={graphData} />
        </section>
      )}

    </div>
  );
}
