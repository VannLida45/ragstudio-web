"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

// TRIAL: GSAP animations for the landing page. To remove them, delete this
// file, the hook call and the data-anim attributes in src/app/page.tsx,
// then run `npm uninstall gsap @gsap/react`.

/** Finds `[data-anim="name"]` elements. */
const at = (name: string) => `[data-anim="${name}"]`;
const all = (name: string) => gsap.utils.toArray<HTMLElement>(at(name));

const NO_MOTION_PREF = "(prefers-reduced-motion: no-preference)";

/**
 * Plays when the element comes into view (scrolling down or up) and plays
 * backwards when it leaves, so every section animates in both directions.
 */
const BOTH_WAYS = "play reverse play reverse";

/**
 * "Left the screen" point: when the element's bottom passes 25% from the top.
 * The default (0%) is never reached by the last sections, because the page
 * ends before they can scroll that far, so they would not play again when
 * scrolling back up.
 */
const EXIT = "bottom 25%";

/**
 * Landing page motion. Nothing moves when the visitor has "reduce motion" on.
 * Returns the ref to put on the element that holds the whole page.
 */
export function useLandingAnimations() {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = scope.current;
      if (!root) return;
      const mm = gsap.matchMedia();

      mm.add(NO_MOTION_PREF, () => {
        heroIntro(root);
        headings();
        demoStory(root);
        stepsLift(root);
        settingsSlide();
        stepsFan();
        tilesReveal();
        channelsRise();
      });

      // Mouse effects only for devices that can hover
      mm.add(`${NO_MOTION_PREF} and (hover: hover)`, () => {
        const stops = [
          ...[all("tile"), all("channel"), all("settings")].map(spotlight),
          pressTilt(all("settings")[0]),
        ];
        return () => stops.forEach((stop) => stop?.());
      });
    },
    { scope },
  );

  return scope;
}

// ---------------------------------------------------------------- HERO

/**
 * On load: the eyebrow letters close in, the glass title rises out of a blur
 * (it is not split into words, so its light can cross the whole title), and
 * the rest comes in from a soft blur. While scrolling, the hero drifts up
 * and fades a little (and comes back when scrolling up).
 */
function heroIntro(root: HTMLElement) {
  const hero = root.querySelector<HTMLElement>(at("hero"));
  if (!hero) return;
  const [eyebrow, title, subtitle, form, chips] = Array.from(
    hero.children,
  ) as HTMLElement[];

  gsap
    .timeline({ defaults: { ease: "expo.out" } })
    .from(eyebrow, { autoAlpha: 0, letterSpacing: "0.6em", duration: 1.4 }, 0)
    .from(
      title,
      {
        autoAlpha: 0,
        y: 36,
        filter: "blur(14px)",
        duration: 1.3,
        clearProps: "filter",
      },
      0.1,
    )
    .from(
      subtitle,
      { autoAlpha: 0, y: 16, filter: "blur(8px)", duration: 1.1 },
      0.45,
    )
    .from(
      form,
      {
        autoAlpha: 0,
        y: 30,
        scale: 0.96,
        filter: "blur(10px)",
        duration: 1.2,
        clearProps: "filter",
      },
      0.6,
    )
    .from(
      chips.children,
      {
        autoAlpha: 0,
        y: 12,
        filter: "blur(6px)",
        duration: 0.8,
        stagger: 0.06,
        clearProps: "filter",
      },
      0.85,
    );

  gsap.to(hero, {
    yPercent: -15,
    opacity: 0.25,
    ease: "none",
    scrollTrigger: {
      trigger: hero,
      start: "top 15%",
      end: "bottom top",
      scrub: true,
    },
  });
}

// ---------------------------------------------------------------- HEADINGS

/**
 * Every section heading: the eyebrow letters close in, the title words rise
 * out of a mask, and the text under it comes in from a soft blur.
 */
function headings() {
  all("heading").forEach((heading) => {
    const eyebrow = heading.querySelector<HTMLElement>(".text-eyebrow");
    const title = heading.querySelector<HTMLElement>("h2");
    const rest = Array.from(heading.children).filter(
      (child) => child !== eyebrow && child !== title,
    );

    const tl = gsap.timeline({
      defaults: { ease: "expo.out" },
      scrollTrigger: {
        trigger: heading,
        start: "top 85%",
        end: EXIT,
        toggleActions: BOTH_WAYS,
      },
    });
    if (eyebrow) {
      tl.from(
        eyebrow,
        { autoAlpha: 0, letterSpacing: "0.5em", duration: 1 },
        0,
      );
    }
    if (title) {
      const words = SplitText.create(title, { type: "words", mask: "words" });
      tl.from(
        words.words,
        { yPercent: 110, duration: 0.9, stagger: 0.06 },
        0.05,
      );
    }
    tl.from(
      rest,
      {
        autoAlpha: 0,
        y: 14,
        filter: "blur(6px)",
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.08,
      },
      0.25,
    );
  });
}

// ---------------------------------------------------------------- DEMO

/**
 * Demo card grows into place while scrolling, with the two panels moving at
 * different speeds for depth. When it is in view, a chat plays: the question
 * pops out of its corner, the answer bubble opens, its words sharpen one by
 * one, the sources slide in, and a highlighter runs over the matching quote.
 */
function demoStory(root: HTMLElement) {
  const demo = root.querySelector<HTMLElement>(at("demo"));
  if (!demo) return;

  const scrub = {
    trigger: demo,
    start: "top bottom",
    end: "top 25%",
    scrub: 1,
  };
  gsap.fromTo(
    demo,
    { scale: 0.86, y: 60 },
    { scale: 1, y: 0, ease: "none", scrollTrigger: scrub },
  );
  all("panel").forEach((panel, i) => {
    gsap.fromTo(
      panel,
      { y: i === 0 ? 40 : 90 },
      { y: 0, ease: "none", scrollTrigger: scrub },
    );
  });

  const question = demo.querySelector<HTMLElement>(at("question"));
  const answer = demo.querySelector<HTMLElement>(at("answer"));
  const answerText = demo.querySelector<HTMLElement>(at("answer-text"));
  const marker = demo.querySelector<HTMLElement>(at("marker"));
  if (!question || !answer || !answerText) return;

  const words = SplitText.create(answerText, { type: "words" });
  if (marker) {
    gsap.set(marker, {
      backgroundImage:
        "linear-gradient(var(--color-accent-tint), var(--color-accent-tint))",
      backgroundRepeat: "no-repeat",
      backgroundSize: "0% 100%",
    });
  }

  const tl = gsap
    .timeline({
      scrollTrigger: {
        trigger: demo,
        start: "top 55%",
        end: EXIT,
        toggleActions: BOTH_WAYS,
      },
    })
    .from(question, {
      scale: 0.5,
      autoAlpha: 0,
      transformOrigin: "100% 100%",
      duration: 0.5,
      ease: "back.out(1.7)",
    })
    .from(
      answer,
      {
        scale: 0.85,
        autoAlpha: 0,
        transformOrigin: "0% 0%",
        duration: 0.5,
        ease: "power3.out",
      },
      "+=0.2",
    )
    .from(
      words.words,
      { autoAlpha: 0, filter: "blur(4px)", duration: 0.4, stagger: 0.035 },
      "<0.15",
    )
    .from(
      all("source"),
      { x: -10, autoAlpha: 0, duration: 0.4, stagger: 0.1, ease: "power3.out" },
      "-=0.15",
    );
  if (marker) {
    tl.to(
      marker,
      { backgroundSize: "100% 100%", duration: 1, ease: "power2.inOut" },
      "-=0.2",
    );
  }
}

// ---------------------------------------------------------------- HOW IT WORKS

/**
 * How it works: the cards lift up from a tilt one after another, then the
 * line above them runs from step 1 to step 4, and each step number spins in
 * as the line reaches it. It is a timed animation (not tied to the scroll
 * position), so it always finishes and never stops half way.
 */
function stepsLift(root: HTMLElement) {
  const steps = all("step");
  if (!steps.length) return;
  const grid = steps[0].parentElement;
  const progress = root.querySelector<HTMLElement>(at("progress"));
  const badges = all("step-badge");
  const perStep = 0.35;

  const tl = gsap
    .timeline({
      scrollTrigger: {
        trigger: grid,
        start: "top 85%",
        end: EXIT,
        toggleActions: BOTH_WAYS,
      },
    })
    .from(steps, {
      y: 60,
      rotateX: -35,
      transformPerspective: 900,
      transformOrigin: "50% 100%",
      autoAlpha: 0,
      filter: "blur(6px)",
      duration: 1,
      ease: "expo.out",
      stagger: 0.1,
    });

  const lineStart = 0.4;
  if (progress) {
    tl.fromTo(
      progress,
      { scaleX: 0, transformOrigin: "left center" },
      { scaleX: 1, ease: "none", duration: perStep * steps.length },
      lineStart,
    );
  }
  badges.forEach((badge, i) => {
    tl.fromTo(
      badge,
      { scale: 0.3, rotate: -180 },
      { scale: 1, rotate: 0, duration: 0.6, ease: "back.out(3)" },
      lineStart + perStep * i,
    );
  });
}

// ---------------------------------------------------------------- TUNE

/**
 * Retrieval settings card: slides in from the right out of a soft blur, then
 * its rows (sliders, search mode) come in one by one. No rotation here: the
 * hover effect (pressTilt) owns the card's rotation, and two animations
 * turning the same card made it twist out of shape.
 */
function settingsSlide() {
  const card = all("settings")[0];
  if (!card) return;

  gsap
    .timeline({
      defaults: { ease: "expo.out" },
      scrollTrigger: {
        trigger: card,
        start: "top 80%",
        end: EXIT,
        toggleActions: BOTH_WAYS,
      },
    })
    .from(card, {
      x: 80,
      autoAlpha: 0,
      filter: "blur(8px)",
      duration: 1.1,
    })
    .from(
      card.children,
      { y: 16, autoAlpha: 0, duration: 0.7, stagger: 0.08 },
      0.25,
    );
}

// ---------------------------------------------------------------- THREE STEPS

/**
 * Live in three steps: the cards start stacked behind the middle one and fan
 * out to their places while scrolling. When they are open, a light sweeps
 * across the black "Publish" card.
 */
function stepsFan() {
  const cards = all("slide");
  if (cards.length < 2) return;
  const grid = cards[0].parentElement;
  const mid = Math.floor(cards.length / 2);
  const center = cards[mid];

  /** Distance to the middle card. offsetLeft ignores transforms. */
  const toCenter = (card: HTMLElement) => ({
    x:
      center.offsetLeft +
      center.offsetWidth / 2 -
      (card.offsetLeft + card.offsetWidth / 2),
    y:
      center.offsetTop +
      center.offsetHeight / 2 -
      (card.offsetTop + card.offsetHeight / 2),
  });

  const scrub = { trigger: grid, start: "top 85%", end: "top 35%", scrub: 1 };
  cards.forEach((card, i) => {
    if (i === mid) {
      gsap.set(card, { zIndex: 2 });
      gsap.fromTo(
        card,
        { y: 60, scale: 0.94 },
        { y: 0, scale: 1, ease: "power2.out", scrollTrigger: scrub },
      );
      return;
    }
    gsap.set(card, { zIndex: 1 });
    gsap.fromTo(
      card,
      { ...toCenter(card), scale: 0.86, rotate: i < mid ? -6 : 6 },
      {
        x: 0,
        y: 0,
        scale: 1,
        rotate: 0,
        ease: "power2.out",
        scrollTrigger: scrub,
      },
    );
  });

  // Light sweep over the last (black) card
  const last = cards[cards.length - 1];
  gsap.set(last, {
    backgroundImage:
      "linear-gradient(110deg, transparent 35%, color-mix(in srgb, var(--color-on-inverse) 18%, transparent) 50%, transparent 65%)",
    backgroundSize: "250% 100%",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "150% 0",
  });
  gsap.to(last, {
    backgroundPosition: "-50% 0",
    duration: 1.4,
    ease: "power2.inOut",
    scrollTrigger: {
      trigger: grid,
      start: "top 35%",
      toggleActions: "restart none restart none",
    },
  });
}

// ---------------------------------------------------------------- CAPABILITIES

/**
 * Capabilities: a diagonal wave from the top-left card to the bottom-right
 * one. Each card is uncovered from the bottom like a curtain going up, then
 * its text rises in and turns from blurry to sharp. Plays again when
 * scrolling back.
 */
function tilesReveal() {
  const tiles = all("tile");
  const grid = tiles[0]?.parentElement;
  if (!grid) return;

  const wave = { grid: "auto", from: "start", amount: 0.7 } as const;
  const texts = tiles.map((tile) => Array.from(tile.children));

  gsap
    .timeline({
      scrollTrigger: {
        trigger: grid,
        start: "top 80%",
        end: EXIT,
        toggleActions: BOTH_WAYS,
      },
    })
    .fromTo(
      tiles,
      { clipPath: "inset(100% 0% 0% 0% round 20px)" },
      {
        // Ends a bit outside the card so its shadow and glow are not cut off
        clipPath: "inset(-12% -12% -12% -12% round 20px)",
        duration: 0.9,
        ease: "expo.out",
        stagger: wave,
      },
    )
    .fromTo(
      texts,
      { y: 14, autoAlpha: 0, filter: "blur(6px)" },
      {
        y: 0,
        autoAlpha: 1,
        filter: "blur(0px)",
        duration: 0.7,
        ease: "power3.out",
        stagger: { ...wave, amount: 0.8 },
      },
      0.2,
    );
}

// ---------------------------------------------------------------- CHANNELS

/**
 * Channels: the cards stand up from the floor, middle one first, then
 * their tags slide in.
 */
function channelsRise() {
  const cards = all("channel");
  if (!cards.length) return;
  const tags = cards.map((card) => card.lastElementChild);

  gsap
    .timeline({
      scrollTrigger: {
        trigger: cards[0].parentElement,
        start: "top 85%",
        end: EXIT,
        toggleActions: BOTH_WAYS,
      },
    })
    .from(cards, {
      rotateX: 45,
      y: 60,
      transformPerspective: 900,
      transformOrigin: "50% 100%",
      autoAlpha: 0,
      duration: 1,
      ease: "expo.out",
      stagger: { each: 0.12, from: "center" },
    })
    .from(
      tags,
      { x: -16, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.1 },
      0.5,
    );
}

// ---------------------------------------------------------------- GLOW

/**
 * Mouse glow for a group of cards: a soft accent light inside the card and
 * a brighter accent ring on its border, both following the mouse. Every
 * card draws its part of the same circle, so the light also touches the
 * edges of the cards next to the one under the mouse.
 * Returns a cleanup.
 */
function spotlight(cards: HTMLElement[]) {
  const area = cards[0]?.parentElement;
  if (!area) return;

  const at = "at var(--spot-x, -999px) var(--spot-y, -999px)";
  gsap.set(cards, {
    // The border shows the layers below it (border-box), so it can glow
    borderColor: "transparent",
    backgroundImage: [
      `radial-gradient(380px circle ${at}, color-mix(in srgb, var(--color-accent) var(--spot-mix, 22%), transparent), transparent 70%)`,
      "linear-gradient(var(--color-card), var(--color-card))",
      `radial-gradient(240px circle ${at}, var(--color-accent), transparent 70%)`,
      "linear-gradient(var(--color-line), var(--color-line))",
    ].join(", "),
    backgroundClip: "padding-box, padding-box, border-box, border-box",
    backgroundOrigin: "border-box",
    transition: "box-shadow 0.3s ease",
  });

  /**
   * How strong the light is. The colour tokens switch with the theme by
   * themselves, but a dark card needs more light to show the same glow.
   * Read on every move, so it follows the theme toggle right away.
   */
  const strength = () =>
    document.documentElement.dataset.theme === "dark"
      ? { inside: "22%", outside: "55%" }
      : { inside: "8%", outside: "30%" };

  const move = (e: PointerEvent) => {
    const { inside } = strength();
    for (const card of cards) {
      const box = card.getBoundingClientRect();
      card.style.setProperty("--spot-x", `${e.clientX - box.left}px`);
      card.style.setProperty("--spot-y", `${e.clientY - box.top}px`);
      card.style.setProperty("--spot-mix", inside);
    }
  };
  const hide = () => {
    for (const card of cards) {
      card.style.removeProperty("--spot-x");
      card.style.removeProperty("--spot-y");
    }
  };

  // Soft outer glow around the card under the mouse
  const glow = (e: PointerEvent) => {
    const card = e.currentTarget as HTMLElement;
    card.style.boxShadow = `0 0 40px -8px color-mix(in srgb, var(--color-accent) ${strength().outside}, transparent)`;
  };
  const unglow = (e: PointerEvent) => {
    (e.currentTarget as HTMLElement).style.removeProperty("box-shadow");
  };

  area.addEventListener("pointermove", move);
  area.addEventListener("pointerleave", hide);
  for (const card of cards) {
    card.addEventListener("pointerenter", glow);
    card.addEventListener("pointerleave", unglow);
  }
  return () => {
    area.removeEventListener("pointermove", move);
    area.removeEventListener("pointerleave", hide);
    for (const card of cards) {
      card.removeEventListener("pointerenter", glow);
      card.removeEventListener("pointerleave", unglow);
      card.style.removeProperty("box-shadow");
    }
    hide();
  };
}

/**
 * Hover effect: the card lifts a little and the side under the mouse goes
 * back into the screen a little. Kept small on purpose, so it feels calm and
 * the sliders stay easy to use. It eases back when the mouse leaves.
 * (The border glow and halo come from spotlight().) Returns a cleanup.
 */
function pressTilt(card: HTMLElement | undefined) {
  if (!card) return;
  const ease = { duration: 0.8, ease: "power2.out" };
  // quickTo needs GSAP's own names (rotationX), not the CSS ones (rotateX)
  const turnX = gsap.quickTo(card, "rotationX", ease);
  const turnY = gsap.quickTo(card, "rotationY", ease);
  const lift = gsap.quickTo(card, "y", ease);
  const MAX_DEG = 3;
  const LIFT_PX = -6;
  const toEdge = gsap.utils.clamp(-0.5, 0.5);

  const move = (e: PointerEvent) => {
    gsap.set(card, { transformPerspective: 1400 });
    // Measure the card WITHOUT its tilt (offsetLeft / offsetWidth ignore
    // transforms). Measuring the tilted card made a loop: more tilt, smaller
    // box, mouse looks further out, even more tilt, until the card was flat
    // on its side.
    const parent = (
      card.offsetParent as HTMLElement | null
    )?.getBoundingClientRect();
    const left = (parent?.left ?? 0) + card.offsetLeft;
    const top = (parent?.top ?? 0) + card.offsetTop;
    // -0.5 (left / top edge) to 0.5 (right / bottom edge), never more
    const x = toEdge((e.clientX - left) / card.offsetWidth - 0.5);
    const y = toEdge((e.clientY - top) / card.offsetHeight - 0.5);
    // Positive rotationY moves the right edge away; positive rotationX
    // moves the top edge away. So the side under the mouse goes back.
    turnY(x * 2 * MAX_DEG);
    turnX(-y * 2 * MAX_DEG);
    lift(LIFT_PX);
  };
  const release = () => {
    turnX(0);
    turnY(0);
    lift(0);
  };

  card.addEventListener("pointermove", move);
  card.addEventListener("pointerleave", release);
  return () => {
    card.removeEventListener("pointermove", move);
    card.removeEventListener("pointerleave", release);
  };
}
