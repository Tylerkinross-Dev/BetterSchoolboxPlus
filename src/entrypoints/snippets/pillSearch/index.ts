import { Snippet } from "@/utils/snippet";
import styles from "./styles.css?inline";

export default new Snippet(
  {
    id: "pillSearch",
    name: "Pill-shaped search",
    description: "Gives the search box (top right) a rounded pill outline when it opens, so it’s clear where to type.",
  },
  true,
  styles,
);
