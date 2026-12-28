
import React, { useMemo, useState } from "react";
import PredictionChart from "./components/PredictionChart";
import TurbineViewer from "./components/TurbineViewer";
import "./styles.css";

// Synthetic temperature calculation for dashboard demonstration
function bladeTemperature(base, u, v) {
  const leadingEdge = 100 * Math.exp(-Math.pow((u - 0.15) / 0.23, 2));
  const tipHeating = 220 * v;
  const centerHeating = 45 * Math.sin(v * Math.PI);

  return base + leadingEdge + tipHeating + centerHeating;
}

function TemperatureGraph({ data }) {
  const points = data
    .map((value, i) => {
      const x = 35 + (i / (data.length - 1)) * 290;
      const min = 350;
      const max = 1400;
      const y = 125 - ((value - min) / (max - min)) * 95;
      return `${x},${y}`;
    })
    .join(" ");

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
            x1="35"
            y1={y}
            x2="325"
            y2={y}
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

        <text x="35" y="153" fill="#8ca9bf" fontSize="10">
          ROOT
        </text>
        <text
          x="325"
          y="153"
          fill="#8ca9bf"
          fontSize="10"
          textAnchor="end"
        >
          TIP
        </text>
      </svg>
    </div>
  );
}

export default function App() {
  const [temperature, setTemperature] = useState(520);

  // Generate demonstration graph data
  const graphData = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) =>
        bladeTemperature(temperature, 0.15, i / 8)
      ),
    [temperature]
  );

  const average = Math.round(
    graphData.reduce((sum, value) => sum + value, 0) / graphData.length
  );

  const maximum = Math.round(Math.max(...graphData));

  return (
    <div className="dashboard">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">A</div>
          <div>
            <h2>AEROTWIN</h2>
            <p>PHYSICS INFORMED NEURAL NETWORKS</p>
          </div>
        </div>

        <div className="live-status">
          <span className="live-dot" />
          3D THERMAL VISUALIZATION
        </div>
      </header>

      <main className="visualization">
        {/* Member 4: Integrated turbine blade viewer */}
        <div className="scene-container">
          <TurbineViewer temperature={temperature} />
        </div>

        <div className="scene-heading">
          <span>SIMULATION / 01</span>
          <h1>Turbine Blade</h1>
          <p>3D Thermal Distribution Model</p>
        </div>

        <div className="model-label">
          <span className="live-dot" /> 3D MODEL ACTIVE
        </div>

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

        <TemperatureGraph data={graphData} />

        <div className="bottom-info">
          <span>DRAG TO ROTATE</span>
          <span>SCROLL TO ZOOM</span>
          <span>RIGHT CLICK TO PAN</span>
        </div>
      </main>

      <PredictionChart
        temperature={temperature}
        actualData={graphData}
      />
    </div>
  );
}
