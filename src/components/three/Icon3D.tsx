"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { iconComponents, iconMeta } from "@/lib/icons";
import { colorsFor } from "@/moticon/three/palette";
import type { View3D } from "@/moticon/three/stage";

export interface Icon3DHandle {
  play(): void;
  /** Hold or release a pose (for icons that lean into a pose while active). */
  setActive(active: boolean): void;
  snapshot(size?: number): string | null;
  /** The icon at rest as a .glb file, in its current colors. */
  glb(): Promise<ArrayBuffer | null>;
}

const TRIGGER = 'a[href],button,label,[role="button"],[data-moticon-trigger]';

export const Icon3D = forwardRef<
  Icon3DHandle,
  {
    name: string;
    className?: string;
    color?: string;
    accent?: string;
    speed?: number;
    float?: boolean;
    zoom?: number;
    /** "auto": the link or button around it; "none": only through the ref. */
    trigger?: "auto" | "none";
    /** Size of the flat icon shown until 3D is ready, or when WebGL is missing. */
    fallbackSize?: number;
    /** Show a placeholder until 3D is ready. Turn off when an image sits underneath. */
    fallback?: boolean;
    /** Play (and hold a pose) as soon as the 3D shape exists. */
    playOnMount?: boolean;
    /** Called once the 3D shape has been built and drawn. */
    onBuilt?: () => void;
  }
>(function Icon3D(
  {
    name,
    className = "",
    color,
    accent,
    speed = 1,
    float = false,
    // Matches the pre-rendered images in /public/3d, so the poster and the live
    // shape line up exactly when one replaces the other.
    zoom = 1.05,
    trigger = "auto",
    fallbackSize = 48,
    fallback = true,
    playOnMount = false,
    onBuilt,
  },
  ref
) {
  const el = useRef<HTMLDivElement>(null);
  const view = useRef<View3D | null>(null);
  const stageRef = useRef<import("@/moticon/three/stage").Stage3D | null>(null);
  const [ready, setReady] = useState(false);
  const [built, setBuilt] = useState(false);
  const onBuiltRef = useRef(onBuilt);
  useEffect(() => {
    onBuiltRef.current = onBuilt;
  }, [onBuilt]);
  const Flat = iconComponents[name];
  const meta = iconMeta.find((m) => m.name === name);
  const palette = colorsFor(meta?.category ?? "Miscellaneous");
  const mainColor = color ?? palette.color;
  const accentColor = accent ?? palette.accent;
  // A poster, as 3D viewers do: while three.js loads, show the pre-rendered
  // image of this very icon, then fade to the live shape drawn on top of it.
  // The images use the category colors, so other colors fall back to the flat icon.
  const [posterColors] = useState(() => mainColor === palette.color && accentColor === palette.accent);
  const poster = fallback && posterColors && zoom === 1.05;

  useImperativeHandle(ref, () => ({
    play: () => view.current?.play(),
    setActive: (active: boolean) => view.current?.setActive(active),
    snapshot: (size = 1024) => (view.current && stageRef.current ? stageRef.current.snapshot(view.current, size) : null),
    glb: async () => (view.current && stageRef.current ? stageRef.current.glb(view.current.options) : null),
  }));

  useEffect(() => {
    let cancelled = false;
    let registered: View3D | null = null;
    import("@/moticon/three/stage").then(({ getStage }) => {
      const stage = getStage();
      if (cancelled || !stage || !el.current || !Flat) return;
      stageRef.current = stage;
      registered = stage.register(el.current, {
        nodes: Flat.nodes,
        motion: Flat.motion,
        color: mainColor,
        accent: accentColor,
        speed,
        float,
        zoom,
      });
      view.current = registered;
      const reg = registered;
      if (playOnMount) {
        reg.play();
        reg.setActive(true);
      }
      reg.onBuilt = () => {
        setBuilt(true);
        // Let the first frame reach the screen before the caller swaps anything out.
        requestAnimationFrame(() => requestAnimationFrame(() => onBuiltRef.current?.()));
      };
      if (reg.icon) setBuilt(true);
      setReady(true);
    });
    return () => {
      cancelled = true;
      if (registered && stageRef.current) stageRef.current.unregister(registered);
      view.current = null;
      setReady(false);
      setBuilt(false);
    };
    // Shapes, motion and camera are fixed per mount; colors and speed update below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, float, zoom]);

  useEffect(() => {
    view.current?.setColors(mainColor, accentColor);
  }, [mainColor, accentColor, ready]);

  useEffect(() => {
    if (view.current) view.current.options.speed = speed;
  }, [speed, ready]);

  useEffect(() => {
    const node = el.current;
    if (!node || trigger === "none") return;
    const host = (node.parentElement?.closest(TRIGGER) as HTMLElement | null) ?? node;
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      view.current?.setActive(true);
      view.current?.play();
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") view.current?.setActive(false);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      view.current?.play();
      view.current?.setActive(true);
      window.setTimeout(() => view.current?.setActive(false), 900);
    };
    const focus = () => {
      let visible = true;
      try {
        visible = host.matches(":focus-visible");
      } catch {
        visible = true;
      }
      if (visible) {
        view.current?.setActive(true);
        view.current?.play();
      }
    };
    const blur = () => view.current?.setActive(false);
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("pointerdown", down);
    host.addEventListener("focus", focus);
    host.addEventListener("blur", blur);
    return () => {
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("focus", focus);
      host.removeEventListener("blur", blur);
    };
  }, [trigger, ready]);

  return (
    <div ref={el} className={`relative ${className}`} data-3d-view>
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/3d/${name}.webp`}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={`pointer-events-none absolute inset-0 h-full w-full select-none transition-opacity duration-300 ${
            built ? "opacity-0" : "opacity-100"
          }`}
        />
      )}
      {Flat && fallback && !poster && (
        <span
          className={`pointer-events-none absolute inset-0 flex items-center justify-center text-foreground transition-opacity duration-300 ${
            built ? "opacity-0" : "opacity-40"
          }`}
          aria-hidden="true"
        >
          <Flat size={fallbackSize} strokeWidth={1.75} trigger="none" />
        </span>
      )}
    </div>
  );
});
