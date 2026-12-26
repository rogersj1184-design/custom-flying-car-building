import type { ControlInput } from '../physics/flightModel'
import type { FlightMode } from '../types'

export interface LiveControls extends ControlInput {
  reset: boolean
}

const keys = new Set<string>()

export const touchState = {
  throttle: 0,
  steer: 0,
  pitch: 0,
  roll: 0,
  yaw: 0,
  brake: 0,
}

export function bindKeyboard(): () => void {
  const down = (event: KeyboardEvent) => {
    keys.add(event.code)
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault()
    }
  }
  const up = (event: KeyboardEvent) => {
    keys.delete(event.code)
  }
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
  }
}

export function readControls(flightMode: FlightMode): LiveControls {
  const throttleKey = keys.has('KeyW') || keys.has('ArrowUp') || keys.has('Space') ? 1 : 0
  const brake = keys.has('KeyS') || keys.has('ArrowDown') || keys.has('ShiftLeft') ? 1 : 0
  const left = keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0
  const right = keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0
  const pitchUp = keys.has('KeyI') || keys.has('KeyR') ? 1 : 0
  const pitchDown = keys.has('KeyK') || keys.has('KeyF') ? 1 : 0
  const yawLeft = keys.has('KeyQ') ? 1 : 0
  const yawRight = keys.has('KeyE') ? 1 : 0

  return {
    throttle: Math.max(throttleKey, touchState.throttle),
    steer: touchState.steer || right - left,
    pitch: touchState.pitch || pitchUp - pitchDown,
    roll: touchState.roll || right - left,
    yaw: touchState.yaw || yawRight - yawLeft,
    brake: Math.max(brake, touchState.brake),
    flightMode,
    reset: keys.has('Backspace'),
  }
}
