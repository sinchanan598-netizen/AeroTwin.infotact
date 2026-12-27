
import * as THREE from "three";
import {
  MeshBVH,
  ExtendedTriangle
} from "three-mesh-bvh";

// ========================================
// 1. SELF-INTERSECTION VALIDATION
// ========================================

function validateSelfIntersections(geometry) {

  console.log("========== SELF-INTERSECTION CHECK ==========");

  if (!geometry.index) {
    throw new Error("BVH validation requires indexed geometry.");
  }

  const boundsTree = new MeshBVH(geometry, {
    indirect: true,
    maxDepth: 40,
    targetLeafSize: 8
  });

  const position = geometry.attributes.position;
  const index = geometry.index;

  const triangleCount = index.count / 3;

  const queryTriangle = new ExtendedTriangle();
  const queryBounds = new THREE.Box3();

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();

  const intersections = [];
  const sharedVertexContacts = [];

  let candidatePairs = 0;

  const tolerance = 1e-9;

  function getVertexIds(triangleIndex) {
    return [
      index.getX(triangleIndex * 3),
      index.getX(triangleIndex * 3 + 1),
      index.getX(triangleIndex * 3 + 2)
    ];
  }

  function sharesVertex(idsA, idsB) {
    return idsA.some(id => idsB.includes(id));
  }

  for (let i = 0; i < triangleCount; i++) {

    const idsA = getVertexIds(i);

    a.fromBufferAttribute(position, idsA[0]);
    b.fromBufferAttribute(position, idsA[1]);
    c.fromBufferAttribute(position, idsA[2]);

    queryTriangle.set(a, b, c);
    queryTriangle.needsUpdate = true;

    queryBounds.setFromPoints([a, b, c]);
    queryBounds.expandByScalar(tolerance);

    boundsTree.shapecast({

      intersectsBounds: box =>
        box.intersectsBox(queryBounds),

      intersectsTriangle: (otherTriangle, bvhTriangleIndex) => {

        // Map BVH index to original geometry triangle index.
        const otherIndex =
          boundsTree.resolveTriangleIndex(bvhTriangleIndex);

        // Avoid duplicate pairs.
        if (otherIndex <= i) {
          return false;
        }

        candidatePairs++;

        const idsB = getVertexIds(otherIndex);

        // Refresh cached data for the BVH triangle.
        // Test triangle intersection.
        if (queryTriangle.intersectsTriangle(otherTriangle)) {

          const result = {
            triangleA: i,
            triangleB: otherIndex
          };

          if (sharesVertex(idsA, idsB)) {
            sharedVertexContacts.push(result);
          } else {
            intersections.push(result);
          }
        }

        return false;
      }
    });
  }

  console.log("Triangles checked:", triangleCount);
  console.log("Candidate pairs:", candidatePairs);

  console.log(
    "Non-shared-vertex intersection candidates:",
    intersections.length
  );

  console.log(
    "Shared-vertex intersection contacts:",
    sharedVertexContacts.length
  );

  console.log(
    "Potential intersection details:",
    intersections
  );

  console.log(
    "Shared-vertex contact details:",
    sharedVertexContacts
  );

  if (
    intersections.length === 0 &&
    sharedVertexContacts.length === 0
  ) {
    console.log("No intersections detected by this test.");
  } else {
    console.warn(
      "Intersection candidates require geometric inspection."
    );
  }

  console.log("=============================================");

  return {
    triangleCount,
    candidatePairs,
    intersections,
    sharedVertexContacts
  };
}

// ========================================
// 2. CREATE TURBINE BLADE
// ========================================

export function createTurbineBlade() {

  const span = 5;
  const stations = 30;
  const samples = 40;

  const vertices = [];
  const indices = [];

  // -------------------------------------
  // 2.1 Generate NACA 0012 airfoil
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
  // 2.2 Generate blade sections
  // -------------------------------------

  for (let j = 0; j <= stations; j++) {

    const t = j / stations;
    const y = t * span;

    const chord = 1.2 - 0.75 * t;

    const twist = THREE.MathUtils.degToRad(
      20 * (1 - t)
    );

    const airfoil = createAirfoil(chord);

    for (const point of airfoil) {

      const x = point.x - chord * 0.25;
      const z = point.z;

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
  // 2.3 Connect blade sections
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
  // 2.4 Generate root and tip caps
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

  for (const triangle of rootTriangles) {

    const [a, b, c] = triangle;

    indices.push(a, c, b);
  }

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
  // 3. Create BufferGeometry
  // -------------------------------------

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );

  geometry.setIndex(indices);

  geometry.computeBoundingBox();

  const indexArray = geometry.index.array;
  const position = geometry.attributes.position;

  // -------------------------------------
  // 4. Face winding and area validation
  // -------------------------------------

  const edgeMap = new Map();

  let degenerateTriangles = 0;
  const degenerateTriangleIds = [];

  let minimumAreaSquared = Infinity;
  let maximumAreaSquared = 0;

  const areaThreshold = 1e-20;

  for (let i = 0; i < indexArray.length; i += 3) {

    const a = indexArray[i];
    const b = indexArray[i + 1];
    const c = indexArray[i + 2];

    const va = new THREE.Vector3()
      .fromBufferAttribute(position, a);

    const vb = new THREE.Vector3()
      .fromBufferAttribute(position, b);

    const vc = new THREE.Vector3()
      .fromBufferAttribute(position, c);

    const ab = new THREE.Vector3().subVectors(vb, va);
    const ac = new THREE.Vector3().subVectors(vc, va);

    const areaVector = new THREE.Vector3()
      .crossVectors(ab, ac);

    const areaSquared = areaVector.lengthSq();

    minimumAreaSquared = Math.min(
      minimumAreaSquared,
      areaSquared
    );

    maximumAreaSquared = Math.max(
      maximumAreaSquared,
      areaSquared
    );

    if (areaSquared < areaThreshold) {

      degenerateTriangles++;

      degenerateTriangleIds.push({
        triangle: i / 3,
        vertices: [a, b, c],
        areaSquared
      });
    }

    const triangleEdges = [
      [a, b],
      [b, c],
      [c, a]
    ];

    for (const [start, end] of triangleEdges) {

      const key =
        `${Math.min(start, end)}-${Math.max(start, end)}`;

      const direction = start < end ? 1 : -1;

      if (!edgeMap.has(key)) {
        edgeMap.set(key, []);
      }

      edgeMap.get(key).push(direction);
    }
  }

  // -------------------------------------
  // 5. Edge consistency validation
  // -------------------------------------

  let boundaryEdges = 0;
  let nonManifoldEdges = 0;
  let inconsistentWindingEdges = 0;

  for (const directions of edgeMap.values()) {

    if (directions.length === 1) {

      boundaryEdges++;

    } else if (directions.length > 2) {

      nonManifoldEdges++;

    } else if (directions[0] === directions[1]) {

      inconsistentWindingEdges++;
    }
  }

  // -------------------------------------
  // 6. Signed volume
  // -------------------------------------

  function calculateSignedVolume() {

    let volume = 0;

    const currentIndices = geometry.index.array;

    for (let i = 0; i < currentIndices.length; i += 3) {

      const a = new THREE.Vector3()
        .fromBufferAttribute(position, currentIndices[i]);

      const b = new THREE.Vector3()
        .fromBufferAttribute(position, currentIndices[i + 1]);

      const c = new THREE.Vector3()
        .fromBufferAttribute(position, currentIndices[i + 2]);

      const cross = new THREE.Vector3().crossVectors(b, c);

      volume += a.dot(cross) / 6;
    }

    return volume;
  }

  const orientationTolerance = 1e-12;

  const originalSignedVolume = calculateSignedVolume();

  // -------------------------------------
  // 7. Correct global face orientation
  // -------------------------------------

  let orientationCorrected = false;

  if (originalSignedVolume < -orientationTolerance) {

    const correctedIndices = geometry.index.array;

    for (let i = 0; i < correctedIndices.length; i += 3) {

      const temp = correctedIndices[i + 1];

      correctedIndices[i + 1] = correctedIndices[i + 2];

      correctedIndices[i + 2] = temp;
    }

    geometry.index.needsUpdate = true;

    orientationCorrected = true;

    console.log("Face winding corrected: INWARD -> OUTWARD");
  }

  const correctedSignedVolume = calculateSignedVolume();

  let globalOrientation = "UNDETERMINED";

  if (correctedSignedVolume > orientationTolerance) {

    globalOrientation = "OUTWARD";

  } else if (correctedSignedVolume < -orientationTolerance) {

    globalOrientation = "INWARD";
  }

  // -------------------------------------
  // 8. Vertex normals
  // -------------------------------------

  geometry.computeVertexNormals();

  // -------------------------------------
  // 9. Self-intersection validation
  // -------------------------------------

  const selfIntersectionResults =
    validateSelfIntersections(geometry);

  // -------------------------------------
  // 10. Geometry diagnostics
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
    "Blade dimensions:",
    geometry.boundingBox.getSize(new THREE.Vector3())
  );

  console.log("Boundary edges:", boundaryEdges);

  console.log("Non-manifold edges:", nonManifoldEdges);

  console.log(
    "Inconsistent winding edges:",
    inconsistentWindingEdges
  );

  console.log("Degenerate triangles:", degenerateTriangles);

  console.log(
    "Minimum triangle area squared:",
    minimumAreaSquared
  );

  console.log(
    "Maximum triangle area squared:",
    maximumAreaSquared
  );

  console.log(
    "Degenerate triangle details:",
    degenerateTriangleIds
  );

  console.log("Original signed volume:", originalSignedVolume);

  console.log("Corrected signed volume:", correctedSignedVolume);

  console.log("Orientation corrected:", orientationCorrected);

  console.log("Global orientation:", globalOrientation);

  console.log(
    "Self-intersection results:",
    selfIntersectionResults
  );

  console.log("===================================");

  // -------------------------------------
  // 11. Material
  // -------------------------------------

  const material = new THREE.MeshStandardMaterial({

    color: 0x55b7ff,

    metalness: 0.2,

    roughness: 0.65,

    side: THREE.DoubleSide,

    flatShading: false
  });

  // -------------------------------------
  // 12. Create blade mesh
  // -------------------------------------

  const blade = new THREE.Mesh(
    geometry,
    material
  );

  blade.castShadow = true;
  blade.receiveShadow = true;

  return blade;
}