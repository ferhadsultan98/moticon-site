import metadata from "@/moticon/metadata.json";
import * as MoticonIcons from "@/moticon";
import type { MoticonIcon } from "@/moticon";

export interface IconMeta {
  name: string;
  trigger: "hover" | "tap";
  mechanic: string;
  duration: number | null;
  ease: string | null;
  stiffness: number | null;
  category: string;
  tags: string[];
  aliases: string[];
  contributors: string[];
  deprecated: boolean;
}

export const iconMeta = metadata as IconMeta[];

/** Only use from client components: on the server these are client references. */
export const iconComponents = MoticonIcons as unknown as Record<string, MoticonIcon>;

export function getIconComponent(name: string) {
  return iconComponents[name];
}
