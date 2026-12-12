import { Snippet } from "@/utils/snippet";
import styles from "./styles.css?inline";

export default new Snippet(
  {
    id: "roundTiles",
    name: "Round the small link tiles",
    description:
      "Also rounds the small square shortcut tiles (Classes, OneDrive, Canteen...). Off by default because their folded-corner design can look cut off.",
  },
  false,
  styles,
);
