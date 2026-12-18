import { addCollection, buildIcon, getIcon } from "@iconify/react";
import gameIcons from "@iconify-json/game-icons/icons.json";
import simpleIcons from "@iconify-json/simple-icons/icons.json";
import lucideIcons from "@iconify-json/lucide/icons.json";
import fluentEmoji from "@iconify-json/fluent-emoji-flat/icons.json";

addCollection(gameIcons);
addCollection(simpleIcons);
addCollection(lucideIcons);
addCollection(fluentEmoji);

(window as unknown as Record<string, unknown>).OverlayIconify = {
  getIcon,
  buildIcon,
};
