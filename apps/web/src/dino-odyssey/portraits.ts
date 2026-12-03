import * as T from "three";
import type { DinoForm } from "@team-arcade/shared";
import { dinosaur } from "./models";
let renderer: T.WebGLRenderer | undefined;
const pictures = new Map<DinoForm, string>();
/** Six live-model portraits share one offscreen renderer and cache their rendered bitmap. */
export function dinoPortrait(form: DinoForm): string {
  const cached = pictures.get(form);
  if (cached) return cached;
  renderer ??= new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(150, 105);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight("#ffffff", "#544d41", 3));
  const model = dinosaur(form);
  scene.add(model);
  const camera = new T.PerspectiveCamera(40, 150 / 105, 0.1, 50),
    sphere = new T.Box3()
      .setFromObject(model)
      .getBoundingSphere(new T.Sphere());
  const distance =
    (sphere.radius / Math.sin(T.MathUtils.degToRad(camera.fov / 2))) * 1.13;
  camera.position
    .copy(sphere.center)
    .add(new T.Vector3(1, 0.55, -1.3).normalize().multiplyScalar(distance));
  camera.lookAt(sphere.center);
  renderer.render(scene, camera);
  const picture = renderer.domElement.toDataURL("image/png");
  pictures.set(form, picture);
  renderer.renderLists.dispose();
  return picture;
}
