"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import type * as Three from "three";
import type { SceneKind } from "@/lib/scene-art";
import { useIsDark } from "@/lib/theme";

/**
 * Browsers allow only a handful of WebGL contexts, so one hidden renderer draws
 * every illustration and each card copies its own frame onto a 2D canvas.
 */
interface Item {
  canvas: HTMLCanvasElement;
  scene: Three.Scene;
  camera: Three.PerspectiveCamera;
  root: Three.Group;
  visible: boolean;
  still: boolean;
  drawn: string;
  pointer: number;
}

const items = new Set<Item>();
let renderer: Three.WebGLRenderer | null = null;

function draw(time: number) {
  if (!renderer) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for (const item of items) {
    if (!item.visible) continue;
    const width = Math.round(item.canvas.clientWidth * dpr);
    const height = Math.round(item.canvas.clientHeight * dpr);
    if (!width || !height) continue;
    const size = `${width}x${height}`;
    // With reduced motion, a picture is painted once per size.
    if (item.still && item.drawn === size) continue;
    item.drawn = size;
    if (item.canvas.width !== width || item.canvas.height !== height) {
      item.canvas.width = width;
      item.canvas.height = height;
    }
    const buffer = renderer.domElement;
    if (buffer.width < width || buffer.height < height) {
      renderer.setSize(Math.max(buffer.width, width), Math.max(buffer.height, height), false);
    }

    // Fit the art with plenty of room around it, whatever shape the card is.
    const aspect = width / height;
    const half = Math.tan((item.camera.fov * Math.PI) / 360);
    item.camera.aspect = aspect;
    item.camera.position.z = Math.max(2.5 / half, 3.6 / (half * aspect));
    item.camera.updateProjectionMatrix();
    if (!item.still) {
      item.root.rotation.y = Math.sin(time * 0.6) * 0.16 + item.pointer * 0.35;
      item.root.rotation.x = -0.08 + Math.sin(time * 0.45) * 0.05;
    }

    renderer.setViewport(0, 0, width, height);
    renderer.setScissor(0, 0, width, height);
    renderer.render(item.scene, item.camera);
    const context = item.canvas.getContext("2d")!;
    context.clearRect(0, 0, width, height);
    context.drawImage(renderer.domElement, 0, renderer.domElement.height - height, width, height, 0, 0, width, height);
  }
}

export function Scene3D({ kind, dark = false }: { kind: SceneKind; dark?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // Dark cards are dark in both themes; everything is in dark mode.
  const onDark = useIsDark() || dark;

  useEffect(() => {
    const canvas = ref.current!;
    let cancelled = false;
    let cleanup = () => {};

    // Load Three.js and build only when the card is about to be seen.
    const loader = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        loader.disconnect();
        const [T, { buildScene }] = await Promise.all([import("three"), import("@/lib/scene-art")]);
        if (cancelled) return;

        try {
          if (!renderer) {
            renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
            renderer.setPixelRatio(1);
            renderer.setScissorTest(true);
            gsap.ticker.add(draw);
          }
        } catch {
          return; // No WebGL: the card simply has no picture.
        }

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const { root, timeline } = buildScene(T, kind, onDark);
        const scene = new T.Scene();
        scene.add(root);
        const item: Item = { canvas, scene, camera: new T.PerspectiveCamera(30), root, visible: false, still, drawn: "", pointer: 0 };
        if (still) timeline.progress(0.7);
        items.add(item);

        const watcher = new IntersectionObserver(([seen]) => {
          item.visible = seen.isIntersecting;
          if (!still) timeline.paused(!seen.isIntersecting);
        });
        watcher.observe(canvas);

        const move = (event: PointerEvent) => {
          const box = canvas.getBoundingClientRect();
          item.pointer = (event.clientX - box.left) / box.width - 0.5;
        };
        const leave = () => (item.pointer = 0);
        canvas.addEventListener("pointermove", move);
        canvas.addEventListener("pointerleave", leave);

        cleanup = () => {
          watcher.disconnect();
          canvas.removeEventListener("pointermove", move);
          canvas.removeEventListener("pointerleave", leave);
          timeline.kill();
          items.delete(item);
          scene.traverse((object) => {
            const mesh = object as Three.Mesh;
            mesh.geometry?.dispose();
            [mesh.material].flat().forEach((material) => material?.dispose());
          });
        };
      },
      { rootMargin: "300px" },
    );
    loader.observe(canvas);

    return () => {
      cancelled = true;
      loader.disconnect();
      cleanup();
    };
  }, [kind, onDark]);

  return <canvas ref={ref} aria-hidden="true" className="block h-full w-full" />;
}
