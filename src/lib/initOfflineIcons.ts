import { addCollection } from "@iconify/react";
import type { IconifyJSON } from "@iconify/types";
import gameIconsJson from "@iconify-json/game-icons/icons.json";
import simpleIconsJson from "@iconify-json/simple-icons/icons.json";
import lucideJson from "@iconify-json/lucide/icons.json";
import fluentEmojiJson from "@iconify-json/fluent-emoji-flat/icons.json";

export type IconCategory = "all" | "gaming" | "brands" | "ui" | "emoji";

export interface OfflineIconEntry {
  id: string;
  name: string;
  prefix: string;
  category: Exclude<IconCategory, "all">;
}

let initialized = false;
let catalogCache: OfflineIconEntry[] = [];

export function initOfflineIcons(): OfflineIconEntry[] {
  if (initialized) return catalogCache;

  const collections: {
    json: IconifyJSON;
    category: Exclude<IconCategory, "all">;
  }[] = [
    { json: lucideJson as unknown as IconifyJSON, category: "ui" },
    { json: gameIconsJson as unknown as IconifyJSON, category: "gaming" },
    { json: simpleIconsJson as unknown as IconifyJSON, category: "brands" },
    { json: fluentEmojiJson as unknown as IconifyJSON, category: "emoji" },
  ];

  const entries: OfflineIconEntry[] = [];

  for (const col of collections) {
    addCollection(col.json);
    const prefix = col.json.prefix;
    const iconNames = Object.keys(col.json.icons ?? {});
    for (const name of iconNames) {
      entries.push({
        id: `${prefix}:${name}`,
        name,
        prefix,
        category: col.category,
      });
    }
  }

  catalogCache = entries;
  initialized = true;
  return catalogCache;
}
