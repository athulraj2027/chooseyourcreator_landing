"use client";

import { useEffect, useRef } from "react";
import { useIsDark } from "@/lib/theme";

/** Decorative Three.js background: a rolling dot wave and floating 3D tiles. */
export function HeroScene() {
  const host = useRef<HTMLDivElement>(null);
  const dark = useIsDark();

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cancelled = false;
    let cleanup = () => {};

    // Loaded on demand so the form is usable before the 3D code arrives.
    import("three").then((THREE) => {
      if (cancelled) return;
      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      } catch {
        return; // No WebGL: the CSS dot background remains.
      }
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
      camera.position.z = 14;

      scene.add(new THREE.HemisphereLight(0xffffff, 0xbfbfc4, 2.2));
      const sun = new THREE.DirectionalLight(0xffffff, 1.6);
      sun.position.set(4, 6, 8);
      scene.add(sun);

      // Dot wave
      const cols = 90;
      const rows = 22;
      const positions = new Float32Array(cols * rows * 3);
      for (let i = 0; i < cols * rows; i++) {
        positions[i * 3] = ((i % cols) / (cols - 1) - 0.5) * 34;
        positions[i * 3 + 2] = (Math.floor(i / cols) / (rows - 1) - 0.5) * 12;
      }
      const waveGeometry = new THREE.BufferGeometry();
      waveGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const waveMaterial = new THREE.PointsMaterial({ color: dark ? 0xf3f3f5 : 0x111113, size: 0.05, transparent: true, opacity: 0.28 });
      const wave = new THREE.Points(waveGeometry, waveMaterial);
      wave.position.y = -5;
      wave.rotation.x = 0.18;
      scene.add(wave);

      // Extruded icons for the floating tiles
      const shape = (points: [number, number][]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
      const rounded = new THREE.Shape();
      const s = 0.8;
      const r = 0.34;
      rounded.moveTo(-s + r, -s);
      rounded.lineTo(s - r, -s).quadraticCurveTo(s, -s, s, -s + r);
      rounded.lineTo(s, s - r).quadraticCurveTo(s, s, s - r, s);
      rounded.lineTo(-s + r, s).quadraticCurveTo(-s, s, -s, s - r);
      rounded.lineTo(-s, -s + r).quadraticCurveTo(-s, -s, -s + r, -s);

      const play = shape([[-0.25, 0.4], [-0.25, -0.4], [0.45, 0]]);
      const check = shape([[-0.45, 0.02], [-0.28, 0.19], [-0.1, 0.01], [0.3, 0.41], [0.47, 0.24], [-0.1, -0.33]]);
      const extrude = (target: import("three").Shape, depth: number) =>
        new THREE.ExtrudeGeometry(target, {
          depth,
          bevelEnabled: true,
          bevelSize: 0.06,
          bevelThickness: 0.06,
          bevelSegments: 4,
          curveSegments: 16,
        });
      const tileGeometry = extrude(rounded, 0.28);
      const paint = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.05 });
      const white = paint(0xffffff);
      const black = paint(dark ? 0x34343d : 0x17171a);

      const layout = [
        { icon: play, x: -0.74, y: 0.42, face: black, mark: white },
        { icon: check, x: 0.74, y: -0.36, face: white, mark: black },
      ];
      const iconGeometries = layout.map((item) => extrude(item.icon, 0.12));
      const tiles = layout.map((item, i) => {
        const group = new THREE.Group();
        const icon = new THREE.Mesh(iconGeometries[i], item.mark);
        icon.position.z = 0.36;
        group.add(new THREE.Mesh(tileGeometry, item.face), icon);
        scene.add(group);
        return group;
      });

      let halfW = 0;
      let halfH = 0;
      let scale = 1;
      const resize = () => {
        const { clientWidth: w, clientHeight: h } = el;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
        halfW = halfH * camera.aspect;
        scale = w < 640 ? 0.4 : w < 960 ? 0.6 : 0.9;
      };

      const pointer = { x: 0, y: 0 };
      const onMove = (event: PointerEvent) => {
        pointer.x = event.clientX / window.innerWidth - 0.5;
        pointer.y = event.clientY / window.innerHeight - 0.5;
      };

      const draw = (ms: number) => {
        const t = ms / 1000;
        for (let i = 0; i < cols * rows; i++) {
          const x = positions[i * 3];
          const z = positions[i * 3 + 2];
          positions[i * 3 + 1] = Math.sin(x * 0.45 + t * 0.9) * 0.45 + Math.cos(z * 0.7 + t * 0.7) * 0.4;
        }
        waveGeometry.attributes.position.needsUpdate = true;
        const narrow = el.clientWidth < 640;
        tiles.forEach((tile, i) => {
          const { x, y } = layout[i];
          // Elastic pop-in, staggered per tile.
          const p = still ? 1 : Math.min(Math.max((t - born - 0.4 - i * 0.15) / 1.1, 0), 1);
          const pop = p === 0 ? 0 : p === 1 ? 1 : 2 ** (-9 * p) * Math.sin((p * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
          tile.scale.setScalar(scale * pop);
          tile.position.set(x * halfW, (narrow ? Math.sign(y) * 0.72 : y) * halfH + Math.sin(t * 1.1 + i * 1.7) * 0.22, 0);
          tile.rotation.set(Math.sin(t * 0.8 + i) * 0.18 + pointer.y * 0.5, Math.sin(t * 0.6 + i * 2) * 0.45 + pointer.x * 0.8, Math.sin(t * 0.5 + i) * 0.12);
        });
        camera.position.x += (pointer.x * 1.2 - camera.position.x) * 0.04;
        camera.position.y += (-pointer.y * 0.8 - camera.position.y) * 0.04;
        camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
      };

      const born = performance.now() / 1000;
      resize();
      const sizeWatch = new ResizeObserver(() => {
        resize();
        if (still) draw(performance.now());
      });
      sizeWatch.observe(el);
      // Stop rendering while the hero is off screen.
      const viewWatch = new IntersectionObserver(([entry]) => {
        if (!still) renderer.setAnimationLoop(entry.isIntersecting ? draw : null);
      });
      viewWatch.observe(el);
      if (still) draw(performance.now());
      else window.addEventListener("pointermove", onMove, { passive: true });

      cleanup = () => {
        renderer.setAnimationLoop(null);
        sizeWatch.disconnect();
        viewWatch.disconnect();
        window.removeEventListener("pointermove", onMove);
        [waveGeometry, tileGeometry, ...iconGeometries, waveMaterial, white, black].forEach((item) => item.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      };
    });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [dark]);

  return <div ref={host} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" />;
}
