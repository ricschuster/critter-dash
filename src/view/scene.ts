import {
  AmbientLight,
  CapsuleGeometry,
  Color,
  DirectionalLight,
  Fog,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from "three";

const COLOURS = [0xff5a5f, 0xffb400, 0x7bd957, 0x33b5e5, 0xa77bff, 0xff7ac6];
const LANE_WIDTH = 1.6;

export interface SceneHandle {
  /** Called every frame with a timestamp in ms. */
  onFrame: ((nowMs: number) => void) | null;
  dispose(): void;
}

export function createScene(container: HTMLElement): SceneHandle {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  container.appendChild(renderer.domElement);

  const sky = new Color(0x87ceeb);
  const scene = new Scene();
  scene.background = sky;
  scene.fog = new Fog(sky, 30, 90);

  scene.add(new AmbientLight(0xffffff, 1.2));
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, {
    left: -12,
    right: 12,
    top: 12,
    bottom: -12,
    near: 1,
    far: 40,
  });
  scene.add(sun);

  const ground = new Mesh(
    new PlaneGeometry(60, 200),
    new MeshStandardMaterial({ color: 0xc8e08a, flatShading: true }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -80;
  ground.receiveShadow = true;
  scene.add(ground);

  const critters: Mesh[] = COLOURS.map((colour, i) => {
    const m = new Mesh(
      new CapsuleGeometry(0.45, 0.6, 4, 8),
      new MeshStandardMaterial({ color: colour, flatShading: true }),
    );
    m.castShadow = true;
    m.position.set((i - (COLOURS.length - 1) / 2) * LANE_WIDTH, 0.75, 0);
    scene.add(m);
    return m;
  });

  const camera = new PerspectiveCamera(50, 1, 0.1, 200);
  camera.position.set(-4, 3.5, 8);
  camera.lookAt(0, 0.8, -4);

  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  const handle: SceneHandle = {
    onFrame: null,
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      renderer.dispose();
    },
  };

  renderer.setAnimationLoop((now: number) => {
    const t = now / 1000;
    critters.forEach((c, i) => {
      c.position.y = 0.75 + Math.abs(Math.sin(t * 3 + i)) * 0.25;
    });
    renderer.render(scene, camera);
    handle.onFrame?.(now);
  });

  return handle;
}
