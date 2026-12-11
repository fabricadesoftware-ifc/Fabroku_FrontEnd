/**
 * Som curto de "deploy concluído" (duas notas subindo), gerado na hora com Web Audio:
 * sem arquivo de áudio. Se o navegador bloquear o áudio, não toca e não quebra nada.
 */
let contexto: AudioContext | undefined

export function tocarSucesso () {
  try {
    contexto ??= new AudioContext()
    const ctx = contexto
    void ctx.resume()
    const agora = ctx.currentTime
    // Dó6 e Sol6, a segunda 0,12 s depois.
    for (const [i, frequencia] of [1046.5, 1568].entries()) {
      const osc = ctx.createOscillator()
      const ganho = ctx.createGain()
      const t0 = agora + i * 0.12
      osc.type = 'triangle'
      osc.frequency.value = frequencia
      ganho.gain.setValueAtTime(0, t0)
      ganho.gain.linearRampToValueAtTime(0.12, t0 + 0.015)
      ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45)
      osc.connect(ganho).connect(ctx.destination)
      osc.start(t0)
      osc.stop(t0 + 0.5)
    }
  } catch {
    // Sem Web Audio ou bloqueado: segue sem som.
  }
}
