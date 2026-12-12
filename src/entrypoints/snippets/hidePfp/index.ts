import { Snippet } from "@/utils/snippet";
import styles from "./styles.css?inline";

export default new Snippet(
  {
    id: "hidePfp",
    name: "Hide Profile Picture",
    description: "Hides your profile photo and shows a plain guest picture instead.",
  },
  false,
  styles,
);
