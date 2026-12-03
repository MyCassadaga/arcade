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

/** Scenic mapping shared by terrain, obstacles and responsive camera checks. */
export function courseBend(distance: number): number {
  return 8 * Math.sin(distance / 145) + 3 * (1 - Math.cos(distance / 90));
}

export function upcomingCoursePoints(progress: number, lane: number): THREE.Vector3[] {
  const far=[20,35].flatMap(ahead=>[-3.45,-2.7,0,2.7,3.45].flatMap(x=>[0,1.25].flatMap(y=>[-.6,.6].map(depth=>new THREE.Vector3(x+courseBend(progress+ahead)-courseBend(progress)-lane,y,-ahead+depth)))));
  // At close range retain the runner's actual lane and overlapping collision
  // threats; opposite edges may pass out of view, as on the accepted chase view.
  const close=[5,10].flatMap(ahead=>{
    const positions=[lane-.45,lane+.45,...[-2.7,0,2.7].filter(x=>Math.abs(x-lane)<1.2).flatMap(x=>[x-.75,x+.75])];
    return positions.flatMap(x=>[0,1.25].flatMap(y=>[-.6,.6].map(depth=>new THREE.Vector3(x+courseBend(progress+ahead)-courseBend(progress)-lane,y,-ahead+depth))));
  });
  return [...far,...close];
}

interface PortraitCandidate {
  offset: THREE.Vector3; back: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3; base: number; distance: number;
}
const portraitFits=new WeakMap<readonly THREE.Vector3[],Map<number,{center:THREE.Vector3;outward:THREE.Vector3;candidates:PortraitCandidate[]}>>();

function fitPortraitChase(camera: THREE.PerspectiveCamera, points: readonly THREE.Vector3[], progress: number, lane: number) {
  const tanY=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),tanX=tanY*camera.aspect;
  const fitDistance=(candidate:PortraitCandidate,set:readonly THREE.Vector3[],center:THREE.Vector3,outward:THREE.Vector3,limitX:number,limitY:number,initial:number)=>{
    let distance=initial;
    for(const point of set){
      const p=point.clone().sub(center),z=p.dot(candidate.back);
      for(const [axis,tan,limit] of [[candidate.right,tanX,limitX],[candidate.up,tanY,limitY]] as const)for(const sign of [-1,1]){
        const denominator=limit*tan*candidate.base+sign*outward.dot(axis);
        distance=denominator>0?Math.max(distance,(sign*p.dot(axis)+limit*tan*z)/denominator):Infinity;
      }
    }
    return distance;
  };
  let fits=portraitFits.get(points);if(!fits){fits=new Map();portraitFits.set(points,fits);}
  let fit=fits.get(camera.aspect);
  if(!fit){
    const center=new THREE.Box3().setFromPoints([...points]).getCenter(new THREE.Vector3()),outward=new THREE.Vector3(.12,.75,1).normalize();
    const candidates:PortraitCandidate[]=[];
    // Cache posed-mesh support once per actor/aspect; only the bounded corridor
    // samples change as the race advances. No per-frame vertex fitting.
    for(let step=-20;step<=20;step++){
      const offset=new THREE.Vector3(step*.02,.01,0),back=outward.clone().sub(offset).normalize();
      const right=new THREE.Vector3().crossVectors(camera.up,back).normalize(),up=new THREE.Vector3().crossVectors(back,right);
      const candidate={offset,back,right,up,base:outward.dot(back),distance:.1};
      candidate.distance=fitDistance(candidate,points,center,outward,.94,.86,.1);
      const height=(distance:number)=>{let top=-Infinity,bottom=Infinity;for(const point of points){const p=point.clone().sub(center),y=(p.dot(up)-distance*outward.dot(up))/(tanY*(distance*candidate.base-p.dot(back)));top=Math.max(top,y);bottom=Math.min(bottom,y);}return top-bottom;};
      let low=candidate.distance,high=low+20;
      const maxHeight=1.24;
      if(height(low)>maxHeight){for(let iteration=0;iteration<18;iteration++){const mid=(low+high)/2;if(height(mid)>maxHeight)low=mid;else high=mid;}candidate.distance=high;}
      candidates.push(candidate);
    }
    fit={center,outward,candidates};fits.set(camera.aspect,fit);
  }
  const corridor=upcomingCoursePoints(progress,lane);
  let bestDistance=Infinity,bestOffset=new THREE.Vector3();
  for(const candidate of fit.candidates){
    const distance=fitDistance(candidate,corridor,fit.center,fit.outward,.9,.94,candidate.distance);
    if(distance<bestDistance){bestDistance=distance;bestOffset=candidate.offset;}
  }
  camera.position.copy(fit.center).addScaledVector(fit.outward,bestDistance);
  const target=fit.center.clone().addScaledVector(bestOffset,bestDistance);
  camera.lookAt(target);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
  return {position:camera.position.clone(),target};
}

/** Keep the actual silhouette at 78% height, oblique and left of the open path. */
export function fitRiderChase(camera: THREE.PerspectiveCamera, points: readonly THREE.Vector3[], progress = 0, lane = 0): { position: THREE.Vector3; target: THREE.Vector3 } {
  if(camera.aspect<1.6){camera.fov=THREE.MathUtils.lerp(78,72,THREE.MathUtils.clamp((camera.aspect-.6)/1,0,1));return fitPortraitChase(camera,points,progress,lane);}
  camera.fov=44;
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
