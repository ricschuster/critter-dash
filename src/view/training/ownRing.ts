/** The light ring on the ground under your own critter, so it is never lost. */
import { Mesh, PlaneGeometry, ShaderMaterial } from "three";

const REACH = 1.7;

export interface OwnRing {
  readonly object: Mesh;
  /** `strength` runs from 0, not there, to 1. */
  update(strength: number): void;
  dispose(): void;
}

export function createOwnRing(): OwnRing {
  const geometry = new PlaneGeometry(REACH * 2, REACH * 2).rotateX(
    -Math.PI / 2,
  );
  const strength = { value: 1 };
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uStrength: strength },
    vertexShader: `
varying vec2 vP;
void main() {
  vP = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    // White with a dark edge: it shows on snow as well as on bark.
    fragmentShader: `
uniform float uStrength;
varying vec2 vP;
void main() {
  float r = length(vP);
  float ring = smoothstep(0.13, 0.06, abs(r - 1.22));
  float edge = smoothstep(0.42, 0.05, abs(r - 1.27)) * 0.42;
  float inside = smoothstep(1.25, 0.5, r) * 0.42;
  vec3 c = mix(vec3(0.07, 0.09, 0.3), vec3(1.0), max(ring, step(r, 1.2)));
  gl_FragColor = vec4(c, max(max(ring * 0.85, inside), edge * step(1.2, r)) * uStrength);
  #include <colorspace_fragment>
}`,
  });
  const object = new Mesh(geometry, material);
  object.renderOrder = 4;
  return {
    object,
    update(s) {
      object.visible = s > 0;
      strength.value = s;
    },
    dispose() {
      object.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
