
import * as THREE from "three";

export function createTurbineBlade() {

  const span = 5;
  const stations = 30;
  const samples = 40;

  const vertices = [];
  const indices = [];

  // -------------------------------------
  // 1. Generate NACA 0012 airfoil
  // -------------------------------------

  function createAirfoil(chord) {

    const points = [];

    // Upper surface
    for (let i = 0; i <= samples; i++) {

      const x = 1 - i / samples;

      const thickness =
        5 * 0.12 *
        (
          0.2969 * Math.sqrt(x)
          - 0.1260 * x
          - 0.3516 * x * x
          + 0.2843 * x * x * x
          - 0.1015 * x * x * x * x
        );

      points.push({
        x: x * chord,
        z: thickness * chord
      });
    }

    // Lower surface
    for (let i = samples - 1; i >= 1; i--) {

      const x = 1 - i / samples;

      const thickness =
        5 * 0.12 *
        (
          0.2969 * Math.sqrt(x)
          - 0.1260 * x
          - 0.3516 * x * x
          + 0.2843 * x * x * x
          - 0.1015 * x * x * x * x
        );

      points.push({
        x: x * chord,
        z: -thickness * chord
      });
    }

    return points;
  }

  const ringSize = samples * 2;

  // -------------------------------------
  // 2. Generate blade sections
  // -------------------------------------

  for (let j = 0; j <= stations; j++) {

    const t = j / stations;
    const y = t * span;

    // Blade taper
    const chord = 1.2 - 0.75 * t;

    // Blade twist
    const twist = THREE.MathUtils.degToRad(
      20 * (1 - t)
    );

    const airfoil = createAirfoil(chord);

    for (const point of airfoil) {

      const x = point.x - chord * 0.25;
      const z = point.z;

      // Apply twist
      const rotatedX =
        x * Math.cos(twist) +
        z * Math.sin(twist);

      const rotatedZ =
        -x * Math.sin(twist) +
        z * Math.cos(twist);

      vertices.push(
        rotatedX,
        y,
        rotatedZ
      );
    }
  }

  // -------------------------------------
  // 3. Connect blade sections
  // -------------------------------------

  for (let j = 0; j < stations; j++) {

    for (let i = 0; i < ringSize; i++) {

      const next = (i + 1) % ringSize;

      const a = j * ringSize + i;
      const b = j * ringSize + next;

      const c = (j + 1) * ringSize + i;
      const d = (j + 1) * ringSize + next;

      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  // -------------------------------------
  // 4. Generate root and tip caps
  // -------------------------------------

  const rootContour = [];
  const tipContour = [];

  for (let i = 0; i < ringSize; i++) {

    const rootIndex = i * 3;
    const tipIndex = (stations * ringSize + i) * 3;

    rootContour.push(
      new THREE.Vector2(
        vertices[rootIndex],
        vertices[rootIndex + 2]
      )
    );

    tipContour.push(
      new THREE.Vector2(
        vertices[tipIndex],
        vertices[tipIndex + 2]
      )
    );
  }

  const rootTriangles =
    THREE.ShapeUtils.triangulateShape(rootContour, []);

  const tipTriangles =
    THREE.ShapeUtils.triangulateShape(tipContour, []);

  // Root cap
  for (const triangle of rootTriangles) {

    const [a, b, c] = triangle;

    indices.push(a, c, b);
  }

  // Tip cap
  const tipOffset = stations * ringSize;

  for (const triangle of tipTriangles) {

    const [a, b, c] = triangle;

    indices.push(
      tipOffset + a,
      tipOffset + b,
      tipOffset + c
    );
  }

  // -------------------------------------
  // 5. Create BufferGeometry
  // -------------------------------------

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );

  geometry.setIndex(indices);

  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  // -------------------------------------
  // 6. Mesh integrity validation
  // -------------------------------------

  const edgeCounts = new Map();

  const indexArray = geometry.index.array;

  for (let i = 0; i < indexArray.length; i += 3) {

    const triangle = [
      indexArray[i],
      indexArray[i + 1],
      indexArray[i + 2]
    ];

    for (let j = 0; j < 3; j++) {

      const a = triangle[j];
      const b = triangle[(j + 1) % 3];

      const key =
        `${Math.min(a, b)}-${Math.max(a, b)}`;

      edgeCounts.set(
        key,
        (edgeCounts.get(key) || 0) + 1
      );
    }
  }

  let boundaryEdges = 0;
  let nonManifoldEdges = 0;

  for (const count of edgeCounts.values()) {

    if (count === 1) {
      boundaryEdges++;
    }

    if (count > 2) {
      nonManifoldEdges++;
    }
  }

  // -------------------------------------
  // 7. Geometry diagnostics
  // -------------------------------------

  console.log("========== AEROTWIN BLADE ==========");

  console.log(
    "Blade vertices:",
    geometry.attributes.position.count
  );

  console.log(
    "Blade triangles:",
    geometry.index.count / 3
  );

  console.log(
    "Geometry bounding box:",
    geometry.boundingBox
  );

  console.log(
    "Blade dimensions:",
    geometry.boundingBox.getSize(new THREE.Vector3())
  );

  console.log(
    "Boundary edges:",
    boundaryEdges
  );

  console.log(
    "Non-manifold edges:",
    nonManifoldEdges
  );

  console.log("===================================");

  // -------------------------------------
  // 8. Blade material
  // -------------------------------------

  const material = new THREE.MeshStandardMaterial({

    color: 0x55b7ff,

    metalness: 0.2,

    roughness: 0.65,

    side: THREE.DoubleSide,

    flatShading: false

  });

  // -------------------------------------
  // 9. Create blade mesh
  // -------------------------------------

  const blade = new THREE.Mesh(
    geometry,
    material
  );

  blade.castShadow = true;
  blade.receiveShadow = true;

  return blade;
}
