// Alarm tones via Web Audio (no audio files). Browsers only allow sound after the first tap; vibration and
// visuals carry the alarm when sound is off or blocked (Done-when: fall alarm works with sound off).
let ctx: AudioContext | undefined

export function beep(freq = 880, ms = 250, volume = 0.25) {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'square'
    o.frequency.value = freq
    g.gain.value = volume
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + ms / 1000)
  } catch {
    /* no audio available: visuals + vibration still run */
  }
}

export const vibrate = (pattern: number | number[]) => {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* not supported */
  }
}
