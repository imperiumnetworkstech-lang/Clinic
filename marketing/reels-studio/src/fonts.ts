import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const FONT = "Jakarta";

loadFont({
  family: FONT,
  url: staticFile("brand/jakarta.woff2"),
  weight: "200 800",
});
