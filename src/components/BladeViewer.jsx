import { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import HeatPlayback from "./HeatPlayback";
import { makeBladeGeometry } from "./bladeGeometry";

export default function BladeViewer() {
  const geometry = useMemo(() => makeBladeGeometry(), []);

  // Saves the mesh points so Python predicts temperature at exactly these
  const downloadVertices = () => {
    const json = JSON.stringify(Array.from(geometry.attributes.position.array));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    link.download = "vertices.json";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <section>
      <div style={{ height: 420 }}>
        <Canvas camera={{ position: [3, 2.5, 3.5], fov: 45 }}>
          <mesh geometry={geometry}>
            {/* unlit, so the colours match the temperature scale */}
            <meshBasicMaterial vertexColors side={THREE.DoubleSide} />
          </mesh>
          <OrbitControls />
        </Canvas>
      </div>
      <HeatPlayback geometry={geometry} />
      <button onClick={downloadVertices}>Download vertices.json</button>
    </section>
  );
}
