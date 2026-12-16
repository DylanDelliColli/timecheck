import * as T from './node_modules/three/build/three.module.js'
import { dimensions as d } from './mechanics.js'

// Orthographic rays keep X constant in both presets.
export function landingHeight(x) {
  return x < d.tray.x + d.tray.radius + 0.2 ? d.tray.floor : d.surface
}

export class Inspection extends T.OrthographicCamera {
  frame(width, height, oblique, zoom) {
    this.width = width
    this.height = height
    this.top = Math.max(3.65, (6.25 * height) / width) / 1.22 ** zoom
    this.bottom = -this.top
    this.right = (this.top * width) / height
    this.left = -this.right
    this.position.set(-0.55, 10, oblique ? 10 : 0)
    this.up.set(0, 0, -1)
    this.lookAt(-0.55, 0, 0)
    this.updateProjectionMatrix()
    this.updateMatrixWorld()
  }
  project(x, y, z) {
    const p = new T.Vector3(x, y, z).project(this)
    return [((1 + p.x) * this.width) / 2, ((1 - p.y) * this.height) / 2]
  }
  intersect(clientX, clientY, bench) {
    const ray = new T.Raycaster()
    ray.setFromCamera(
      { x: (2 * clientX) / this.width - 1, y: 1 - (2 * clientY) / this.height },
      this,
    )
    const y = bench.held
      ? landingHeight(ray.ray.origin.x)
      : bench.position.y + d.head
    return ray.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), -y),
      new T.Vector3(),
    )
  }
}
