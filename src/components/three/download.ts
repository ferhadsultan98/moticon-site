import type { Icon3DHandle } from "@/components/three/Icon3D";

function save(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
}

/** A transparent 1024 px PNG of the icon at rest, in its current colors. */
export function downloadPng(handle: Icon3DHandle | null, name: string) {
  const url = handle?.snapshot(1024);
  if (url) save(url, `${name}-3d.png`);
}

/** The icon as a binary glTF model, in its current colors. */
export async function downloadGlb(handle: Icon3DHandle | null, name: string) {
  const data = await handle?.glb();
  if (!data) return;
  const url = URL.createObjectURL(new Blob([data], { type: "model/gltf-binary" }));
  save(url, `${name}-3d.glb`);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Using a downloaded GLB on any web page, with Google's <model-viewer>. */
export function modelViewerSnippet(name: string) {
  return `<script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js"></script>

<model-viewer
  src="/${name}-3d.glb"
  poster="/${name}-3d.png"
  alt="${name}"
  camera-controls
  shadow-intensity="1"
  touch-action="pan-y"
></model-viewer>`;
}
