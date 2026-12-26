import { useMemo, useState, useRef } from "react";
import {
  Activity, AirVent, Bell, Box, Camera, Check, ChevronDown,
  ChevronRight, CircleHelp, CircleUserRound, ClipboardList, Cloud,
  Cpu, Download, Eye, FileText, Gauge, Grid2X2, Layers3, Menu,
  Microscope, MoreHorizontal, Network, Play, RotateCcw, Search,
  Settings, SlidersHorizontal, Thermometer, Waves, Wind, Zap
} from "lucide-react";
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip,
  XAxis, YAxis
} from "recharts";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";

const convergenceData = [
  { step: "0", loss: 1.0 }, { step: "2k", loss: 0.38 },
  { step: "4k", loss: 0.16 }, { step: "6k", loss: 0.075 },
  { step: "8k", loss: 0.028 }, { step: "10k", loss: 0.009 },
  { step: "12k", loss: 0.003 }
];

const metricSets = {
  CFD: [
    ["PRESSURE DROP", "2.31", "kPa", Gauge],
    ["THRUST", "128.4", "kN", Zap],
    ["EFFICIENCY", "89.7", "%", Activity],
    ["MAX TEMPERATURE", "1,482", "K", Thermometer],
    ["MASS FLOW", "54.3", "kg/s", Wind]
  ],
  THERMAL: [
    ["MAX TEMPERATURE", "1,482", "K", Thermometer],
    ["AVG TEMPERATURE", "1,126", "K", Activity],
    ["HEAT FLUX", "82.6", "kW/m²", Waves],
    ["THERMAL GRADIENT", "46.2", "K/mm", Gauge],
    ["COOLING RATE", "12.8", "%", AirVent]
  ],
  STRUCTURAL: [
    ["MAX STRESS", "482", "MPa", Activity],
    ["MAX DISPLACEMENT", "0.42", "mm", Network],
    ["SAFETY FACTOR", "1.84", "SF", ShieldIcon],
    ["STRAIN", "0.0024", "ε", Gauge],
    ["LOAD", "18.6", "kN", Zap]
  ],
  ACOUSTIC: [
    ["SOUND PRESSURE", "112.4", "dB", Waves],
    ["PEAK FREQUENCY", "2.8", "kHz", Activity],
    ["SPL AVERAGE", "98.2", "dB", Gauge],
    ["RESONANCE", "1.24", "kHz", Network],
    ["NOISE LEVEL", "76.5", "%", Wind]
  ]
};

function ShieldIcon(props) { return <Layers3 {...props} />; }

function Topbar({ onMenu }) {
  return (
    <header className="topbar">
      <div className="brand">
        <button className="mobile-menu icon-button" onClick={onMenu}><Menu size={18} /></button>
        <div className="brand-mark"><Box size={21} strokeWidth={1.8} /></div>
        <span>AEROTWIN</span>
        <i className="brand-divider" />
        <span className="hub-label">Simulation Hub</span>
      </div>
      <div className="top-actions">
        <span className="project-id">Project: <b>AT-2026-001</b></span>
        <button className="icon-button" aria-label="Search"><Search size={17} /></button>
        <button className="icon-button" aria-label="Help"><CircleHelp size={17} /></button>
        <button className="icon-button notification" aria-label="Notifications"><Bell size={17} /><i /></button>
        <div className="user-menu"><div className="avatar"><CircleUserRound size={18} /></div><span>EN</span><ChevronDown size={13} /></div>
      </div>
    </header>
  );
}

const physicsItems = [
  { label: "Computational Fluid Dynamics", icon: Wind, tag: "CFD" },
  { label: "Structural Mechanics", icon: Network, check: true },
  { label: "Thermal Analysis", icon: Thermometer, check: true },
  { label: "Acoustics", icon: Waves, check: true },
  { label: "Electromagnetics", icon: Zap, check: true }
];
const setupItems = [
  { label: "Materials", icon: Box },
  { label: "Boundary Conditions", icon: SlidersHorizontal },
  { label: "Mesh", icon: Grid2X2 },
  { label: "Solver Settings", icon: Settings },
  { label: "Monitors", icon: Activity }
];
const resultItems = [
  { label: "Summary", icon: ClipboardList },
  { label: "Data Explorer", icon: Activity },
  { label: "Reports", icon: FileText }
];

function NavItem({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <button className={`nav-item ${active ? "active" : ""}`} onClick={onClick}>
      <Icon size={14} />
      <span>{item.label}</span>
      {item.check && <Check className="nav-check" size={13} />}
    </button>
  );
}

function LeftSidebar({ activeModule, setActiveModule, open }) {
  return (
    <aside className={`left-sidebar side-panel ${open ? "mobile-open" : ""}`}>
      <div className="project-block">
        <div className="eyebrow">SIMULATION PROJECT</div>
        <div className="project-name">Turbofan_Engine_v7</div>
      </div>
      <div className="side-section">
        <div className="eyebrow">PHYSICS</div>
        {physicsItems.map((item) => (
          <NavItem key={item.label} item={item}
            active={activeModule === (item.tag || item.label.toUpperCase().split(" ")[0])}
            onClick={() => setActiveModule(item.tag || item.label.toUpperCase().split(" ")[0])} />
        ))}
      </div>
      <div className="side-section">
        <div className="eyebrow">SETUP</div>
        {setupItems.map((item) => <NavItem key={item.label} item={item} onClick={() => setActiveModule(item.label.toUpperCase())} />)}
      </div>
      <div className="side-section last-section">
        <div className="eyebrow">RESULTS</div>
        {resultItems.map((item) => <NavItem key={item.label} item={item} onClick={() => setActiveModule(item.label.toUpperCase())} />)}
      </div>
      <div className="sidebar-foot"><span className="online-dot" /> All systems operational</div>
    </aside>
  );
}

function EngineModel({ field, running }) {
  const group = useMemo(() => {
    const g = new THREE.Group();
    const blue = new THREE.MeshStandardMaterial({ color: "#137ab5", metalness: 0.72, roughness: 0.26 });
    const dark = new THREE.MeshStandardMaterial({ color: "#142d48", metalness: 0.85, roughness: 0.3 });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: field === "Temperature" ? "#f28b35" : field === "Pressure" ? "#2f8be8" : "#20b8e8",
      metalness: 0.65, roughness: 0.28, emissive: field === "Temperature" ? "#8c2808" : "#06385c",
      emissiveIntensity: 0.45
    });
    const wire = new THREE.MeshBasicMaterial({ color: "#42bfff", wireframe: true, transparent: true, opacity: 0.19 });
    function cylinder(radiusTop, radiusBottom, length, x, material, radial = 48) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radial, 1, true), material);
      mesh.rotation.z = Math.PI / 2;
      mesh.position.x = x;
      g.add(mesh);
      const edges = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radial, 1, true), wire);
      edges.rotation.z = Math.PI / 2;
      edges.position.x = x;
      g.add(edges);
    }
    cylinder(0.83, 0.83, 2.9, 0.2, dark);
    cylinder(0.73, 0.61, 0.65, -1.45, blue);
    cylinder(0.60, 0.74, 0.65, 1.85, blue);
    cylinder(0.48, 0.40, 1.8, 0.2, dark);
    // Front fan hub and radial blades, arranged in the YZ plane.
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 0.42, 32), blue);
    hub.rotation.z = Math.PI / 2; hub.position.x = -1.82; g.add(hub);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.78), bladeMat);
      blade.position.set(-1.78, Math.cos(a) * 0.39, Math.sin(a) * 0.39);
      blade.rotation.x = -a;
      blade.rotation.y = 0.16;
      g.add(blade);
    }
    // Rear turbine stages.
    for (let stage = 0; stage < 3; stage++) {
      const x = 0.65 + stage * 0.42;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58 - stage * 0.06, 0.055, 10, 48), blue);
      ring.rotation.y = Math.PI / 2; ring.position.x = x; g.add(ring);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.52 - stage * 0.04), bladeMat);
        b.position.set(x, Math.cos(a) * 0.34, Math.sin(a) * 0.34);
        b.rotation.x = -a; g.add(b);
      }
    }
    // Metallic outer rings.
    [-1.42, -0.98, 1.55, 2.05].forEach((x, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(i < 2 ? 0.72 : 0.63, 0.035, 8, 64), blue);
      ring.rotation.y = Math.PI / 2; ring.position.x = x; g.add(ring);
    });
    // Exhaust nozzle.
    cylinder(0.55, 0.69, 0.5, 2.25, dark);
    const nozzle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.065, 10, 64), bladeMat);
    nozzle.rotation.y = Math.PI / 2; nozzle.position.x = 2.52; g.add(nozzle);
    return g;
  }, [field]);
  return <primitive object={group} rotation={[0.08, -0.1, 0]} scale={0.88} />;
}
function AirflowField({ running }) {
  const particlesRef = useRef();
  const count = 2200;

  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.3 + Math.random() * 0.65;

      p[i * 3] = Math.random() * 6 - 3;
      p[i * 3 + 1] = Math.cos(angle) * radius;
      p[i * 3 + 2] = Math.sin(angle) * radius;
    }

    return p;
  }, []);

  useFrame((state, delta) => {
    if (!particlesRef.current || !running) return;

    const p = particlesRef.current.geometry.attributes.position.array;

    for (let i = 0; i < count; i++) {
      const index = i * 3;
      p[index] += delta * 1.5;

      if (p[index] > 3) p[index] = -3;
    }

    particlesRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>

      <pointsMaterial
        color="#27cfff"
        size={0.035}
        transparent
        opacity={0.9}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

function TurbineViewer({ field, running }) {
  return (
    <div className="viewer-wrap">
      <Canvas camera={{ position: [4.8, 2.2, 5.8], fov: 38 }} dpr={[1, 1.8]}>
        <color attach="background" args={["#06101e"]} />
        <fog attach="fog" args={["#06101e", 8, 18]} />
        <ambientLight intensity={1.1} />
        <pointLight position={[-3, 3, 4]} intensity={75} color="#22aaff" />
        <pointLight position={[3, -1, -3]} intensity={55} color="#ff613d" />
        <spotLight position={[0, 5, 2]} intensity={55} angle={0.6} penumbra={1} color="#69d7ff" />
        <Stars radius={35} depth={25} count={550} factor={2} saturation={0.5} fade speed={running ? 1.5 : 0.3} />
        <EngineModel field={field} running={running} />
        <AirflowField running={running} />
        <OrbitControls makeDefault enableDamping dampingFactor={0.06} minDistance={3.5} maxDistance={11} />
      </Canvas>
      <div className="viewer-grid" />
      <div className="viewer-label"><span className="live-dot" /> LIVE 3D MODEL <span className="label-divider">/</span> TURBOFAN ENGINE</div>
      <div className="axis-widget"><span>X</span><span>Y</span><span>Z</span></div>
      <div className="velocity-legend">
        <span className="legend-title">{field.toUpperCase()} FIELD</span>
        <div className={`legend-bar ${field.toLowerCase()}`} />
        <div className="legend-values"><span>750</span><span>600</span><span>450</span><span>300</span><span>150</span><span>0</span></div>
        <small>{field === "Temperature" ? "K" : field === "Velocity" ? "m/s" : "Pa"}</small>
      </div>
      <div className="viewer-tools">
        <button title="Reset camera" onClick={() => window.dispatchEvent(new Event("aerotwin-reset"))}><RotateCcw size={14} /></button>
        <button title="View options"><Camera size={14} /></button>
        <button title="More options"><MoreHorizontal size={16} /></button>
      </div>
    </div>
  );
}

function StatusCard({ running }) {
  return (
    <div className="status-card">
      <div className="status-heading">SIMULATION STATUS</div>
      <div className={`status-state ${running ? "running" : ""}`}><span />{running ? "RUNNING" : "COMPLETED"}</div>
      <div className="status-row"><span>SOLVER</span><b>PINN / PyTorch</b></div>
      <div className="status-row"><span>DEVICE</span><b>GPU / CUDA</b></div>
      <div className="status-row"><span>ELAPSED TIME</span><b>{running ? "00:42:18" : "02:47:13"}</b></div>
      <div className="status-row"><span>ITERATIONS</span><b>12,540</b></div>
      <div className="status-row"><span>CONVERGENCE</span><b>1.2e-06</b></div>
      <div className="mini-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={convergenceData}>
            <Line type="monotone" dataKey="loss" stroke="#42bfff" strokeWidth={1.7} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-foot"><span>1e+01</span><span>12,540 steps</span></div>
    </div>
  );
}

function MetricsCards({ module }) {
  const metrics = metricSets[module] || metricSets.CFD;
  return (
    <div className="metrics-grid">
      {metrics.map(([label, value, unit, Icon]) => (
        <div className="metric-card" key={label}>
          <div className="metric-icon"><Icon size={20} /></div>
          <div className="metric-copy">
            <span>{label}</span>
            <div>{value}<small>{unit}</small></div>
          </div>
        </div>
      ))}
    </div>
  );
}

function SceneTree({ expanded, setExpanded }) {
  const nodes = ["Geometry", "Mesh", "Regions", "Boundary Conditions", "Monitors", "Results"];
  return (
    <div className="scene-tree">
      <div className="tree-root"><ChevronDown size={13} /><Box size={14} /><span>Turbofan_Engine_v7</span><Eye size={14} /></div>
      {nodes.map((node, i) => (
        <div className="tree-node" key={node}>
          <button onClick={() => setExpanded(expanded === node ? "" : node)}>
            {expanded === node ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <span>{node}</span><Eye size={13} className="tree-eye" />
          </button>
          {expanded === node && <div className="tree-child">{i === 0 ? "Engine_Core · Fan · Nozzle" : i === 1 ? "Structured mesh · 248k cells" : i === 2 ? "Fluid · Solid · Interface" : i === 3 ? "Inlet · Outlet · Wall" : i === 4 ? "Temperature · Pressure" : "Scalar fields · Vectors"}</div>}
        </div>
      ))}
    </div>
  );
}

function RightSidebar({ field, setField, onExport }) {
  const [expanded, setExpanded] = useState("");
  const fields = [
    ["Pressure", Network], ["Velocity", Wind], ["Temperature", Thermometer],
    ["Turbulence (k)", Activity], ["Wall Shear Stress", Waves], ["Mach Number", Gauge]
  ];
  return (
    <aside className="right-sidebar side-panel">
      <div className="panel-heading">SCENE EXPLORER</div>
      <SceneTree expanded={expanded} setExpanded={setExpanded} />
      <div className="panel-separator" />
      <div className="panel-heading">RESULT FIELDS</div>
      <div className="field-list">
        {fields.map(([name, Icon]) => (
          <button className={`field-item ${field === name ? "selected" : ""}`} key={name} onClick={() => setField(name)}>
            <Icon size={14} /><span>{name}</span><i />
          </button>
        ))}
      </div>
      <button className="export-button" onClick={onExport}><Download size={14} /> EXPORT RESULTS</button>
    </aside>
  );
}

function Workflow({ activeStep, setActiveStep }) {
  const steps = [
    { label: "SETUP", icon: Check },
    { label: "SIMULATION", icon: Box },
    { label: "POST-PROCESS", icon: Activity },
    { label: "REPORTS", icon: FileText }
  ];
  return (
    <footer className="workflow">
      {steps.map((step, i) => {
        const Icon = step.icon;
        return (
          <div className={`workflow-step ${activeStep === i ? "current" : ""} ${activeStep > i ? "finished" : ""}`} key={step.label}>
            <button className="workflow-icon" onClick={() => setActiveStep(i)}><Icon size={20} /></button>
            <button className="workflow-label" onClick={() => setActiveStep(i)}><b>{i + 1}</b> {step.label}</button>
            {i !== steps.length - 1 && <div className="workflow-arrow" />}
          </div>
        );
      })}
    </footer>
  );
}

function MainToolbar({ module, setModule, running, setRunning }) {
  const tabs = ["CFD", "STRUCTURAL", "THERMAL", "ACOUSTIC"];
  return (
    <div className="main-toolbar">
      <div className="tool-icons">
        {[Box, Network, Thermometer, Waves, Cloud, Microscope, MagnetIcon, Grid2X2, Activity, Camera].map((Icon, i) => (
          <button key={i} className={i === 6 ? "tool-active" : ""} title="Simulation tool"><Icon size={17} /></button>
        ))}
        <button><ChevronDown size={16} /></button>
      </div>
      <div className="overview-row">
        <div>
          <div className="eyebrow">MULTI-PHYSICS OVERVIEW</div>
          <div className="physics-tabs">
            {tabs.map(tab => <button key={tab} className={module === tab ? "selected" : ""} onClick={() => setModule(tab)}>{tab}</button>)}
          </div>
        </div>
        <button className={`run-button ${running ? "is-running" : ""}`} onClick={() => setRunning(!running)}>
          {running ? <Activity size={14} /> : <Play size={14} />}
          {running ? "PAUSE" : "RUN SIMULATION"}
        </button>
      </div>
    </div>
  );
}
function MagnetIcon(props) { return <Network {...props} />; }

function SimulationChart() {
  const temperatureData = [
    { time: "0s", temp: 420 }, { time: "2s", temp: 510 }, { time: "4s", temp: 610 },
    { time: "6s", temp: 690 }, { time: "8s", temp: 740 }, { time: "10s", temp: 760 }
  ];
  return (
    <div className="temperature-panel">
      <div className="temperature-title"><span>TEMPERATURE PROFILE</span><small>Blade surface · Kelvin</small></div>
      <div className="temperature-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={temperatureData}>
            <CartesianGrid stroke="#18304a" strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fill: "#718ba8", fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#718ba8", fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: "#0b1a2d", border: "1px solid #245079", borderRadius: 8, color: "#e9f5ff" }} />
            <Line type="monotone" dataKey="temp" stroke="#36baff" strokeWidth={2} dot={{ r: 2, fill: "#36baff" }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function App() {
  const [module, setModule] = useState("CFD");
  const [field, setField] = useState("Velocity");
  const [running, setRunning] = useState(false);
  const [activeStep, setActiveStep] = useState(1);
  const [mobileNav, setMobileNav] = useState(false);
  const [parameters, setParameters] = useState({
    temperature: 800,
    pressure: 101325,
    speed: 250,
    velocityX: 200,
    velocityY: 0,
    velocityZ: 0,
    density: 1.225,
    turbulence: 5
  });

  const updateParameter = (name, value) => {
    setParameters(prev => ({
      ...prev,
      [name]: Number(value)
    }));
  };

  const handleExport = () => {
    const rows = [
      ["Metric", "Value", "Unit"],
      ["Pressure Drop", "2.31", "kPa"],
      ["Thrust", "128.4", "kN"],
      ["Efficiency", "89.7", "%"],
      ["Maximum Temperature", "1482", "K"],
      ["Mass Flow", "54.3", "kg/s"]
    ];
    const csv = rows.map(row => row.join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "aerotwin-simulation-results.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-shell">
      <Topbar onMenu={() => setMobileNav(!mobileNav)} />
      <main className="dashboard-layout">
        <LeftSidebar activeModule={module} setActiveModule={setModule} open={mobileNav} />
        <section className="center-column">
          <MainToolbar module={module} setModule={setModule} running={running} setRunning={setRunning} />

          <div className="simulation-input-panel">
            <h2>Manual Simulation Parameters</h2>
            <div className="parameter-grid">
              {[
                ["Temperature (K)", "temperature"],
                ["Pressure (Pa)", "pressure"],
                ["Speed (m/s)", "speed"],
                ["Velocity X (m/s)", "velocityX"],
                ["Velocity Y (m/s)", "velocityY"],
                ["Velocity Z (m/s)", "velocityZ"],
                ["Density (kg/m³)", "density"],
                ["Turbulence (%)", "turbulence"]
              ].map(([label, key]) => (
                <label key={key}>
                  {label}
                  <input
                    type="number"
                    value={parameters[key]}
                    onChange={(e) => updateParameter(key, e.target.value)}
                  />
                </label>
              ))}
            </div>
          </div>
          <div className="visualization-card">
            <TurbineViewer field={field} running={running} />
            <StatusCard running={running} />
          </div>
          <MetricsCards module={module} />
          <SimulationChart />
        </section>
        <RightSidebar field={field} setField={setField} onExport={handleExport} />
      </main>
      <Workflow activeStep={activeStep} setActiveStep={setActiveStep} />
      <div className="app-footer"><span>AEROTWIN DIGITAL TWIN PLATFORM</span><span>SCIENTIFIC MACHINE LEARNING <i /> SYSTEM READY</span></div>
    </div>
  );
}
