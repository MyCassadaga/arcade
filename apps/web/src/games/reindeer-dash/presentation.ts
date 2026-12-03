import * as THREE from "three";

/** Bounds of the actual posed visible meshes, excluding hidden attachments. */
export function visibleRiderBounds(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  root.traverseVisible(object => {
    if (!(object instanceof THREE.Mesh)) return;
    let local: THREE.Box3 | null;
    if (object instanceof THREE.SkinnedMesh) {
      object.skeleton.update();
      object.computeBoundingBox();
      local = object.boundingBox;
    } else {
      const geometry = object.geometry as THREE.BufferGeometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      local = geometry.boundingBox;
    }
    if (local) bounds.union(local.clone().applyMatrix4(object.matrixWorld));
  });
  return bounds;
}

/** Fit every corner in both axes from the face-visible opposite three-quarter view. */
export function fitRiderPreview(camera: THREE.PerspectiveCamera, bounds: THREE.Box3): void {
  if (bounds.isEmpty()) return;
  const center = bounds.getCenter(new THREE.Vector3());
  const outward = new THREE.Vector3(-3, .12, -1).normalize();
  const right = new THREE.Vector3().crossVectors(camera.up, outward).normalize();
  const up = new THREE.Vector3().crossVectors(outward, right).normalize();
  const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const tanX = tanY * camera.aspect;
  let distance = 0;
  for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
    const point = new THREE.Vector3(x, y, z).sub(center);
    const depth = point.dot(outward);
    distance = Math.max(distance, Math.abs(point.dot(right)) / (tanX * .82) + depth, Math.abs(point.dot(up)) / (tanY * .82) + depth);
  }
  camera.position.copy(center).addScaledVector(outward, distance);
  camera.lookAt(center);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
}

/** A bounded sample of actual posed vertices avoids fitting empty AABB corners. */
export function riderFramingPoints(root: THREE.Object3D): THREE.Vector3[] {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert(), points: THREE.Vector3[] = [];
  root.traverseVisible(object => {
    if (!(object instanceof THREE.Mesh)) return;
    if (object instanceof THREE.SkinnedMesh) object.skeleton.update();
    const count = (object.geometry as THREE.BufferGeometry).getAttribute("position").count;
    const stride = Math.max(1, Math.ceil(count / 384));
    for (let vertex = 0; vertex < count; vertex += stride) {
      const point = object.getVertexPosition(vertex, new THREE.Vector3());
      points.push(point.applyMatrix4(object.matrixWorld).applyMatrix4(inverse));
    }
  });
  return points;
}

/** Keep the actual silhouette at 78% height, oblique and left of the open path. */
export function fitRiderChase(camera: THREE.PerspectiveCamera, points: readonly THREE.Vector3[]): { position: THREE.Vector3; target: THREE.Vector3 } {
  const bounds = new THREE.Box3().setFromPoints([...points]);
  const center = bounds.getCenter(new THREE.Vector3());
  const outward = new THREE.Vector3(.53, .14, .848).normalize();
  const right = new THREE.Vector3().crossVectors(camera.up, outward).normalize();
  const up = new THREE.Vector3().crossVectors(outward, right).normalize();
  const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const offsetX = camera.aspect < .9 ? .025 : .11;
  const target = new THREE.Vector3();
  const place = (distance: number) => {
    camera.position.copy(center).addScaledVector(outward, distance);
    target.copy(center).addScaledVector(right, offsetX * 2 * tanY * camera.aspect * distance).addScaledVector(up, .035 * 2 * tanY * distance);
    camera.lookAt(target); camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
    let bottom = Infinity, top = -Infinity;
    for (const point of points) { const projected = point.clone().project(camera); bottom = Math.min(bottom, projected.y); top = Math.max(top, projected.y); }
    return top - bottom;
  };
  let low = -Infinity;
  for (const point of points) low=Math.max(low,point.clone().sub(center).dot(outward));
  low += .05;
  let high = low + bounds.getSize(new THREE.Vector3()).length() * 12;
  for (let step = 0; step < 20; step++) { const mid = (low + high) / 2; if (place(mid) > 1.56) low = mid; else high = mid; }
  place(high);
  return { position: camera.position.clone(), target: target.clone() };
}

/** Complete both one-shot clips inside the existing authoritative fall interval. */
export function fallRecoveryPose(time: number, fallUntil: number, delayMs: number, fallSeconds: number, recoverSeconds: number): { clip: "Fall" | "Recover"; progress: number } {
  const rate = Math.max(1, (fallSeconds + recoverSeconds) / (delayMs / 1000));
  const recoverStart = fallUntil - recoverSeconds / rate * 1000;
  if (time < recoverStart) return { clip: "Fall", progress: THREE.MathUtils.clamp((time - (fallUntil - delayMs)) / 1000 * rate / fallSeconds, 0, 1) };
  return { clip: "Recover", progress: THREE.MathUtils.clamp((time - recoverStart) / 1000 * rate / recoverSeconds, 0, 1) };
}

export function sampleOneShot(mixer: THREE.AnimationMixer, clip: THREE.AnimationClip, progress: number): void {
  const action = mixer.clipAction(clip);
  action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true;
  action.enabled = true; action.play(); action.paused = true;
  action.time = THREE.MathUtils.clamp(progress, 0, 1) * clip.duration;
  mixer.update(0);
}

export function nearTreeIndices(positions: readonly THREE.Vector3[], viewer: THREE.Vector3): Set<number> {
  return new Set(positions.map((position,index) => ({index,distance:position.distanceToSquared(viewer)})).filter(item => item.distance <= 40 * 40).sort((a,b) => a.distance - b.distance || a.index - b.index).slice(0,12).map(item => item.index));
}

/** One physical cane follows a continuous eased arc between moving hand anchors. */
export function candyCaneTransfer(
  outgoing: THREE.Object3D, incoming: THREE.Object3D, progress: number,
): { position: THREE.Vector3; quaternion: THREE.Quaternion } {
  const t = THREE.MathUtils.clamp(progress, 0, 1);
  const eased = t * t * (3 - 2 * t);
  const position = new THREE.Vector3().lerpVectors(outgoing.getWorldPosition(new THREE.Vector3()), incoming.getWorldPosition(new THREE.Vector3()), eased);
  position.y += Math.sin(t * Math.PI) * .12;
  const quaternion = new THREE.Quaternion().slerpQuaternions(outgoing.getWorldQuaternion(new THREE.Quaternion()), incoming.getWorldQuaternion(new THREE.Quaternion()), eased);
  return { position, quaternion };
}
