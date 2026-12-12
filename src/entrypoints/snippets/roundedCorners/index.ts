import { Snippet } from "@/utils/snippet";
import styles from "./styles.css?inline";

export default new Snippet(
  {
    id: "roundedCorners",
    name: "Round the panels",
    description: "Gives the big boxes softer corners: news, timetable, calendar, notifications and class page sections.",
  },
  true,
  styles,
);
