/**
 * The twelve 3D illustrations. Flat colours, thick outlines, GSAP loops.
 * Everything is drawn inside a box about 6 wide and 3.6 tall, centred on the origin.
 */
import gsap from "gsap";
import type * as Three from "three";

export type SceneKind =
  | "discover" | "apply" | "choose" | "agree" | "deliver" | "review"
  | "campaigns" | "agreement" | "deliverables" | "chat" | "reviews" | "discovery";

const INK = "#111113", WHITE = "#ffffff", GREY = "#e6e6ea", POP = "#5b47f5", SOFT = "#e4dfff", RED = "#d81a22";

type Builder = (kit: ReturnType<typeof makeKit>, root: Three.Group, tl: gsap.core.Timeline) => void;

const TINY = { x: 0.001, y: 0.001, z: 0.001 };

function makeKit(T: typeof Three, onDark: boolean) {
  const outline = onDark ? "#f4f4f6" : INK;
  // For shapes standing directly on the card, where near-black would vanish on a dark one.
  const solo = onDark ? "#6b6b78" : INK;
  const flat = (color: string) => new T.MeshBasicMaterial({ color });

  const roundedRect = (w: number, h: number, r: number) => {
    const s = new T.Shape();
    const x = -w / 2, y = -h / 2;
    r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x + w, y + h - r);
    s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
    s.lineTo(x + r, y + h);
    s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(x, y + r);
    s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  };

  const polygon = (points: number[][]) => {
    const s = new T.Shape();
    points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    return s;
  };

  const starShape = (radius: number) =>
    polygon(
      Array.from({ length: 10 }, (_, i) => {
        const a = Math.PI / 2 + (i * Math.PI) / 5;
        const d = i % 2 ? radius * 0.48 : radius;
        return [Math.cos(a) * d, Math.sin(a) * d];
      }),
    );

  const extrude = (shape: Three.Shape, depth: number) => new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 });

  /** A sticker: coloured face, darker sides and a thick border made from a larger copy behind it. */
  const sticker = (face: Three.Shape, border: Three.Shape | null, color: string, depth: number) => {
    const group = new T.Group();
    const front = flat(color);
    const side = flat(color);
    side.color.multiplyScalar(0.72);
    group.add(new T.Mesh(extrude(face, depth), [front, side]));
    if (border) {
      const back = new T.Mesh(extrude(border, depth * 0.9), flat(outline));
      back.position.z = -0.015;
      group.add(back);
    }
    group.userData.face = front;
    return group;
  };

  const place = <O extends Three.Object3D>(object: O, x = 0, y = 0, z = 0) => {
    object.position.set(x, y, z);
    return object;
  };

  const slab = (w: number, h: number, color = WHITE, r = 0.18, depth = 0.14, line = 0.03) =>
    sticker(roundedRect(w, h, r), line ? roundedRect(w + line * 2, h + line * 2, r + line) : null, color, depth);
  const disc = (radius: number, color: string, depth = 0.14, line = 0.03) => slab(radius * 2, radius * 2, color, radius, depth, line);
  const bar = (w: number, h: number, color: string) => slab(w, h, color, h / 2, 0.04, 0);
  const star = (radius: number, color: string) => sticker(starShape(radius), starShape(radius + 0.05), color, 0.14);
  const solid = (points: number[][], color: string, depth: number) => new T.Mesh(extrude(polygon(points), depth), flat(color));

  const ball = (radius: number, color: string) => {
    const group = new T.Group();
    const hull = new T.Mesh(new T.SphereGeometry(radius + 0.03, 32, 24), new T.MeshBasicMaterial({ color: outline, side: T.BackSide }));
    group.add(new T.Mesh(new T.SphereGeometry(radius, 32, 24), flat(color)), hull);
    return group;
  };

  const ring = (radius: number, thickness: number, color: string, arc = Math.PI * 2) =>
    new T.Mesh(new T.TorusGeometry(radius, thickness, 10, 64, arc), new T.MeshBasicMaterial({ color, transparent: true }));

  const tube = (points: number[][], radius: number, color: string) =>
    new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x, y, z = 0]) => new T.Vector3(x, y, z))), 80, radius, 8), flat(color));

  /** A head and shoulders on a disc. */
  const person = (radius: number, color: string) => {
    const group = disc(radius, color);
    group.add(place(disc(radius * 0.3, WHITE, 0.05, 0.03), 0, radius * 0.22, 0.15));
    group.add(place(slab(radius * 1.1, radius * 0.55, WHITE, radius * 0.27, 0.05, 0.03), 0, -radius * 0.42, 0.15));
    return group;
  };

  const tick = (radius: number, color = POP) => {
    const group = disc(radius, color);
    const points = [[-0.45, 0], [-0.12, -0.32], [0.45, 0.32]].map(([x, y]) => [x * radius, y * radius, 0.18]);
    group.add(tube(points, radius * 0.09, WHITE));
    return group;
  };

  return { T, solo, place, slab, disc, bar, star, solid, ball, ring, tube, person, tick };
}

/** Tween arguments that change a sticker's face colour. */
const paint = (T: typeof Three, object: Three.Object3D, color: string) => {
  const to = new T.Color(color);
  return [object.userData.face.color, { r: to.r, g: to.g, b: to.b, duration: 0.3 }] as const;
};

const BUILDERS: Record<SceneKind, Builder> = {
  // A wall of campaign briefs with a magnifier picking them out.
  discover({ T, place, slab, disc, bar, ring }, root, tl) {
    const cards = [-2, 0, 2].flatMap((x) => [0.75, -0.75].map((y) => [x, y])).map(([x, y]) => {
      const card = place(slab(1.7, 1.25), x, y);
      card.add(place(disc(0.17, SOFT, 0.04, 0.03), -0.5, 0.28, 0.15));
      card.add(place(bar(0.65, 0.12, INK), 0.18, 0.3, 0.16), place(bar(1.25, 0.1, GREY), 0, -0.1, 0.16), place(bar(0.8, 0.1, GREY), -0.22, -0.34, 0.16));
      root.add(card);
      return card;
    });
    const lens = new T.Group();
    const handle = place(slab(0.18, 0.6, POP, 0.09), 0.48, -0.55);
    handle.rotation.z = 0.7;
    lens.add(ring(0.46, 0.08, INK), handle);
    root.add(place(lens, -2, 0.75, 1.1));

    [0, 3, 4, 1].forEach((i) => {
      const card = cards[i];
      const { x, y } = card.position;
      tl.to(lens.position, { x: x + 0.45, y: y - 0.1, duration: 0.7, ease: "power2.inOut" })
        .to(card.position, { z: 0.7, duration: 0.35, ease: "back.out(2)" })
        .to(card.scale, { x: 1.14, y: 1.14, duration: 0.35 }, "<")
        .to(...paint(T, card, SOFT), "<")
        .to(card.position, { z: 0, duration: 0.3 }, "+=0.6")
        .to(card.scale, { x: 1, y: 1, duration: 0.3 }, "<")
        .to(...paint(T, card, WHITE), "<");
    });
  },

  // A pitch flies one way, an invite comes back.
  apply({ T, solo, place, slab, disc, person, ring, tube, solid }, root, tl) {
    const creator = place(person(0.72, POP), -2.35, 0);
    const brand = place(person(0.72, solo), 2.35, 0);
    root.add(creator, brand);
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      const rise = Math.sin(t * Math.PI) * 1.15;
      root.add(place(disc(0.045, GREY, 0.03, 0), -1.5 + t * 3, rise), place(disc(0.045, GREY, 0.03, 0), -1.5 + t * 3, -rise));
    }
    const plane = new T.Group();
    plane.add(solid([[0.55, 0], [-0.4, 0.38], [-0.18, 0], [-0.4, -0.38]], RED, 0.12), tube([[-0.18, 0, 0.14], [0.55, 0, 0.14]], 0.02, INK));
    const letter = slab(0.95, 0.65, WHITE, 0.1);
    letter.add(tube([[-0.42, 0.27, 0.17], [0, -0.04, 0.17], [0.42, 0.27, 0.17]], 0.025, INK), place(disc(0.11, RED, 0.04, 0.02), 0, -0.02, 0.18));
    root.add(plane, letter);

    const flight = (object: Three.Object3D, from: number, lift: number, target: Three.Object3D) => {
      const state = { t: 0 };
      const ping = ring(0.8, 0.035, RED);
      ping.material.opacity = 0;
      root.add(place(ping, target.position.x, 0, 0.1));
      const move = () => {
        const { t } = state;
        object.position.set(from * (1 - 2 * t), Math.sin(t * Math.PI) * lift, 0.6);
        object.scale.setScalar(Math.max(0.001, Math.min(1, Math.sin(t * Math.PI) * 3)));
        object.rotation.z = from < 0 ? Math.cos(t * Math.PI) * 0.6 : 0;
      };
      move();
      tl.fromTo(state, { t: 0 }, { t: 1, duration: 1.5, ease: "power1.inOut", onUpdate: move })
        .to(target.scale, { x: 1.18, y: 1.18, duration: 0.18, yoyo: true, repeat: 1 }, "-=0.2")
        .fromTo(ping.scale, { x: 0.8, y: 0.8 }, { x: 1.6, y: 1.6, duration: 0.7, immediateRender: false }, "<")
        .fromTo(ping.material, { opacity: 0.9 }, { opacity: 0, duration: 0.7, immediateRender: false }, "<");
    };
    flight(plane, -1.55, 1.15, brand);
    flight(letter, 1.55, -1.15, creator);
  },

  // Three applicants; one at a time steps up.
  choose({ T, place, slab, star, person }, root, tl) {
    const colours = [INK, POP, RED];
    const people = [-2, 0, 2].map((x, i) => {
      const card = new T.Group();
      const panel = slab(1.6, 2.2, WHITE, 0.3);
      panel.add(place(person(0.45, colours[i]), 0, 0.42, 0.16));
      panel.add(place(slab(1.05, 0.14, INK, 0.07, 0.04, 0), 0, -0.3, 0.16), place(slab(0.75, 0.12, GREY, 0.06, 0.04, 0), 0, -0.6, 0.16));
      const badge = place(star(0.36, RED), 0.62, 1.05, 0.4);
      badge.scale.setScalar(0.001);
      card.add(panel, badge);
      root.add(place(card, x, -0.1));
      return { card, panel, badge };
    });
    [1, 0, 2].forEach((i) => {
      const { card, panel, badge } = people[i];
      tl.to(card.position, { y: 0.15, z: 0.6, duration: 0.5, ease: "back.out(2)" })
        .to(card.scale, { x: 1.12, y: 1.12, duration: 0.5 }, "<")
        .to(...paint(T, panel, SOFT), "<")
        .to(badge.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: "back.out(3)" }, "-=0.2")
        .fromTo(badge.rotation, { z: -2.5 }, { z: 0, duration: 0.45, immediateRender: false }, "<")
        .to(card.position, { y: -0.1, z: 0, duration: 0.4 }, "+=0.9")
        .to(card.scale, { x: 1, y: 1, duration: 0.4 }, "<")
        .to(badge.scale, { ...TINY, duration: 0.3 }, "<")
        .to(...paint(T, panel, WHITE), "<");
    });
  },

  // Terms write themselves in, both sign, the stamp lands.
  agree({ place, slab, bar, tube, tick }, root, tl) {
    root.add(slab(3, 3.3, WHITE, 0.2));
    const lines = [1.3, 2.3, 2, 2.3].map((width, i) => {
      const line = place(bar(width, i ? 0.13 : 0.2, i ? GREY : INK), -1.15 + width / 2, 1.2 - i * 0.4, 0.16);
      root.add(line);
      return line;
    });
    const signatures = [[-1.15, POP], [0.15, INK]].map(([x, color]) => {
      const mark = tube([[0, 0], [0.18, 0.28], [0.3, -0.12], [0.5, 0.18], [0.66, -0.02], [1, 0.1]], 0.035, color as string);
      root.add(place(mark, x as number, -0.8, 0.19), place(bar(1.1, 0.04, INK), (x as number) + 0.5, -1.08, 0.17));
      return mark;
    });
    const seal = place(tick(0.55, RED), 1.45, 1.35, 0.5);
    root.add(seal);

    lines.forEach((line) => tl.from(line.scale, { x: 0.001, duration: 0.25 }));
    signatures.forEach((mark) => {
      // Reveal the tube ring by ring, so it looks hand-drawn.
      const total = mark.geometry.index!.count;
      const pen = { n: 0 };
      const ink = () => mark.geometry.setDrawRange(0, Math.floor(pen.n / 48) * 48);
      ink();
      tl.fromTo(pen, { n: 0 }, { n: total, duration: 0.8, ease: "none", onUpdate: ink });
    });
    tl.from(seal.scale, { ...TINY, duration: 0.45, ease: "back.out(2.5)" })
      .from(seal.position, { z: 3, duration: 0.45, ease: "power3.in" }, "<")
      .to({}, { duration: 1.4 });
  },

  // A reel leaves the phone, gets revised, then approved.
  deliver({ place, slab, bar, tick, solid }, root, tl) {
    const phone = place(slab(1.75, 3.2, INK, 0.34, 0.2), -1.7, 0);
    const button = place(solid([[-0.22, 0.34], [0.36, 0], [-0.22, -0.34]], WHITE, 0.08), 0, 0, 0.3);
    phone.add(place(slab(1.55, 2.95, POP, 0.26, 0.04, 0), 0, 0, 0.22), button);
    root.add(phone);

    const drafts = [0, 1, 2].map((i) => {
      const last = i === 2;
      const draft = slab(2.2, 0.72, last ? SOFT : WHITE, 0.2);
      draft.add(place(bar(0.45, 0.45, last ? POP : GREY), -0.72, 0, 0.16));
      draft.add(place(bar(1, 0.12, INK), 0.2, 0.1, 0.16), place(bar(0.7, 0.1, GREY), 0.05, -0.14, 0.16));
      root.add(place(draft, 1.35, 1.05 - i * 0.95));
      return draft;
    });
    const done = place(tick(0.38), 2.55, -0.55, 0.45);
    root.add(done);

    tl.to(button.scale, { x: 1.35, y: 1.35, duration: 0.25, yoyo: true, repeat: 1 });
    drafts.forEach((draft, i) => {
      tl.fromTo(draft.position, { x: -1.7, y: 0, z: 0.8 }, { x: 1.35, y: 1.05 - i * 0.95, z: 0, duration: 0.7, ease: "back.out(1.4)" }, "+=0.15")
        .fromTo(draft.scale, { x: 0.001, y: 0.001 }, { x: 1, y: 1, duration: 0.5 }, "<");
    });
    tl.from(done.scale, { ...TINY, duration: 0.45, ease: "back.out(3)" }).to({}, { duration: 1.3 });
  },

  // Both sides rate: five stars arrive over the meeting.
  review({ T, solo, place, person, star, ring }, root, tl) {
    const left = place(person(0.62, POP), -1.5, -0.8);
    const right = place(person(0.62, solo), 1.5, -0.8);
    const spark = ring(0.3, 0.05, RED);
    spark.material.opacity = 0;
    root.add(left, right, place(spark, 0, -0.8, 0.2));
    const stars = [-2.3, -1.15, 0, 1.15, 2.3].map((x) => {
      const item = place(star(0.5, GREY), x, 1.25 - x * x * 0.11);
      root.add(item);
      return item;
    });
    tl.to(left.position, { x: -0.66, duration: 0.6, ease: "power3.in" })
      .to(right.position, { x: 0.66, duration: 0.6, ease: "power3.in" }, "<")
      .fromTo(spark.scale, { x: 0.001, y: 0.001 }, { x: 3, y: 3, duration: 0.6, immediateRender: false })
      .fromTo(spark.material, { opacity: 1 }, { opacity: 0, duration: 0.6, immediateRender: false }, "<");
    stars.forEach((item, i) => {
      tl.to(item.scale, { x: 1.4, y: 1.4, duration: 0.16 }, 0.6 + i * 0.22)
        .to(...paint(T, item, i < 4 ? POP : RED), "<")
        .to(item.scale, { x: 1, y: 1, duration: 0.3, ease: "back.out(3)" }, ">-0.1");
    });
    tl.to({}, { duration: 1.2 })
      .to(left.position, { x: -1.5, duration: 0.5 })
      .to(right.position, { x: 1.5, duration: 0.5 }, "<");
    stars.forEach((item) => tl.to(...paint(T, item, GREY), "<"));
  },

  // A megaphone calling across the three platforms.
  campaigns({ T, place, slab, disc, ring, solid }, root, tl) {
    const horn = new T.Group();
    const cone = new T.Mesh(new T.CylinderGeometry(1, 0.34, 1.7, 32, 1, true), new T.MeshBasicMaterial({ color: POP, side: T.DoubleSide }));
    cone.rotation.z = -Math.PI / 2;
    const mouth = ring(1, 0.07, WHITE);
    mouth.rotation.y = Math.PI / 2;
    horn.add(cone, place(mouth, 0.85, 0), place(slab(0.6, 0.72, WHITE, 0.2), -1.05, 0), place(slab(0.3, 0.8, RED, 0.12), -1.05, -0.65, -0.1));
    horn.rotation.set(0, -0.35, 0.18);
    root.add(place(horn, -1.6, -0.1));

    const waves = [0, 1, 2].map(() => {
      const wave = ring(0.75, 0.05, WHITE, Math.PI * 0.7);
      wave.rotation.z = -Math.PI * 0.35;
      root.add(place(wave, -0.6, 0.2));
      return wave;
    });
    const chips = ([[1.5, 1, RED], [2.4, -0.1, WHITE], [1.35, -1.05, POP]] as const).map(([x, y, color]) => {
      const chip = place(disc(0.48, color), x, y, 0.2);
      root.add(chip);
      return chip;
    });
    chips[0].add(place(solid([[-0.13, 0.2], [0.22, 0], [-0.13, -0.2]], WHITE, 0.05), 0, 0, 0.16));
    chips[1].add(place(ring(0.2, 0.045, INK), 0, 0, 0.18));
    chips[2].add(place(slab(0.36, 0.36, WHITE, 0.08, 0.05, 0), 0, 0, 0.16));

    waves.forEach((wave, i) => {
      tl.fromTo(wave.scale, { x: 0.3, y: 0.3 }, { x: 2.4, y: 2.4, duration: 1.8, ease: "power1.out" }, i * 0.5)
        .fromTo(wave.material, { opacity: 1 }, { opacity: 0, duration: 1.8 }, i * 0.5);
    });
    chips.forEach((chip, i) => tl.to(chip.scale, { x: 1.25, y: 1.25, duration: 0.25, yoyo: true, repeat: 1 }, 0.8 + i * 0.4));
    tl.to(horn.rotation, { z: 0.3, duration: 0.2, yoyo: true, repeat: 3 }, 0);
  },

  // Loose terms fan out, then square up into one signed copy.
  agreement({ T, place, slab, bar, tick }, root, tl) {
    const pages = [SOFT, GREY, WHITE].map((color, i) => {
      const pivot = new T.Group();
      const page = place(slab(1.9, 2.5, color, 0.16, 0.08), 0, 1.25);
      if (i === 2) {
        [0.75, 0.4, 0.05, -0.3].forEach((y, row) => page.add(place(bar(row ? 1.35 : 0.8, 0.12, row ? GREY : INK), row ? 0 : -0.27, y, 0.1)));
      }
      pivot.add(page);
      root.add(place(pivot, 0, -1.4, i * 0.14));
      return pivot;
    });
    const seal = place(tick(0.45, RED), 0.7, -0.7, 0.7);
    seal.scale.setScalar(0.001);
    root.add(seal);
    tl.to(pages[0].rotation, { z: 0.55, duration: 0.8, ease: "back.out(1.6)" }, 0.2)
      .to(pages[2].rotation, { z: -0.55, duration: 0.8, ease: "back.out(1.6)" }, "<")
      .to([pages[0].rotation, pages[2].rotation], { z: 0, duration: 0.7, ease: "power3.inOut" }, "+=0.7")
      .to(seal.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: "back.out(3)" })
      .to(seal.scale, { ...TINY, duration: 0.3 }, "+=1.2");
  },

  // Draft layers lift apart and come back approved.
  deliverables({ T, solo, place, slab, bar, tick }, root, tl) {
    const stack = new T.Group();
    stack.rotation.set(-1.05, 0, 0.62);
    const layers = [GREY, SOFT, POP].map((color, i) => {
      const layer = place(slab(2.3, 2.3, color, 0.34, 0.16), 0, 0, i * 0.3);
      stack.add(layer);
      return layer;
    });
    layers[2].add(place(bar(1.3, 0.16, WHITE), 0, 0.25, 0.18), place(bar(0.9, 0.16, WHITE), -0.2, -0.15, 0.18));
    root.add(place(stack, -0.2, -0.35));
    const done = place(tick(0.45, solo), 1.6, 1.05, 0.8);
    done.scale.setScalar(0.001);
    root.add(done);
    tl.to(layers[1].position, { z: 0.95, duration: 0.7, ease: "back.out(1.8)" })
      .to(layers[2].position, { z: 1.6, duration: 0.7, ease: "back.out(1.8)" }, "<0.1")
      .to(stack.rotation, { z: 0.62 + Math.PI / 2, duration: 1.4, ease: "power2.inOut" })
      .to(layers[1].position, { z: 0.3, duration: 0.5 })
      .to(layers[2].position, { z: 0.6, duration: 0.5 }, "<")
      .to(done.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: "back.out(3)" })
      .to(done.scale, { ...TINY, duration: 0.3 }, "+=1")
      .to(stack.rotation, { z: 0.62, duration: 0.8 }, "<");
  },

  // A short conversation popping up inside one deal.
  chat({ T, place, slab, disc, bar }, root, tl) {
    const bubble = (w: number, color: string, mine: boolean, y: number) => {
      const group = new T.Group();
      const body = slab(w, 0.82, color, 0.4);
      group.add(body, place(disc(0.13, color, 0.1), mine ? w / 2 - 0.1 : -w / 2 + 0.1, -0.45));
      root.add(place(group, mine ? 2.6 - w / 2 : -2.6 + w / 2, y));
      return { group, body };
    };
    const first = bubble(3, WHITE, false, 1.15);
    first.body.add(place(bar(2, 0.14, INK), -0.1, 0.08, 0.16), place(bar(1.3, 0.12, GREY), -0.45, -0.18, 0.16));
    const second = bubble(2.8, POP, true, 0);
    second.body.add(place(bar(1.9, 0.14, WHITE), 0, 0.08, 0.16), place(bar(1.2, 0.12, SOFT), 0.35, -0.18, 0.16));
    const typing = bubble(1.6, WHITE, false, -1.15);
    const dots = [-0.38, 0, 0.38].map((x) => {
      const dot = place(disc(0.12, INK, 0.05, 0), x, 0, 0.17);
      typing.body.add(dot);
      return dot;
    });
    [first, second, typing].forEach(({ group }, i) => {
      tl.fromTo(group.scale, { x: 0.001, y: 0.001 }, { x: 1, y: 1, duration: 0.45, ease: "back.out(2)" }, i * 0.7);
    });
    tl.to(dots.map((dot) => dot.position), { y: 0.18, duration: 0.25, stagger: { each: 0.12, repeat: 3, yoyo: true } })
      .to({}, { duration: 0.6 })
      .to([first, second, typing].map(({ group }) => group.scale), { x: 0.001, y: 0.001, duration: 0.3, stagger: 0.08 });
  },

  // Two hidden reviews that flip over at the same moment.
  reviews({ T, place, slab, disc, star, bar, ring }, root, tl) {
    const cards = [-1.45, 1.45].map((x, i) => {
      const card = new T.Group();
      // Front: a padlock. Back: the review itself.
      const hidden = slab(2.3, 2.6, INK, 0.3, 0.06);
      hidden.add(place(disc(0.42, WHITE, 0.04), 0, 0.15, 0.08), place(slab(0.34, 0.3, INK, 0.07, 0.03, 0), 0, 0.06, 0.13));
      hidden.add(place(ring(0.13, 0.04, INK, Math.PI), 0, 0.2, 0.15), place(bar(1.1, 0.14, GREY), 0, -0.65, 0.08));
      const shown = slab(2.3, 2.6, i ? SOFT : WHITE, 0.3, 0.06);
      shown.add(place(star(0.6, i ? RED : POP), 0, 0.4, 0.1), place(bar(1.5, 0.14, INK), 0, -0.55, 0.08), place(bar(1, 0.12, GREY), 0, -0.85, 0.08));
      shown.rotation.y = Math.PI;
      shown.position.z = -0.1;
      card.add(hidden, shown);
      root.add(place(card, x, 0));
      return card;
    });
    tl.to(cards.map((card) => card.scale), { x: 1.06, y: 1.06, duration: 0.3, yoyo: true, repeat: 1, stagger: 0.5 }, 0.4)
      .to(cards.map((card) => card.rotation), { y: Math.PI, duration: 0.9, ease: "back.inOut(1.4)" }, "+=0.4")
      .to(cards.map((card) => card.rotation), { y: Math.PI * 2, duration: 0.9, ease: "power2.inOut" }, "+=1.8");
  },

  // A globe of creators with a few picked out.
  discovery({ T, solo, place, disc, ball, ring }, root, tl) {
    const globe = new T.Group();
    const points: number[] = [];
    for (let i = 0; i < 420; i++) {
      const y = 1 - (2 * i) / 419;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      points.push(Math.cos(a) * r * 1.5, y * 1.5, Math.sin(a) * r * 1.5);
    }
    const geometry = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(points, 3));
    globe.add(new T.Points(geometry, new T.PointsMaterial({ color: solo, size: 0.075 })));
    const pins = [[1.2, 0.7, 0.6], [-0.9, -0.2, 1.2], [0.4, -1.1, 0.95], [-1.1, 0.95, -0.35], [0.9, 0.1, -1.2]].map(([x, y, z], i) => {
      const pin = place(ball(0.17, i % 2 ? RED : POP), x, y, z);
      globe.add(pin);
      return pin;
    });
    const orbit = ring(2.05, 0.03, solo);
    orbit.rotation.x = 1.25;
    const runner = new T.Group();
    runner.add(place(disc(0.24, POP), 2.05, 0));
    orbit.add(runner);
    root.add(globe, orbit);
    tl.to(globe.rotation, { y: Math.PI * 2, duration: 9, ease: "none" }, 0)
      .to(runner.rotation, { z: Math.PI * 4, duration: 9, ease: "none" }, 0);
    pins.forEach((pin, i) => tl.to(pin.scale, { x: 1.7, y: 1.7, z: 1.7, duration: 0.3, yoyo: true, repeat: 1 }, 0.8 + i * 1.5));
  },
};

/** Build one illustration and its (paused) loop. `onDark` flips the outline colours. */
export function buildScene(T: typeof Three, kind: SceneKind, onDark: boolean) {
  const root = new T.Group();
  const timeline = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.3, defaults: { ease: "power2.out" } });
  BUILDERS[kind](makeKit(T, onDark), root, timeline);
  return { root, timeline };
}
