/** The magnet's timer: a ring round the critter that runs out, and its pull. */
import { Color, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { MAGNET_RADIUS } from "../../core/training";

export interface MagnetRing {
  readonly object: Mesh;
  /** `left` runs from 1 to 0; 0 hides it. */
  update(left: number, time: number): void;
  dispose(): void;
}

export function createMagnetRing(): MagnetRing {
  const size = MAGNET_RADIUS * 2;
  const geometry = new PlaneGeometry(size, size).rotateX(-Math.PI / 2);
  const left = { value: 0 };
  const time = { value: 0 };
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    uniforms: {
      uLeft: left,
      uTime: time,
      uColour: { value: new Color(0xff3d55) },
    },
    vertexShader: `
varying vec2 vP;
void main() {
  vP = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `
uniform float uLeft, uTime;
uniform vec3 uColour;
varying vec2 vP;
void main() {
  float r = length(vP);
  float turn = atan(vP.x, -vP.y) / 6.2832 + 0.5;
  float band = smoothstep(0.24, 0.19, abs(r - 1.5));
  float rim = smoothstep(0.33, 0.28, abs(r - 1.5));
  vec3 c = mix(vec3(1.0), uColour, band * step(turn, uLeft));
  float a = rim * mix(0.55, 1.0, step(turn, uLeft));
  // Rings that shrink toward the critter show how far it reaches.
  float w = fract(r / 1.25 + uTime * 1.3);
  float pull = smoothstep(0.0, 0.2, w) * smoothstep(0.45, 0.2, w);
  pull *= smoothstep(${MAGNET_RADIUS.toFixed(1)}, 3.0, r) * step(1.8, r) * 0.4;
  gl_FragColor = vec4(c, max(a, pull) * smoothstep(0.0, 0.06, uLeft));
  #include <colorspace_fragment>
}`,
  });
  const object = new Mesh(geometry, material);
  object.renderOrder = 5;
  object.visible = false;
  return {
    object,
    update(l, t) {
      object.visible = l > 0;
      left.value = l;
      time.value = t;
    },
    dispose() {
      object.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
