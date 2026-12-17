"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Entrance and scroll transitions for a public page. Wrap the page in it and mark elements with data attributes:
 *   data-hero      enters on load, one after another          data-word     a word of a headline (see `Words`)
 *   data-count="n" counts up to n
 *   data-reveal    fades up when scrolled into view            data-stagger  its children fade up one by one
 * Only transform and opacity move. Without JavaScript, or with reduced motion, everything just shows.
 */
export function Motion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();

      mm.add({ motion: "(prefers-reduced-motion: no-preference)" }, (context) => {
        const { motion } = context.conditions as { motion: boolean };
        if (!motion) {
          el.classList.remove("motion-pending");
          return;
        }
        const all = <T extends Element = HTMLElement>(selector: string) => gsap.utils.toArray<T>(selector, el);

        // Opening sequence. The CSS class hides these until here, so nothing flashes before it plays.
        const words = all("[data-word]");
        const hero = all("[data-hero]");
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(words, { yPercent: 115 }, { yPercent: 0, duration: 0.9, stagger: 0.07 }, 0.05)
          .fromTo(hero, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.12 }, 0.35);
        el.classList.remove("motion-pending");

        // Blocks fade up the first time they come into view.
        const reveals = all("[data-reveal]");
        gsap.set(reveals, { autoAlpha: 0, y: 36 });
        ScrollTrigger.batch(reveals, {
          start: "top 90%",
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.85, ease: "power3.out", stagger: 0.1, overwrite: true }),
        });

        // Children of a group arrive one after another.
        all("[data-stagger]").forEach((group) => {
          gsap.from(Array.from(group.children), {
            autoAlpha: 0,
            y: 40,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.12,
            scrollTrigger: { trigger: group, start: "top 88%", once: true },
          });
        });

        // Dark and coloured bands open up from a rounded card as they scroll in.
        all("[data-open]").forEach((band) => {
          gsap.fromTo(
            band,
            { clipPath: "inset(0% 5% round 2.5rem)" },
            { clipPath: "inset(0% 0% round 0rem)", ease: "none", scrollTrigger: { trigger: band, start: "top bottom", end: "top 35%", scrub: true } },
          );
        });

        // Numbers count up when they come into view.
        const counters = all("[data-count]");
        counters.forEach((node) => {
          const state = { value: 0 };
          node.textContent = "0";
          gsap.to(state, {
            value: Number(node.dataset.count),
            duration: 1.8,
            ease: "power2.out",
            onUpdate: () => { node.textContent = Math.round(state.value).toLocaleString("en-IN"); },
            scrollTrigger: { trigger: node, start: "top 90%", once: true },
          });
        });

        // Fonts and images change heights, so measure again once they are in.
        const measure = () => ScrollTrigger.refresh();
        document.fonts?.ready.then(measure);
        window.addEventListener("load", measure, { once: true });

        return () => {
          window.removeEventListener("load", measure);
          counters.forEach((node) => { node.textContent = Number(node.dataset.count).toLocaleString("en-IN"); });
        };
      }, el);

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="motion-pending">
      {children}
    </div>
  );
}
