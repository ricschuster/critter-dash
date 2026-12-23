/** Which place belongs to which skill. */
import type { Course } from "../../core/training";
import type { Terrain } from "../../core/types";
import { createGlide } from "./glide";
import { createRiver } from "./river";
import type { Setting } from "./setting";
import { createTrail } from "./trail";
import { createTrunk } from "./trunk";
import type { WorldLook } from "./worlds";

export function createSetting(
  terrain: Terrain,
  course: Course,
  look: WorldLook,
): Setting {
  switch (terrain) {
    case "run":
      return createTrail(course.length, look);
    case "swim":
      return createRiver(course.length, look);
    case "climb":
      return createTrunk(course.length, look);
    case "fly":
      return createGlide(course.length, course.obstacles, look);
  }
}
