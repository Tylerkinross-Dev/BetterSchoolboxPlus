import { Snippet } from "@/utils/snippet";
import styles from "./styles.css?inline";

export default new Snippet(
  {
    id: "roundButtons",
    name: "Round the buttons",
    description: "Softens the corners of buttons, like Submit, Search and the calendar arrows.",
  },
  true,
  styles,
);
