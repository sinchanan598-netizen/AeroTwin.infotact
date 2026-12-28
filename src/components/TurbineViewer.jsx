
import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createTurbineBlade } from "./TurbineBlade.js";

export default function TurbineViewer({ temperature = 520 }) {
  const mountRef = useRef(null);
  const updateHeatmapRef = useRef(null);

  // --------------------------------
  // 1. Update thermal colors
  // --------------------------------

  useEffect(() => {
    if (updateHeatmapRef.current) {
      updateHeatmapRef.current(temperature);
    }
  }, [temperature]);

  // --------------------------------
  // 2. Create Three.js scene
  // --------------------------------

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#07111f");

    const camera = new THREE.PerspectiveCamera(
      38,
      1,
      0.1,
      100
    );

    camera.position.set(5.5, 4.0, 8.0);

    // --------------------------------
    // 3. Renderer
    // --------------------------------

    const renderer = new THREE.WebGLRenderer({
      antialias: true
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 2)
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    container.appendChild(renderer.domElement);

    // --------------------------------
    // 4. Orbit controls
    // --------------------------------

    const controls = new OrbitControls(
      camera,
      renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.5;
    controls.maxDistance = 14;

    controls.target.set(0, 2.5, 0);
    controls.update();

    // --------------------------------
    // 5. Lighting
    // --------------------------------

    scene.add(
      new THREE.AmbientLight(0xffffff, 1.7)
    );

    const keyLight = new THREE.DirectionalLight(
      0xffffff,
      3
    );

    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const blueLight = new THREE.DirectionalLight(
      0x00aaff,
      1.4
    );

    blueLight.position.set(-4, 2, -3);
    scene.add(blueLight);

    const warmLight = new THREE.PointLight(
      0xff8a32,
      12
    );

    warmLight.position.set(2, 4, -3);
    scene.add(warmLight);

    // --------------------------------
    // 6. Create Member 4 turbine geometry
    // --------------------------------

    const blade = createTurbineBlade();

    const geometry = blade.geometry;

    geometry.computeBoundingBox();

    const positions = geometry.attributes.position;

    const minY = geometry.boundingBox.min.y;
    const maxY = geometry.boundingBox.max.y;
    const bladeHeight = maxY - minY || 1;

    // --------------------------------
    // 7. Thermal color mapping
    // --------------------------------

    const colorStops = [
      {
        t: 0,
        color: new THREE.Color("#164bff")
      },
      {
        t: 0.25,
        color: new THREE.Color("#00cfff")
      },
      {
        t: 0.5,
        color: new THREE.Color("#00e5a0")
      },
      {
        t: 0.75,
        color: new THREE.Color("#ffe600")
      },
      {
        t: 1,
        color: new THREE.Color("#ff1717")
      }
    ];

    function getTemperatureColor(value) {
      const normalized = THREE.MathUtils.clamp(
        value,
        0,
        1
      );

      for (let i = 0; i < colorStops.length - 1; i++) {
        const a = colorStops[i];
        const b = colorStops[i + 1];

        if (normalized <= b.t) {
          const factor =
            (normalized - a.t) / (b.t - a.t);

          return a.color.clone().lerp(
            b.color,
            factor
          );
        }
      }

      return colorStops[colorStops.length - 1].color.clone();
    }

    const colors = new Float32Array(positions.count * 3);
    const temperatureValues = new Float32Array(positions.count);

    geometry.setAttribute(
      "color",
      new THREE.BufferAttribute(colors, 3)
    );

    geometry.setAttribute(
      "temperature",
      new THREE.BufferAttribute(temperatureValues, 1)
    );

    // --------------------------------
    // 8. Dynamic heatmap update
    // --------------------------------

    function updateHeatmap(baseTemperature) {
      const colorAttribute = geometry.attributes.color;
      const tempAttribute = geometry.attributes.temperature;

      for (let i = 0; i < positions.count; i++) {
        const y = positions.getY(i);

        const spanPosition = THREE.MathUtils.clamp(
          (y - minY) / bladeHeight,
          0,
          1
        );

        // Synthetic demonstration temperature.
        // Replace with PINN output when backend is connected.
        const currentTemperature =
          baseTemperature + spanPosition * 400;

        const normalizedTemperature =
          0.05 +
          spanPosition * 0.95 +
          (baseTemperature - 520) / 1000;

        const color = getTemperatureColor(
          normalizedTemperature
        );

        colorAttribute.setXYZ(
          i,
          color.r,
          color.g,
          color.b
        );

        tempAttribute.setX(i, currentTemperature);
      }

      colorAttribute.needsUpdate = true;
      tempAttribute.needsUpdate = true;
    }

    updateHeatmapRef.current = updateHeatmap;
    updateHeatmap(temperature);

    // --------------------------------
    // 9. Blade material
    // --------------------------------

    blade.material.dispose();

    blade.material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.28,
      roughness: 0.42,
      side: THREE.DoubleSide
    });

    scene.add(blade);

    // --------------------------------
    // 10. Metallic blade root
    // --------------------------------

    const root = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.25,
        0.31,
        0.35,
        48
      ),
      new THREE.MeshStandardMaterial({
        color: "#8296a9",
        metalness: 0.85,
        roughness: 0.25
      })
    );

    root.position.y = minY - 0.175;
    scene.add(root);

    // --------------------------------
    // 11. Ground grid
    // --------------------------------

    const grid = new THREE.GridHelper(
      12,
      32,
      0x16415c,
      0x10263a
    );

    grid.position.y = minY - 0.36;
    scene.add(grid);

    // --------------------------------
    // 12. Animation
    // --------------------------------

    let animationId;

    function animate() {
      animationId = requestAnimationFrame(animate);

      controls.update();
      renderer.render(scene, camera);
    }

    // --------------------------------
    // 13. Responsive resizing
    // --------------------------------

    function resize() {
      const width = container.clientWidth;
      const height = container.clientHeight;

      if (!width || !height) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
    }

    const resizeObserver = new ResizeObserver(resize);

    resizeObserver.observe(container);
    resize();

    animate();

    // --------------------------------
    // 14. Cleanup
    // --------------------------------

    return () => {
      cancelAnimationFrame(animationId);

      resizeObserver.disconnect();
      controls.dispose();

      updateHeatmapRef.current = null;

      geometry.dispose();
      blade.material.dispose();

      root.geometry.dispose();
      root.material.dispose();

      grid.geometry.dispose();
      if (Array.isArray(grid.material)) {
        grid.material.forEach((material) => material.dispose());
      } else {
        grid.material.dispose();
      }

      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{
        width: "100%",
        height: "100%"
      }}
    />
  );
}
