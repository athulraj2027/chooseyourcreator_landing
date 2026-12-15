"use client";

import { useEffect, useRef } from "react";
import { useIsDark } from "@/lib/theme";

/** Decorative Three.js background: a rolling dot wave. */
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

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = el;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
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
        camera.position.x += (pointer.x * 1.2 - camera.position.x) * 0.04;
        camera.position.y += (-pointer.y * 0.8 - camera.position.y) * 0.04;
        camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
      };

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
        [waveGeometry, waveMaterial].forEach((item) => item.dispose());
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
