import { existsSync } from "node:fs";
import { join } from "node:path";

// File names from IMAGE_BLUEPRINT.md, in step order.
const NAMES = ["1-discover", "2-apply", "3-choose", "4-agree", "5-deliver", "6-review"];

/** Public URL of each step image, or null while the file has not been added. Server only. */
export function stepImages(): (string | null)[] {
  return NAMES.map((name) => {
    const ext = ["webp", "png", "jpg"].find((e) => existsSync(join(process.cwd(), "public", "steps", `${name}.${e}`)));
    return ext ? `/steps/${name}.${ext}` : null;
  });
}
