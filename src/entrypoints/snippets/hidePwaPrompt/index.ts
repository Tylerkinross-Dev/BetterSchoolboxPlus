import { Snippet } from "@/utils/snippet";
import styles from "./styles.css?inline";

export default new Snippet(
  {
    id: "hidePwaPrompt",
    name: "Hide PWA Prompt",
    description: "Hides the ‘install Schoolbox as an app’ pop-up in notifications.",
  },
  true,
  styles,
);
