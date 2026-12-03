import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import * as THREE from "three";
import { reindeerObstacles } from "@team-arcade/games";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { riderFramingPoints, fitRiderChase, upcomingCoursePoints, courseBend } from "./presentation";

// Strip only materials to load original geometry, skin and animation offline.
async function model(name: string) {
  const bytes=readFileSync(`apps/web/public/reindeer-dash/models/${name}.glb`);
  const jsonLength=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+jsonLength).toString()) as {materials:unknown[]};
  json.materials=json.materials.map(()=>({}));
  const text=Buffer.from(JSON.stringify(json)),pad=Buffer.alloc((4-text.length%4)%4,32),chunk=Buffer.concat([text,pad]),tail=bytes.subarray(20+jsonLength);
  const header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(20+chunk.length+tail.length,8);header.writeUInt32LE(chunk.length,12);header.writeUInt32LE(0x4e4f534a,16);
  const rebuilt=Buffer.concat([header,chunk,tail]);
  const data=new ArrayBuffer(rebuilt.length);new Uint8Array(data).set(rebuilt);return new GLTFLoader().parseAsync(data,"");
}

it("keeps actual run-posed riders and gift approaches readable on narrow and square canvases",async()=>{
 const mount=await model("peppermint-bark"),elf=await model("lily"),gift=await model("wrapped-present");
 const root=new THREE.Group();root.add(mount.scene);mount.scene.getObjectByName("SaddleSeat")!.add(elf.scene);
 const capturedPoints=riderFramingPoints(root);
 const mixers=[new THREE.AnimationMixer(mount.scene),new THREE.AnimationMixer(elf.scene)];
 for(const [index,asset] of [mount,elf].entries())mixers[index]!.clipAction(asset.animations.find(c=>c.name==="Run")!).play();
 const giftBounds=new THREE.Box3().setFromObject(gift.scene),obstacles=reindeerObstacles("hard");
 const encounters=[50,300,650,1000,1150].map(distance=>obstacles.reduce((closest,next)=>Math.abs(next.distance-distance)<Math.abs(closest.distance-distance)?next:closest));
 for(const time of [.15,.55]){
  mixers.forEach(mixer=>mixer.setTime(time));const points=riderFramingPoints(root);
  for(const aspect of [334/544,.75,1,1.4,1.599])for(const obstacle of encounters)for(const ahead of [5,10,20,35])for(const lane of [-3.4,0,3.4]){
   const progress=obstacle.distance-ahead,camera=new THREE.PerspectiveCamera(44,aspect,.1,100);
   fitRiderChase(camera,capturedPoints,progress,lane);
   const projected=points.map(p=>p.clone().project(camera));
   // The middle of the struck box must clear the actual broad head/torso,
   // not merely lie inside the canvas behind the rider.
   const broad=riderFramingPoints(elf.scene).map(p=>elf.scene.localToWorld(p)).filter(p=>p.y>1.55&&Math.abs(p.x)<.4).map(p=>p.project(camera));
   const torsoTop=Math.max(...broad.map(p=>p.y));
   for(const reactionDistance of [12,18,25]){
    const threat=new THREE.Vector3(courseBend(progress+reactionDistance)-courseBend(progress),.475,-reactionDistance).project(camera);
    expect(threat.y).toBeGreaterThan(torsoTop+.02);
   }
   const height=(Math.max(...projected.map(p=>p.y))-Math.min(...projected.map(p=>p.y)))/2;
   expect(height).toBeGreaterThan(.52);expect(height).toBeLessThan(.82);
   expect(Math.max(...projected.map(p=>Math.abs(p.x)))).toBeLessThan(.95);expect(Math.max(...projected.map(p=>Math.abs(p.y))),JSON.stringify({aspect,progress,lane,time,min:Math.min(...projected.map(p=>p.y)),max:Math.max(...projected.map(p=>p.y))})).toBeLessThan(.98);
   // Account for the complete drift before the next2m/.2lane camera update.
   for(const drift of [0,1.99])for(const steering of [-.1,.1]){
    const corridor=upcomingCoursePoints(progress+drift,lane+steering).map(p=>p.project(camera));
    expect(Math.max(...corridor.map(p=>Math.abs(p.x)))).toBeLessThan(.99);
    expect(Math.max(...corridor.map(p=>Math.abs(p.y)))).toBeLessThan(.99);
   }
   if(ahead>=20||Math.abs(lane-obstacle.lane)<1.2){
    // Project the supplied GLB's actual corners, including bow and box depth,
    // at an actual authoritative present position on each bend.
    for(const x of [giftBounds.min.x,giftBounds.max.x])for(const y of [giftBounds.min.y,giftBounds.max.y])for(const z of [giftBounds.min.z,giftBounds.max.z]){
     const point=new THREE.Vector3(x+obstacle.lane+courseBend(obstacle.distance)-courseBend(progress)-lane,y,z-ahead).project(camera);
     expect(Math.abs(point.x)).toBeLessThan(.99);expect(Math.abs(point.y)).toBeLessThan(.99);
    }
   }
  }
 }
 const points=riderFramingPoints(root);
 const accepted=[
  [902/468,2.405118089042619,2.0621751129580854,4.024568212869761,.6563335756010522,1.5552547054548558,-.25446938626796145],
  [1285/600,2.41614716285901,2.0650884532114717,4.042214730975988,.7336959910341304,1.555843239565495,-.3029180595639767],
 ];
 for(const [aspect,...expected] of accepted){
  const camera=new THREE.PerspectiveCamera(44,aspect, .1,100);
  const frame=fitRiderChase(camera,points,650,3.4);
  [...frame.position.toArray(),...frame.target.toArray()].forEach((value,index)=>expect(value).toBeCloseTo(expected[index]!,6));
  expect(camera.fov).toBe(44);
 }
});
