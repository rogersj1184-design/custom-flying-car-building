import * as THREE from 'three'
import type { CatalogPart } from '../types'

function metal(color: string, metalness = 0.45, roughness = 0.42): THREE.MeshStandardMaterial {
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

function buildSeat(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.42, 0.08, 0.44), metal('#2a211c', 0.2, 0.62), [0, 0.08, 0])
  addMesh(group, new THREE.BoxGeometry(0.42, 0.46, 0.08), metal('#3a2c26', 0.18, 0.58), [0, 0.32, -0.18])
  addMesh(group, new THREE.BoxGeometry(0.1, 0.22, 0.08), metal('#1b1613', 0.25, 0.55), [-0.2, 0.22, 0.02])
  addMesh(group, new THREE.BoxGeometry(0.1, 0.22, 0.08), metal('#1b1613', 0.25, 0.55), [0.2, 0.22, 0.02])
  return group
}

function buildYoke(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.CylinderGeometry(0.025, 0.03, 0.22, 12), metal('#3a4450'), [0, 0.02, 0.04], [
    Math.PI / 2.4,
    0,
    0,
  ])
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 20), metal('#d5dee8', 0.35, 0.4))
  wheel.rotation.x = Math.PI / 2.3
  wheel.position.set(0, 0.12, 0.12)
  group.add(wheel)
  addMesh(group, new THREE.BoxGeometry(0.16, 0.02, 0.03), metal('#c5ced6', 0.4, 0.38), [0, 0.12, 0.12])
  return group
}

function buildDash(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.86, 0.16, 0.22), metal('#1c242e', 0.35, 0.48))
  addMesh(group, new THREE.BoxGeometry(0.28, 0.08, 0.02), metal('#3ee0c5', 0.2, 0.3), [-0.18, 0.04, 0.11])
  addMesh(group, new THREE.BoxGeometry(0.18, 0.08, 0.02), metal('#7aa7ff', 0.2, 0.3), [0.2, 0.04, 0.11])
  return group
}

function buildConsole(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.2, 0.16, 0.52), metal('#242c36', 0.32, 0.5))
  addMesh(group, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 12), metal('#11161d', 0.3, 0.55), [-0.04, 0.1, 0.08])
  addMesh(group, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 12), metal('#11161d', 0.3, 0.55), [0.04, 0.1, 0.08])
  return group
}

function buildAudio(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.22, 0.22, 0.18), metal('#1a1f26', 0.3, 0.5))
  addMesh(group, new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16), metal('#4a5560', 0.4, 0.4), [0, 0.02, 0.1], [
    Math.PI / 2,
    0,
    0,
  ])
  addMesh(group, new THREE.BoxGeometry(0.16, 0.1, 0.12), metal('#2b333d', 0.35, 0.46), [0, -0.12, -0.02])
  return group
}

function buildCabinLight(): THREE.Group {
  const group = new THREE.Group()
  const strip = addMesh(
    group,
    new THREE.BoxGeometry(0.62, 0.025, 0.04),
    new THREE.MeshStandardMaterial({
      color: '#d7f7ff',
      emissive: '#7ad7ff',
      emissiveIntensity: 1.15,
      metalness: 0.1,
      roughness: 0.28,
    }),
  )
  strip.userData.lamp = 'cabin'
  strip.userData.lampIdle = 1.15
  return group
}

function buildFuelTank(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.4, 0.2, 0.58), metal('#c9a227', 0.38, 0.42))
  addMesh(group, new THREE.CylinderGeometry(0.04, 0.04, 0.08, 10), metal('#8a7020', 0.5, 0.35), [0.12, 0.13, 0.16])
  addMesh(group, new THREE.BoxGeometry(0.42, 0.03, 0.6), metal('#2a2412', 0.4, 0.5), [0, 0.11, 0])
  return group
}

function buildPiston(catalog: CatalogPart): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.BoxGeometry(0.28, 0.26, 0.42), metal('#5a4638', 0.55, 0.38))
  addMesh(group, new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12), metal('#c5ced6', 0.7, 0.28), [0.16, 0.04, 0], [
    0,
    0,
    Math.PI / 2,
  ])
  const r = catalog.diskDiameterM / 2
  const blades = new THREE.Group()
  blades.name = 'spin'
  const mat = metal('#d9e2ea', 0.4, 0.4)
  for (let i = 0; i < 3; i += 1) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.016, r * 0.9), mat)
    blade.position.z = r * 0.4
    const holder = new THREE.Group()
    holder.rotation.y = (i / 3) * Math.PI * 2
    holder.add(blade)
    blades.add(holder)
  }
  blades.position.z = -0.28
  group.add(blades)
  return group
}

function buildTurbine(catalog: CatalogPart): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.CylinderGeometry(0.14, 0.16, 0.46, 16), metal('#6d5a48', 0.62, 0.32), [0, 0, 0], [
    Math.PI / 2,
    0,
    0,
  ])
  addMesh(group, new THREE.CylinderGeometry(0.07, 0.09, 0.12, 12), metal('#ffb020', 0.35, 0.4), [0, 0, -0.28], [
    Math.PI / 2,
    0,
    0,
  ])
  const tilt = new THREE.Group()
  tilt.name = 'tilt'
  const r = catalog.diskDiameterM / 2
  const blades = new THREE.Group()
  blades.name = 'spin'
  const mat = metal('#e8eef3', 0.4, 0.38)
  for (let i = 0; i < 4; i += 1) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, r * 0.88), mat)
    blade.position.z = r * 0.4
    const holder = new THREE.Group()
    holder.rotation.y = (i / 4) * Math.PI * 2
    holder.add(blade)
    blades.add(holder)
  }
  blades.rotation.x = Math.PI / 2
  blades.position.y = 0.14
  tilt.add(blades)
  group.add(tilt)
  return group
}

export function buildInteriorOrFuelPart(catalog: CatalogPart): THREE.Group {
  if (catalog.kind === 'seat') return buildSeat()
  if (catalog.kind === 'yoke') return buildYoke()
  if (catalog.kind === 'dash') return buildDash()
  if (catalog.kind === 'console') return buildConsole()
  if (catalog.kind === 'audio') return buildAudio()
  if (catalog.kind === 'cabinlight') return buildCabinLight()
  if (catalog.kind === 'fueltank') return buildFuelTank()
  if (catalog.kind === 'piston') return buildPiston(catalog)
  return buildTurbine(catalog)
}
