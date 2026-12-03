import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { candyCaneTransfer, fitRiderPreview, visibleRiderBounds, fitRiderChase, fallRecoveryPose, sampleOneShot, nearTreeIndices } from "./presentation";

describe("mounted rider presentation", () => {
  it("excludes hidden attachments from the visible selection bounds", () => {
    const root = new THREE.Group();
    const rider = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 3));
    rider.position.set(.4, 2, -.5); root.add(rider);
    const hidden = new THREE.Group(); hidden.visible = false;
    hidden.add(new THREE.Mesh(new THREE.BoxGeometry(1000, 1000, 1000))); root.add(hidden);
    const bounds = visibleRiderBounds(root);
    expect(bounds.min.toArray()).toEqual([-.6, 0, -2]);
    expect(bounds.max.toArray()).toEqual([1.4, 4, 1]);
  });

  it.each([.6, 1, 2.1])("keeps tips and feet inside both preview axes at aspect %s", aspect => {
    const camera = new THREE.PerspectiveCamera(38, aspect, .1, 100);
    const bounds = new THREE.Box3(new THREE.Vector3(-1.2, 0, -2), new THREE.Vector3(1.4, 4.3, 1.8));
    fitRiderPreview(camera, bounds);
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
      const projected = new THREE.Vector3(x, y, z).project(camera);
      expect(Math.abs(projected.x)).toBeLessThanOrEqual(.820001);
      expect(Math.abs(projected.y)).toBeLessThanOrEqual(.820001);
    }
  });

  it.each([902/468,2.1])("frames the racing silhouette at78% with an open right path at aspect%s", aspect => {
    const camera=new THREE.PerspectiveCamera(44,aspect,.1,100);
    const points=[new THREE.Vector3(-.3,0,1.1),new THREE.Vector3(.3,0,1.1),new THREE.Vector3(-.4,.2,-1.3),new THREE.Vector3(.4,.2,-1.3),new THREE.Vector3(-.7,3.1,-.7),new THREE.Vector3(.7,3.1,-.7),new THREE.Vector3(0,1.4,0)];
    const frame=fitRiderChase(camera,points);const projected=points.map(point=>point.clone().project(camera));
    const height=(Math.max(...projected.map(p=>p.y))-Math.min(...projected.map(p=>p.y)))/2;
    expect(height).toBeGreaterThan(.75);expect(height).toBeLessThan(.82);
    expect(Math.max(...projected.map(p=>p.x))).toBeLessThan(.9);expect(Math.min(...projected.map(p=>p.x))).toBeGreaterThan(-1);
    const jump=new THREE.Vector3(1.2,1.6,0);camera.position.copy(frame.position).add(jump);camera.lookAt(frame.target.clone().add(jump));camera.updateMatrixWorld(true);
    const airborne=points.map(point=>point.clone().add(jump).project(camera));
    expect(Math.max(...airborne.map(p=>p.y))-Math.min(...airborne.map(p=>p.y))).toBeCloseTo(height*2);
  });
  it.each([1200,1500,1800])("plays one full fall and recovery inside the%s ms authority interval", delay => {
    const end=10000,start=end-delay,fall=2/3,recover=14/15;
    let recovering=false,lastFall=0,lastRecover=0;
    for(let time=start;time<=end;time+=5){const pose=fallRecoveryPose(time,end,delay,fall,recover);expect(pose.progress).toBeGreaterThanOrEqual(0);expect(pose.progress).toBeLessThanOrEqual(1);
      if(pose.clip==="Fall"){expect(recovering).toBe(false);expect(pose.progress).toBeGreaterThanOrEqual(lastFall);lastFall=pose.progress;}
      else{recovering=true;expect(pose.progress).toBeGreaterThanOrEqual(lastRecover);lastRecover=pose.progress;}
    }
    expect(lastFall).toBeGreaterThan(.98);expect(lastRecover).toBeCloseTo(1);
    expect(fallRecoveryPose(end,end,delay,fall,recover)).toEqual({clip:"Recover",progress:1});
    if(delay===1800)expect(fallRecoveryPose(start+750,end,delay,fall,recover)).toEqual({clip:"Fall",progress:1});
  });

  it("clamps actual one-shot action poses instead of looping them during a hold", () => {
    const root=new THREE.Object3D(),mixer=new THREE.AnimationMixer(root);
    const clip=new THREE.AnimationClip("Fall",2/3,[new THREE.NumberKeyframeTrack(".position[x]",[0,2/3],[0,-1])]);
    for(const progress of [0,.25,.5,1,1,1])sampleOneShot(mixer,clip,progress);
    expect(root.position.x).toBeCloseTo(-1);expect(mixer.clipAction(clip).loop).toBe(THREE.LoopOnce);expect(mixer.clipAction(clip).clampWhenFinished).toBe(true);
    mixer.stopAllAction();const recovery=new THREE.AnimationClip("Recover",14/15,[new THREE.NumberKeyframeTrack(".position[x]",[0,14/15],[-1,0])]);sampleOneShot(mixer,recovery,1);expect(root.position.x).toBeCloseTo(0);
  });
  it("bounds full-detail tree instances by actual distance including side offset", () => {
    const positions=Array.from({length:20},(_,index)=>new THREE.Vector3(index+1,0,0));positions.push(new THREE.Vector3(50,0,0),new THREE.Vector3(30,0,30));
    const near=nearTreeIndices(positions,new THREE.Vector3());expect(near.size).toBe(12);expect([...near]).toEqual(Array.from({length:12},(_,index)=>index));expect(near.has(20)).toBe(false);expect(near.has(21)).toBe(false);
  });

  it("moves one cane continuously between both moving hand anchors", () => {
    const outgoing = new THREE.Object3D(), incoming = new THREE.Object3D();
    outgoing.position.set(-1.4, 2, .4); incoming.position.set(0, 2.1, 0);
    incoming.rotation.z = -.3;
    expect(candyCaneTransfer(outgoing, incoming, 0).position.toArray()).toEqual(outgoing.position.toArray());
    expect(candyCaneTransfer(outgoing, incoming, 1).position.distanceTo(incoming.position)).toBeLessThan(1e-9);
    let previous = candyCaneTransfer(outgoing, incoming, 0).position;
    for (let step = 1; step <= 100; step++) {
      const current = candyCaneTransfer(outgoing, incoming, step / 100).position;
      expect(current.distanceTo(previous)).toBeLessThan(.04); previous = current;
    }
    incoming.position.x = 2;
    expect(candyCaneTransfer(outgoing, incoming, 1).position.x).toBe(2);
  });
});
