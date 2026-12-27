
import React from "react";

export default function PredictionChart({ temperature, actualData }) {
  const width = 600;
  const height = 220;

  // Illustrative comparison only; not actual PINN inference.
  const offsets = [2, -3, 3, -2, 2, -3, 3, -2, 2];

  const predictedData = actualData.map(
    (value, index) => value + offsets[index % offsets.length]
  );

  const getPoints = (data) =>
    data
      .map((value, index) => {
        const x = 45 + (index / (data.length - 1)) * 520;
        const y = 180 - ((value - 350) / 1050) * 145;
        return `${x},${y}`;
      })
      .join(" ");

  return (
    <div className="prediction-card">
      <div className="prediction-header">
        <div>
          <span className="eyebrow">PINN MODEL ANALYSIS</span>
          <h3>Actual vs Predicted Temperature</h3>
        </div>
        <span className="prediction-unit">K</span>
      </div>

      <div className="prediction-legend">
        <span><i className="actual-dot" /> Actual</span>
        <span><i className="predicted-dot" /> Estimated (demo)</span>
        <span className="demo-label">DEMO DATA</span>
      </div>

      <div className="prediction-reading">
        Base Temperature: {temperature} K
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="prediction-svg">
        {[450, 700, 950, 1200].map((value) => {
          const y = 180 - ((value - 350) / 1050) * 145;

          return (
            <g key={value}>
              <line
                x1="45"
                y1={y}
                x2="565"
                y2={y}
                stroke="#284056"
                strokeDasharray="4 5"
              />
              <text
                x="35"
                y={y + 4}
                fill="#829db2"
                fontSize="11"
                textAnchor="end"
              >
                {value}
              </text>
            </g>
          );
        })}

        <polyline
          points={getPoints(actualData)}
          fill="none"
          stroke="#00d9ff"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        <polyline
          points={getPoints(predictedData)}
          fill="none"
          stroke="#ff9a42"
          strokeWidth="3"
          strokeDasharray="7 5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {actualData.map((value, index) => {
          const x = 45 + (index / (actualData.length - 1)) * 520;
          const y = 180 - ((value - 350) / 1050) * 145;

          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="4"
              fill="#00d9ff"
              stroke="#07111f"
              strokeWidth="2"
            />
          );
        })}

        <text x="45" y="210" fill="#829db2" fontSize="11">
          ROOT
        </text>

        <text
          x="565"
          y="210"
          fill="#829db2"
          fontSize="11"
          textAnchor="end"
        >
          TIP
        </text>
      </svg>
    </div>
  );
}
