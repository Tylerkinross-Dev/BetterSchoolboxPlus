import { Snippet } from "@/utils/snippet";
import styles from "./styles.css?inline";

export default new Snippet(
  {
    id: "repaintContent",
    name: "Recolour teachers' tables and notes",
    description:
      "Paints tables, highlighted boxes and coloured text that teachers add in your theme colours too. Off keeps the colours teachers chose.",
  },
  false,
  styles,
);
