import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { candyCaneTransfer, fitRiderPreview, visibleRiderBounds } from "./presentation";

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
