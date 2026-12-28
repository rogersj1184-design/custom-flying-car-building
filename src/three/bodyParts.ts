import * as THREE from 'three'
import type { CatalogPart } from '../types'

function metal(color: string, metalness = 0.55, roughness = 0.38): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness })
}

function addMesh(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position?: [number, number, number],
  rotation?: [number, number, number],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (position) mesh.position.set(...position)
  if (rotation) mesh.rotation.set(...rotation)
  group.add(mesh)
  return mesh
}

function lampMaterial(color: string, emissive: string, intensity: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: intensity,
    metalness: 0.12,
    roughness: 0.22,
  })
}

function markLamp(mesh: THREE.Mesh, kind: 'head' | 'tail', idle: number): void {
  mesh.userData.lamp = kind
  mesh.userData.lampIdle = idle
}

function wedgeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-0.28, 0)
  shape.lineTo(0.28, 0)
  shape.lineTo(0.28, 0.035)
  shape.lineTo(-0.28, 0.2)
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.72, bevelEnabled: false, steps: 1 })
  geometry.translate(0, 0, -0.36)
  geometry.computeVertexNormals()
  return geometry
}

function buildWedge(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, wedgeGeometry(), metal('#6d7f90', 0.42, 0.34))
  addMesh(group, new THREE.BoxGeometry(0.5, 0.018, 0.68), metal('#3ee0c5', 0.35, 0.4), [0, 0.012, 0])
  return group
}

function buildNose(): THREE.Group {
  const group = new THREE.Group()
  const cone = new THREE.ConeGeometry(0.22, 0.62, 18)
  cone.rotateX(Math.PI / 2)
  addMesh(group, cone, metal('#8aa0b3', 0.48, 0.32), [0, 0.08, 0.18])
  addMesh(group, new THREE.BoxGeometry(0.62, 0.03, 0.28), metal('#2b333d', 0.4, 0.45), [0, -0.02, 0.22])
  addMesh(group, new THREE.BoxGeometry(0.08, 0.05, 0.22), metal('#3ee0c5', 0.3, 0.4), [-0.24, 0.0, 0.18])
  addMesh(group, new THREE.BoxGeometry(0.08, 0.05, 0.22), metal('#3ee0c5', 0.3, 0.4), [0.24, 0.0, 0.18])
  return group
}

function buildFender(): THREE.Group {
  const group = new THREE.Group()
  const arch = new THREE.TorusGeometry(0.28, 0.055, 10, 22, Math.PI)
  addMesh(group, arch, metal('#2f3944', 0.42, 0.4), [0, 0.02, 0], [0, Math.PI / 2, 0])
  addMesh(group, new THREE.BoxGeometry(0.12, 0.04, 0.52), metal('#c9842a', 0.35, 0.42), [0.08, 0.02, 0])
  addMesh(group, new THREE.BoxGeometry(0.04, 0.16, 0.5), metal('#3ee0c5', 0.28, 0.38), [0.14, 0.1, 0])
  return group
}

function buildCowling(): THREE.Group {
  const group = new THREE.Group()
  const dome = new THREE.SphereGeometry(0.28, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)
  addMesh(group, dome, metal('#6a7c8c', 0.4, 0.34), [0, 0.02, 0])
  const scoop = new THREE.CylinderGeometry(0.09, 0.13, 0.22, 14, 1, true)
  scoop.rotateX(Math.PI / 2)
  addMesh(group, scoop, metal('#2a333c', 0.5, 0.4), [0, 0.12, 0.16])
  addMesh(group, new THREE.CircleGeometry(0.085, 14), metal('#11161d', 0.2, 0.6), [0, 0.12, 0.27])
  return group
}

function buildIntake(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.22, 0.16, 0.42), metal('#5a6b7a', 0.46, 0.36))
  const mouth = new THREE.CylinderGeometry(0.07, 0.09, 0.08, 12)
  mouth.rotateX(Math.PI / 2)
  addMesh(group, mouth, metal('#1a222b', 0.3, 0.5), [0, 0.01, 0.22])
  addMesh(group, new THREE.BoxGeometry(0.18, 0.02, 0.36), metal('#3ee0c5', 0.28, 0.42), [0, 0.09, 0])
  return group
}

function buildSpoiler(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.92, 0.035, 0.22), metal('#d5dee8', 0.4, 0.34), [0, 0.2, 0])
  addMesh(group, new THREE.BoxGeometry(0.94, 0.02, 0.04), metal('#3ee0c5', 0.3, 0.38), [0, 0.22, -0.1])
  addMesh(group, new THREE.BoxGeometry(0.04, 0.2, 0.08), metal('#4a5968', 0.5, 0.36), [-0.28, 0.1, 0.02])
  addMesh(group, new THREE.BoxGeometry(0.04, 0.2, 0.08), metal('#4a5968', 0.5, 0.36), [0.28, 0.1, 0.02])
  addMesh(group, new THREE.BoxGeometry(0.08, 0.12, 0.03), metal('#d5dee8', 0.4, 0.34), [-0.46, 0.24, 0])
  addMesh(group, new THREE.BoxGeometry(0.08, 0.12, 0.03), metal('#d5dee8', 0.4, 0.34), [0.46, 0.24, 0])
  return group
}

function buildArmor(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.62, 0.04, 0.42), metal('#8b929a', 0.7, 0.34))
  const hoop = new THREE.TorusGeometry(0.26, 0.028, 8, 20, Math.PI)
  addMesh(group, hoop, metal('#c5ced6', 0.78, 0.26), [0, 0.02, 0], [0, 0, 0])
  addMesh(group, new THREE.CylinderGeometry(0.028, 0.028, 0.08, 10), metal('#c5ced6', 0.78, 0.26), [-0.26, 0.02, 0])
  addMesh(group, new THREE.CylinderGeometry(0.028, 0.028, 0.08, 10), metal('#c5ced6', 0.78, 0.26), [0.26, 0.02, 0])
  return group
}

function buildExhaust(): THREE.Group {
  const group = new THREE.Group()
  const pipe = (x: number) => {
    const stack = new THREE.CylinderGeometry(0.045, 0.05, 0.38, 14)
    stack.rotateX(Math.PI / 2)
    addMesh(group, stack, metal('#9aa3ab', 0.82, 0.24), [x, 0.06, -0.04])
    addMesh(group, new THREE.TorusGeometry(0.048, 0.01, 8, 14), metal('#2b333d', 0.5, 0.4), [x, 0.06, -0.23], [
      Math.PI / 2,
      0,
      0,
    ])
  }
  pipe(-0.08)
  pipe(0.08)
  addMesh(group, new THREE.BoxGeometry(0.24, 0.04, 0.12), metal('#4a5560', 0.55, 0.38), [0, 0.02, 0.12])
  return group
}

function buildHeadlight(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.2, 0.12, 0.16), metal('#2b333d', 0.45, 0.4))
  const lens = addMesh(
    group,
    new THREE.SphereGeometry(0.07, 14, 12),
    lampMaterial('#fff4d2', '#ffe7a3', 1.35),
    [0, 0.01, 0.08],
  )
  lens.scale.set(1.15, 0.85, 0.55)
  markLamp(lens, 'head', 1.35)
  const glow = addMesh(
    group,
    new THREE.CircleGeometry(0.055, 16),
    lampMaterial('#fff8e8', '#ffd27a', 1.6),
    [0, 0.01, 0.125],
  )
  markLamp(glow, 'head', 1.6)
  return group
}

function buildTaillight(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.72, 0.08, 0.08), metal('#2a1518', 0.35, 0.42))
  const bar = addMesh(
    group,
    new THREE.BoxGeometry(0.66, 0.045, 0.03),
    lampMaterial('#ff4d5a', '#ff1f33', 0.7),
    [0, 0, -0.04],
  )
  markLamp(bar, 'tail', 0.7)
  const left = addMesh(
    group,
    new THREE.BoxGeometry(0.08, 0.05, 0.028),
    lampMaterial('#ffb020', '#ff8a1a', 0.45),
    [-0.28, 0, -0.042],
  )
  markLamp(left, 'tail', 0.45)
  const right = addMesh(
    group,
    new THREE.BoxGeometry(0.08, 0.05, 0.028),
    lampMaterial('#ffb020', '#ff8a1a', 0.45),
    [0.28, 0, -0.042],
  )
  markLamp(right, 'tail', 0.45)
  return group
}

export function buildBodyPart(catalog: CatalogPart): THREE.Group {
  if (catalog.kind === 'wedge') return buildWedge()
  if (catalog.kind === 'nose') return buildNose()
  if (catalog.kind === 'fender') return buildFender()
  if (catalog.kind === 'cowling') return buildCowling()
  if (catalog.kind === 'intake') return buildIntake()
  if (catalog.kind === 'spoiler') return buildSpoiler()
  if (catalog.kind === 'armor') return buildArmor()
  if (catalog.kind === 'exhaust') return buildExhaust()
  if (catalog.kind === 'headlight') return buildHeadlight()
  return buildTaillight()
}
