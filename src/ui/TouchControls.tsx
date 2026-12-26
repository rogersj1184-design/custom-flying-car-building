import { touchState } from '../input/controls'
import { useVehicleStore } from '../store/vehicleStore'

function Pad({
  onChange,
}: {
  onChange: (x: number, y: number) => void
}) {
  return (
    <div
      className="touch-pad"
      data-testid="touch-pad"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        const rect = event.currentTarget.getBoundingClientRect()
        const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
        const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1)
        onChange(x, y)
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
        const rect = event.currentTarget.getBoundingClientRect()
        const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
        const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1)
        onChange(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)))
      }}
      onPointerUp={() => onChange(0, 0)}
      onPointerCancel={() => onChange(0, 0)}
    >
      <span>Steer / Pitch</span>
    </div>
  )
}

export function TouchControls() {
  const flightMode = useVehicleStore((s) => s.flightMode)
  const setFlightMode = useVehicleStore((s) => s.setFlightMode)

  return (
    <div className="touch-controls">
      <Pad
        onChange={(x, y) => {
          touchState.steer = x
          touchState.roll = x
          touchState.pitch = y
        }}
      />
      <div className="touch-mid">
        <button
          type="button"
          className={flightMode === 'hover' ? 'active' : ''}
          data-testid="tilt-toggle"
          onClick={() => setFlightMode(flightMode === 'hover' ? 'cruise' : 'hover')}
        >
          {flightMode === 'hover' ? 'Hover tilt' : 'Cruise tilt'}
        </button>
        <button
          type="button"
          onPointerDown={() => {
            touchState.brake = 1
          }}
          onPointerUp={() => {
            touchState.brake = 0
          }}
        >
          Brake
        </button>
      </div>
      <label className="throttle-wrap">
        Throttle
        <input
          data-testid="throttle-slider"
          type="range"
          min={0}
          max={1}
          step={0.01}
          defaultValue={0}
          onChange={(event) => {
            touchState.throttle = Number(event.target.value)
          }}
        />
      </label>
    </div>
  )
}
