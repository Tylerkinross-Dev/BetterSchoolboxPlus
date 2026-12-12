import { Snippet } from "@/utils/snippet";
import styles from "./styles.css?inline";

export default new Snippet(
  {
    id: "roundPhoto",
    name: "Round profile photo",
    description: "Shows your photo (top right) as a neat round avatar instead of a square block.",
  },
  false,
  styles,
);
