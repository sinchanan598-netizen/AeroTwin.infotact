
import { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Center } from "@react-three/drei";
import * as THREE from "three";

import HeatPlayback from "./HeatPlayback";
import { makeBladeGeometry } from "./bladeGeometry";

export default function BladeViewer() {

  // Generate turbine blade geometry
  const geometry = useMemo(() => {
    const geo = makeBladeGeometry(100, 60);

    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    return geo;
  }, []);

  // Download blade coordinates for Python PINN
  const downloadVertices = () => {

    const vertices = Array.from(
      geometry.attributes.position.array
    );

    const json = JSON.stringify(vertices, null, 2);

    const blob = new Blob(
      [json],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "vertices.json";

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  return (
    <section className="blade-viewer">

      <div
        style={{
          width: "100%",
          height: "500px",
          background: "#07111f",
          borderRadius: "12px",
          overflow: "hidden"
        }}
      >

        <Canvas
          camera={{
            position: [3, 2.5, 4],
            fov: 45,
            near: 0.1,
            far: 100
          }}
          gl={{
            antialias: true
          }}
        >

          <color
            attach="background"
            args={["#07111f"]}
          />

          {/* Lighting */}
          <ambientLight intensity={1.5} />

          <directionalLight
            position={[5, 5, 5]}
            intensity={1}
          />

          {/* Turbine Blade */}
          <Center>
            <mesh geometry={geometry}>

              <meshBasicMaterial
                vertexColors
                side={THREE.DoubleSide}
              />

            </mesh>
          </Center>

          {/* Interactive camera controls */}
          <OrbitControls
            enableRotate={true}
            enableZoom={true}
            enablePan={true}
            minDistance={2}
            maxDistance={12}
          />

          {/* Grid */}
          <gridHelper
            args={[10, 20, "#17435c", "#102b40"]}
            position={[0, -1.8, 0]}
          />

        </Canvas>

      </div>

      {/* Temperature playback */}
      <HeatPlayback geometry={geometry} />

      {/* Download coordinates */}
      <button
        onClick={downloadVertices}
        style={{
          marginTop: "15px",
          padding: "12px 20px",
          background: "#063d59",
          color: "#00d9ff",
          border: "1px solid #00c8ff",
          borderRadius: "8px",
          cursor: "pointer",
          fontWeight: "bold"
        }}
      >
        Download Blade Vertices
      </button>

    </section>
  );
}
