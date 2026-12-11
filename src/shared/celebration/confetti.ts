/**
 * Confete leve em canvas, sem biblioteca: ~70 papeizinhos saem de um ponto, caem com
 * gravidade e somem em ~1,8 s. O canvas é removido no fim.
 */
interface Papel {
  x: number
  y: number
  vx: number
  vy: number
  giro: number
  vgiro: number
  largura: number
  altura: number
  cor: string
}

const DURACAO_MS = 1800
const GRAVIDADE = 0.32
const ARRASTO = 0.985

export function soltarConfete (origemX: number, origemY: number, cores: string[]) {
  if (typeof window === 'undefined' || cores.length === 0) {
    return
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return
  }

  const canvas = document.createElement('canvas')
  const dpr = window.devicePixelRatio || 1
  canvas.width = window.innerWidth * dpr
  canvas.height = window.innerHeight * dpr
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: '2401',
  })
  canvas.setAttribute('aria-hidden', 'true')
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    canvas.remove()
    return
  }
  ctx.scale(dpr, dpr)

  const papeis: Papel[] = Array.from({ length: 70 }, () => {
    // Leque para cima, levemente aberto para os lados.
    const angulo = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9
    const velocidade = 7 + Math.random() * 7
    return {
      x: origemX,
      y: origemY,
      vx: Math.cos(angulo) * velocidade,
      vy: Math.sin(angulo) * velocidade,
      giro: Math.random() * Math.PI,
      vgiro: (Math.random() - 0.5) * 0.4,
      largura: 5 + Math.random() * 5,
      altura: 8 + Math.random() * 6,
      cor: cores[Math.floor(Math.random() * cores.length)]!,
    }
  })

  const inicio = performance.now()
  function quadro (agora: number) {
    const t = (agora - inicio) / DURACAO_MS
    if (t >= 1 || !ctx) {
      canvas.remove()
      return
    }
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3
    for (const p of papeis) {
      p.vx *= ARRASTO
      p.vy = p.vy * ARRASTO + GRAVIDADE
      p.x += p.vx
      p.y += p.vy
      p.giro += p.vgiro
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.giro)
      // Achata a largura com o giro: dá a impressão de papel virando no ar.
      ctx.scale(Math.cos(p.giro * 2), 1)
      ctx.fillStyle = p.cor
      ctx.fillRect(-p.largura / 2, -p.altura / 2, p.largura, p.altura)
      ctx.restore()
    }
    requestAnimationFrame(quadro)
  }
  requestAnimationFrame(quadro)
}
