
import * as THREE from "three";

/**
 * AeroTwin - 3D Turbine Blade Geometry
 *
 * X = Chord direction
 * Y = Blade thickness
 * Z = Blade span direction
 *
 * Supports thermal vertex colours.
 */

export function makeBladeGeometry(
  around = 100,
  spanwise = 60,
  options = {}
) {
  const {
    spanLength = 3,
    chordLength = 2,
    thicknessScale = 2,
    twistDegrees = 8,
    taper = 0.75
  } = options;

  const positions = [];
  const indices = [];
  const colors = [];

  const halfSpan = spanLength / 2;
  const twistRadians = THREE.MathUtils.degToRad(twistDegrees);

  // Generate blade surface
  for (let j = 0; j <= spanwise; j++) {

    const v = j / spanwise;

    // Gradually reduce chord towards blade tip
    const chordScale = 1 - (1 - taper) * v;

    // Gradual blade twist
    const twist = twistRadians * v;

    for (let i = 0; i < around; i++) {

      const angle = (i / around) * Math.PI * 2;

      // Airfoil chord coordinate
      const x = (1 - Math.cos(angle)) / 2;

      // NACA-style thickness distribution
      const thickness =
        0.2969 * Math.sqrt(x) -
        0.1260 * x -
        0.3516 * x ** 2 +
        0.2843 * x ** 3 -
        0.1015 * x ** 4;

      const halfThickness = 0.9 * thickness;

      // Blade camber
      const camber = 0.32 * x * (1 - x);

      const y =
        camber +
        Math.sign(Math.sin(angle)) * halfThickness;

      // Original airfoil coordinates
      let px = (x * 2 - 1) * chordLength * chordScale;
      let py = y * thicknessScale;

      // Apply twist
      const rotatedX =
        px * Math.cos(twist) -
        py * Math.sin(twist);

      const rotatedY =
        px * Math.sin(twist) +
        py * Math.cos(twist);

      const pz = v * spanLength - halfSpan;

      positions.push(
        rotatedX,
        rotatedY,
        pz
      );

      // White base colour allows thermal colours
      // to be applied later through vertexColors.
      colors.push(1, 1, 1);
    }
  }

  // Connect blade sections with triangles
  for (let j = 0; j < spanwise; j++) {

    for (let i = 0; i < around; i++) {

      const a = j * around + i;

      const b =
        j * around + ((i + 1) % around);

      const c = a + around;
      const d = b + around;

      indices.push(
        a, b, c,
        b, d, c
      );
    }
  }

  // Add root and tip centre vertices
  const rootCenter = positions.length / 3;

  positions.push(0, 0, -halfSpan);
  colors.push(1, 1, 1);

  const tipCenter = positions.length / 3;

  positions.push(0, 0, halfSpan);
  colors.push(1, 1, 1);

  // Close root and tip surfaces
  for (let i = 0; i < around; i++) {

    const next = (i + 1) % around;

    // Root cap
    indices.push(
      rootCenter,
      next,
      i
    );

    // Tip cap
    indices.push(
      tipCenter,
      spanwise * around + i,
      spanwise * around + next
    );
  }

  // Create Three.js geometry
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
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return geometry;
}
