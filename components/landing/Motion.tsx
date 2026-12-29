"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const BUTTON = ".btn-primary, .btn-ghost, [data-press]";
const CLEAR = "transform,translate,rotate,scale,opacity,visibility";

/** Page-wide GSAP animations, driven by data attributes so page.tsx stays a server component. */
export function Motion() {
  useGSAP(() => {
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      // Hero entrance
      gsap.fromTo(
        "[data-hero]",
        { autoAlpha: 0, y: 34, rotateX: -40, transformPerspective: 700 },
        { autoAlpha: 1, y: 0, rotateX: 0, duration: 0.9, ease: "back.out(1.6)", stagger: 0.09 },
      );

      // Headings and blocks rise in as they are reached
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          autoAlpha: 0,
          y: 48,
          duration: 0.9,
          ease: "power3.out",
          clearProps: CLEAR,
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });

      // Grids flip in one cell after another
      gsap.utils.toArray<HTMLElement>("[data-stagger]").forEach((grid) => {
        gsap.from(grid.children, {
          autoAlpha: 0,
          y: 56,
          rotateX: -28,
          transformPerspective: 900,
          transformOrigin: "50% 0%",
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.1,
          clearProps: `${CLEAR},transformOrigin`,
          scrollTrigger: { trigger: grid, start: "top 85%", once: true },
        });
      });

      gsap.fromTo("[data-progress]", { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

      // Buttons: magnetic hover, press, and ripple. Delegated so later-rendered buttons work too.
      const find = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>(BUTTON) : null);
      const to = (el: HTMLElement, vars: gsap.TweenVars) => gsap.to(el, { duration: 0.35, ease: "power3.out", overwrite: "auto", ...vars });
      const rest = { x: 0, y: 0, scale: 1 };

      const move = (event: PointerEvent) => {
        const el = find(event.target);
        if (!el || event.pointerType !== "mouse" || event.buttons) return;
        const box = el.getBoundingClientRect();
        to(el, {
          x: (event.clientX - box.left - box.width / 2) * 0.12,
          y: (event.clientY - box.top - box.height / 2) * 0.25 - 2,
          scale: 1.04,
        });
      };
      const out = (event: PointerEvent) => {
        const el = find(event.target);
        if (el && !el.contains(event.relatedTarget as Node | null)) to(el, { ...rest, duration: 0.6, ease: "elastic.out(1, 0.45)" });
      };
      const down = (event: PointerEvent) => {
        const el = find(event.target);
        if (!el) return;
        to(el, { scale: 0.94, duration: 0.12 });
        const box = el.getBoundingClientRect();
        const ripple = document.createElement("span");
        ripple.className = "ripple";
        ripple.style.left = `${event.clientX - box.left}px`;
        ripple.style.top = `${event.clientY - box.top}px`;
        el.appendChild(ripple);
        gsap.fromTo(
          ripple,
          { scale: 0, opacity: 0.35 },
          { scale: Math.max(box.width, 60) / 8, opacity: 0, duration: 0.65, ease: "power2.out", onComplete: () => ripple.remove() },
        );
      };
      const up = (event: PointerEvent) => {
        const el = find(event.target);
        if (el) to(el, { ...rest, duration: 0.6, ease: "elastic.out(1, 0.4)" });
      };

      // Feature cards follow the cursor.
      const spot = (event: PointerEvent) => {
        const card = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-spot]") : null;
        if (!card || event.pointerType !== "mouse") return;
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        card.style.setProperty("--mx", `${x * 100}%`);
        card.style.setProperty("--my", `${y * 100}%`);
        card.style.setProperty("--rx", `${(0.5 - y) * 6}deg`);
        card.style.setProperty("--ry", `${(x - 0.5) * 6}deg`);
      };
      const unspot = (event: PointerEvent) => {
        const card = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-spot]") : null;
        if (!card || card.contains(event.relatedTarget as Node | null)) return;
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      };
      document.addEventListener("pointermove", spot);
      document.addEventListener("pointerout", unspot);

      const listeners = { pointermove: move, pointerout: out, pointerdown: down, pointerup: up, pointercancel: up };
      Object.entries(listeners).forEach(([type, fn]) => document.addEventListener(type, fn as EventListener));
      return () => {
        document.removeEventListener("pointermove", spot);
        document.removeEventListener("pointerout", unspot);
        Object.entries(listeners).forEach(([type, fn]) => document.removeEventListener(type, fn as EventListener));
      };
    });
  });

  return <div data-progress aria-hidden="true" className="fixed inset-x-0 top-0 z-30 h-[3px] origin-left scale-x-0 bg-brand" />;
}
