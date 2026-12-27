
import React from "react";

const actualData = [520, 545, 570, 600, 625, 650, 675, 700, 725];
const predictedData = [522, 542, 573, 597, 628, 647, 678, 697, 728];

export default function PredictionChart() {
  const width = 600;
  const height = 220;

  const getPoints = (data) =>
    data.map((value, index) => {
      const x = 45 + (index / (data.length - 1)) * 520;
      const y = 180 - ((value - 450) / 350) * 145;
      return `${x},${y}`;
    }).join(" ");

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
        <span><i className="predicted-dot" /> PINN Predicted</span>
        <span className="demo-label">DEMO DATA</span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="prediction-svg"
      >
        {[450, 550, 650, 750].map((value) => {
          const y = 180 - ((value - 450) / 350) * 145;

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
          const [x, y] = getPoints(actualData)
            .split(" ")[index].split(",");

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

import React from "react";

const actualTemperatures = [
  650, 660, 675, 690, 705,
  720, 735, 750, 765, 780
];

const predictedTemperatures = [
  652, 663, 673, 693, 702,
  723, 732, 753, 762, 783
];

function createPoints(data) {
  const width = 600;
  const height = 220;
  const min = 640;
  const max = 790;

  return data
    .map((value, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - ((value - min) / (max - min)) * height;

      return `${x},${y}`;
    })
    .join(" ");
}

export default function PredictionChart() {
  return (
    <section className="prediction-card">
      <div className="prediction-header">
        <div>
          <h2>Temperature Analytics</h2>
          <p>Actual vs PINN Predicted Temperature</p>
        </div>

        <span className="prediction-status">Demo Data</span>
      </div>

      <div className="prediction-legend">
        <span>
          <i className="actual-dot"></i>
          Actual Temperature
        </span>

        <span>
          <i className="predicted-dot"></i>
          Predicted Temperature
        </span>
      </div>

      <div className="prediction-chart">
        <svg
          viewBox="0 0 600 260"
          preserveAspectRatio="none"
        >
          {[0, 1, 2, 3, 4].map((item) => (
            <line
              key={item}
              x1="0"
              y1={item * 55}
              x2="600"
              y2={item * 55}
              stroke="#26384b"
              strokeWidth="1"
            />
          ))}

          <polyline
            points={createPoints(actualTemperatures)}
            fill="none"
            stroke="#00d9ff"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          <polyline
            points={createPoints(predictedTemperatures)}
            fill="none"
            stroke="#ff9633"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray="7 5"
          />
        </svg>
      </div>

      <div className="prediction-axis">
        <span>Measurement 1</span>
        <span>Measurement 10</span>
      </div>

      <p className="prediction-note">
        Illustrative sample values. Live model predictions
        will be connected in a later integration step.
      </p>
    </section>
  );
}
