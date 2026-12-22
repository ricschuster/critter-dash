/** Which place belongs to which skill. */
import type { Course } from "../../core/training";
import type { Terrain } from "../../core/types";
import { createGlide } from "./glide";
import { createRiver } from "./river";
import type { Setting } from "./setting";
import { createTrail } from "./trail";
import { createTrunk } from "./trunk";

export function createSetting(terrain: Terrain, course: Course): Setting {
  switch (terrain) {
    case "run":
      return createTrail(course.length);
    case "swim":
      return createRiver(course.length);
    case "climb":
      return createTrunk(course.length);
    case "fly":
      return createGlide(course.length, course.obstacles);
  }
}
