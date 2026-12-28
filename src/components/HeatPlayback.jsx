// Week 3: time slider for a react-three-fiber mesh.
// Use inside your page (outside <Canvas>), passing the blade's BufferGeometry:
//   <HeatPlayback geometry={bladeGeometry} />
// The blade material must be: <meshStandardMaterial vertexColors />
import { useEffect, useState } from "react";
import * as THREE from "three";

export default function HeatPlayback({ geometry, url = "/frames.json" }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    fetch(url)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setError("Could not load frames.json. Check it is in public/."));
  }, [url]);

  // Repaint vertex colours whenever the frame changes
  useEffect(() => {
    if (!data || !geometry) return;
    const temps = data.frames[frame];
    const count = geometry.attributes.position.count;
    if (temps.length !== count) {
      setError(`Frames have ${temps.length} points but the mesh has ${count}. Re-export vertices.json.`);
      return;
    }
    let attr = geometry.getAttribute("color");
    if (!attr) {
      attr = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
      geometry.setAttribute("color", attr);
    }
    const c = new THREE.Color();
    temps.forEach((T, i) => {
      const v = Math.min(1, Math.max(0, T)); // fixed scale for all frames
      c.setHSL((1 - v) * 0.66, 1, 0.5);      // blue (cold) to red (hot)
      attr.setXYZ(i, c.r, c.g, c.b);
    });
    attr.needsUpdate = true;
  }, [data, frame, geometry]);

  useEffect(() => {
    if (!playing || !data) return;
    const id = setInterval(
      () => setFrame((f) => (f + 1) % data.frames.length),
      (data.duration * 1000) / (data.frames.length - 1)
    );
    return () => clearInterval(id);
  }, [playing, data]);

  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p>Loading temperature frames</p>;

  const last = data.frames.length - 1;
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <button onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
      <input
        type="range" min={0} max={last} value={frame} aria-label="Time"
        style={{ flex: 1 }}
        onChange={(e) => { setPlaying(false); setFrame(Number(e.target.value)); }}
      />
      <span>{((frame / last) * data.duration).toFixed(1)} s</span>
    </div>
  );
}
