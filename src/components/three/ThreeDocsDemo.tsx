"use client";

import Link from "next/link";
import { Icon3D } from "@/components/three/Icon3D";

const NAMES = ["Bell", "Rocket", "Heart"];

/** Three live 3D icons for the docs: hover one to play it, click to open its page. */
export function ThreeDocsDemo() {
  return (
    <div className="grid grid-cols-3 gap-2">
      {NAMES.map((name) => (
        <Link
          key={name}
          href={`/3d/${name}`}
          className="card-raised overflow-hidden transition-transform hover:-translate-y-0.5"
        >
          <Icon3D name={name} className="aspect-square w-full" />
          <span className="block border-t border-border px-3 py-2 text-center text-xs text-muted">{name}</span>
        </Link>
      ))}
    </div>
  );
}
