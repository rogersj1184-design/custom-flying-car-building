import { useVehicleStore } from '../store/vehicleStore'

export function CfdGuide() {
  const open = useVehicleStore((s) => s.cfdOpen)
  const setCfdOpen = useVehicleStore((s) => s.setCfdOpen)
  if (!open) return null
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cfd-title">
      <div className="modal">
        <h2 id="cfd-title">CFD wind-tunnel guide</h2>
        <p>
          Export the assembled vehicle as STL, then run an external flow case. Keep the mesh in meters
          and aligned with the nose on +Z.
        </p>
        <ol>
          <li>In AeroChassis, click Export STL and save the file.</li>
          <li>
            SimScale: create a Fluid Dynamics project, upload the STL as the CAD/mesh geometry, wrap it
            in a far-field box, assign a velocity inlet at cruise speed, and read drag force to recover
            Cd.
          </li>
          <li>
            OpenFOAM: place the STL in <code>constant/triSurface</code>, run blockMesh for the tunnel,
            snappyHexMesh to snap the body, then simpleFoam. Integrate forces with the forces function
            object.
          </li>
          <li>Compare the CFD Cd with the live AeroChassis estimate before freezing the outer mold line.</li>
        </ol>
        <button type="button" onClick={() => setCfdOpen(false)}>
          Close guide
        </button>
      </div>
    </div>
  )
}
