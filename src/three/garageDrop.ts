import * as THREE from 'three'
import { useVehicleStore } from '../store/vehicleStore'

export const garageView: {
  camera: THREE.Camera | null
  scene: THREE.Scene | null
  canvas: HTMLCanvasElement | null
} = { camera: null, scene: null, canvas: null }

export function placeDroppedPart(clientX: number, clientY: number, catalogId: string): void {
  const { camera, scene, canvas } = garageView
  const placePart = useVehicleStore.getState().placePart
  if (!camera || !scene || !canvas) {
    placePart(catalogId, [0.7, 0.9, 0.2])
    return
  }
  const rect = canvas.getBoundingClientRect()
  const ndc = new THREE.Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1,
  )
  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(ndc, camera)
  const hits = raycaster.intersectObjects(scene.children, true)
  const hit = hits.find(
    (item) =>
      item.object.userData.isBody ||
      item.object.userData.instanceId ||
      item.object.parent?.name === 'vehicle',
  )
  if (hit) {
    const normal = hit.face?.normal.clone().transformDirection(hit.object.matrixWorld)
    const point = hit.point.clone()
    if (normal) point.add(normal.multiplyScalar(0.1))
    placePart(catalogId, [point.x, Math.max(0.12, point.y), point.z])
  } else {
    placePart(catalogId, [0.7, 0.9, 0.2])
  }
}
