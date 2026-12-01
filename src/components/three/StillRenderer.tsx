"use client";

import { useEffect, useState } from "react";
import { iconComponents, iconMeta } from "@/lib/icons";
import { colorsFor } from "@/moticon/three/palette";

export const STILL_SIZE = 320;

export function StillRenderer() {
  const [done, setDone] = useState(0);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Development hook for checking shapes from the console.
  useEffect(() => {
    Promise.all([
      import("@/moticon/three/geometry"),
      import("@/moticon/three/stage"),
      import("three"),
      import("three/examples/jsm/environments/RoomEnvironment.js"),
      import("@/moticon/three"),
    ]).then(([geometry, stage, THREE, room, pkg3d]) => {
      (window as unknown as { __audit: unknown }).__audit = { geometry, stage, iconComponents, iconMeta, colorsFor, THREE, RoomEnvironment: room.RoomEnvironment, pkg3d };
    });
  }, []);

  async function run() {
    setRunning(true);
    setError(null);
    const { getStage } = await import("@/moticon/three/stage");
    const stage = getStage();
    if (!stage) {
      setError("WebGL is not available in this browser.");
      setRunning(false);
      return;
    }
    let count = 0;
    for (const meta of iconMeta) {
      const Icon = iconComponents[meta.name];
      const colors = colorsFor(meta.category);
      const dataUrl = stage.still(
        { nodes: Icon.nodes, motion: Icon.motion, color: colors.color, accent: colors.accent, speed: 1, float: false, zoom: 1.05 },
        STILL_SIZE,
        "image/webp",
        0.9
      );
      const res = await fetch("/api/dev/3d-still", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: meta.name, dataUrl }),
      });
      if (!res.ok) {
        setError(`Saving ${meta.name} failed: ${res.status}`);
        break;
      }
      count++;
      setDone(count);
    }
    setRunning(false);
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <h1 className="font-display text-3xl font-bold">Render 3D stills</h1>
      <p className="mt-3 text-sm text-muted">
        Saves a {STILL_SIZE} px transparent WebP of every icon to public/3d. Development only.
      </p>
      <button type="button" className="btn btn-primary mt-6" onClick={run} disabled={running}>
        {running ? "Rendering…" : "Render all icons"}
      </button>
      <p id="render-status" className="num mt-4 text-sm">
        {done} / {iconMeta.length}
      </p>
      {error && <p className="mt-2 text-sm text-[#d92d20]">{error}</p>}
    </main>
  );
}
