import * as THREE from "three";

// Twist-free airfoil blade: x = chord (leading edge at x = -1), y = thickness, z = span
export function makeBladeGeometry(around = 80, spanwise = 40) {
  const pos = [];
  const index = [];
  for (let j = 0; j <= spanwise; j++) {
    for (let i = 0; i < around; i++) {
      const a = (i / around) * Math.PI * 2;
      const x = (1 - Math.cos(a)) / 2;
      const half = 0.9 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x ** 2 +
        0.2843 * x ** 3 - 0.1015 * x ** 4);
      const camber = 0.32 * x * (1 - x);
      const y = camber + Math.sign(Math.sin(a)) * half;
      pos.push(x * 2 - 1, y * 2, (j / spanwise) * 3 - 1.5);
    }
  }
  for (let j = 0; j < spanwise; j++) {
    for (let i = 0; i < around; i++) {
      const a = j * around + i;
      const b = j * around + ((i + 1) % around);
      index.push(a, b, a + around, b, b + around, a + around);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(0.5), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
