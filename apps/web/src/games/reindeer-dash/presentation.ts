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
