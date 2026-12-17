import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { heroProgress } from '../hooks/heroProgress'

/*
  A 12-inch MacBook (2016 proportions) built from code, in rose gold.
  Units: 1 = 100 mm. Body 280.5 x 196.5 mm, display 16:10.
  No Apple logo or trademarked artwork; the lid is plain.

  Motion contract (scroll progress p of the pinned hero, 0 to 1):
    0.00–0.10  closed laptop idles on the right, copy leaves
    0.05–0.42  it travels to centre while orbiting most of a turn; lid opens 0.18–0.42
    0.38–0.46  settles facing the viewer, screen boots
    0.46–0.70  agent code types, character by character
    0.70–0.80  workflow screen: request, agent, tools
    0.80–1.00  lid goes upright, camera pushes into the screen; the page fades to espresso
  Every value is derived from p, then damped, so scrolling back plays it in reverse.
*/

const W = 2.805
const D = 1.965
const BASE_T = 0.07
const LID_T = 0.035
const OPEN = THREE.MathUtils.degToRad(-108)
const UPRIGHT = THREE.MathUtils.degToRad(-90)

const ROSE = '#EBC9BC'
const KEY = '#2B2428'

const smooth = (p, a, b) => {
  const t = THREE.MathUtils.clamp((p - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t

const code = [
  [['from ', '#d2aab8'], ['agents ', '#E8DFD9'], ['import ', '#d2aab8'], ['Agent, Tool', '#E8DFD9']],
  [['agent ', '#E8DFD9'], ['= ', '#A88F92'], ['Agent', '#ffffff'], ['(tools=[search, analyze])', '#E8DFD9']],
  [['context ', '#E8DFD9'], ['= ', '#A88F92'], ['retrieve', '#ffffff'], ['(user_request)', '#E8DFD9']],
  [['plan ', '#E8DFD9'], ['= ', '#A88F92'], ['agent.', '#E8DFD9'], ['reason', '#ffffff'], ['(context)', '#E8DFD9']],
  [['result ', '#E8DFD9'], ['= ', '#A88F92'], ['agent.', '#E8DFD9'], ['execute', '#ffffff'], ['(plan)', '#E8DFD9']],
  [['return ', '#d2aab8'], ['validate', '#ffffff'], ['(result)', '#E8DFD9']],
]
const totalChars = code.reduce((sum, line) => sum + line.reduce((n, [t]) => n + t.length, 0), 0)

/** Draws the screen for a given progress into a canvas. */
function drawScreen(ctx, w, h, p) {
  const boot = smooth(p, 0.38, 0.46)
  const agent = smooth(p, 0.7, 0.76)
  ctx.fillStyle = '#0d0a0c'
  ctx.fillRect(0, 0, w, h)
  if (boot <= 0) return
  ctx.globalAlpha = boot

  // Editor
  if (agent < 1) {
    ctx.save()
    ctx.globalAlpha = boot * (1 - agent)
    ctx.fillStyle = '#1c161b'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(232,223,217,.08)'
    ctx.fillRect(0, 0, w, 76)
    ;['#d2aab8', '#5E5158', '#5E5158'].forEach((color, i) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(44 + i * 30, 38, 9, 0, Math.PI * 2); ctx.fill() })
    ctx.fillStyle = '#a99a9d'
    ctx.font = '500 26px "DM Mono", ui-monospace, monospace'
    ctx.textBaseline = 'middle'
    ctx.fillText('agent.py', 160, 39)

    let budget = Math.floor(totalChars * smooth(p, 0.46, 0.7) + 0.0001)
    const typing = p > 0.46 && p < 0.72
    ctx.font = '400 34px "DM Mono", ui-monospace, monospace'
    let caret = null
    code.forEach((line, row) => {
      const y = 170 + row * 74
      ctx.fillStyle = '#6f6168'
      ctx.fillText(String(row + 1), 56, y)
      let x = 110
      for (const [text, color] of line) {
        if (budget <= 0) break
        const part = text.slice(0, budget)
        budget -= part.length
        ctx.fillStyle = color
        ctx.fillText(part, x, y)
        x += ctx.measureText(part).width
        caret = { x, y }
      }
    })
    if (typing && caret && Math.floor(performance.now() / 450) % 2 === 0) {
      ctx.fillStyle = '#E8DFD9'
      ctx.fillRect(caret.x + 4, caret.y - 20, 4, 40)
    }
    ctx.fillStyle = 'rgba(232,223,217,.08)'
    ctx.fillRect(0, h - 64, w, 64)
    ctx.font = '500 22px "DM Mono", ui-monospace, monospace'
    ctx.fillStyle = '#a99a9d'
    ctx.fillText('Python', 44, h - 32)
    if (p > 0.68) {
      ctx.fillStyle = '#8fd0a5'
      ctx.beginPath(); ctx.arc(w - 232, h - 32, 7, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#E8DFD9'
      ctx.fillText('Running agent', w - 214, h - 32)
    }
    ctx.restore()
  }

  // Agent workflow
  if (agent > 0) {
    ctx.save()
    ctx.globalAlpha = boot * agent
    const g = ctx.createRadialGradient(w * 0.6, h * 0.3, 0, w * 0.6, h * 0.3, w * 0.7)
    g.addColorStop(0, '#55414e'); g.addColorStop(0.58, '#2d242e'); g.addColorStop(1, '#241C23')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#8fd0a5'
    ctx.beginPath(); ctx.arc(74, 82, 9, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#cdbfc2'
    ctx.font = '600 28px Manrope, sans-serif'
    ctx.fillText('AI agent workflow', 98, 83)
    ctx.fillStyle = '#F8F5F2'
    ctx.font = 'italic 400 92px Newsreader, Georgia, serif'
    ctx.fillText('From intent to action.', 64, 230)

    const nodes = [['Input', 'User request'], ['Reason', 'AI agent'], ['Act', 'Safe tools']]
    const active = Math.min(2, Math.floor(smooth(p, 0.74, 0.8) * 3))
    const nw = 280
    const gap = (w - 128 - nw * 3) / 2
    nodes.forEach(([small, big], i) => {
      const x = 64 + i * (nw + gap)
      const y = 340
      const on = i <= active
      ctx.fillStyle = on ? 'rgba(232,223,217,.16)' : 'rgba(248,245,242,.05)'
      ctx.strokeStyle = on ? 'rgba(232,223,217,.65)' : 'rgba(232,223,217,.2)'
      ctx.lineWidth = 2
      ctx.beginPath(); ctx.roundRect(x, y, nw, 130, 20); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#a99a9d'; ctx.font = '500 22px Manrope, sans-serif'; ctx.fillText(small, x + 26, y + 40)
      ctx.fillStyle = '#F8F5F2'; ctx.font = '600 32px Manrope, sans-serif'; ctx.fillText(big, x + 26, y + 88)
      if (i < 2) { ctx.fillStyle = 'rgba(232,223,217,.45)'; ctx.fillRect(x + nw + 14, y + 64, gap - 28, 2) }
    })
    ctx.fillStyle = '#a99a9d'
    ctx.font = '500 24px Manrope, sans-serif'
    ctx.fillText('Context, plan, validate. Illustrative demo.', 64, h - 80)
    ctx.restore()
  }
  ctx.globalAlpha = 1
}

function useScreenTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1152
    canvas.height = 720
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    return { canvas, ctx: canvas.getContext('2d'), texture }
  }, [])
}

function Keyboard() {
  const ref = useRef()
  const keys = useMemo(() => {
    // Full-width 12-inch layout: a short function row, then five rows, edge to edge.
    const rows = [
      { h: 0.075, units: Array(14).fill(1) },
      { h: 0.14, units: [1, ...Array(12).fill(1), 1.5] },
      { h: 0.14, units: [1.5, ...Array(12).fill(1), 1] },
      { h: 0.14, units: [1.8, ...Array(11).fill(1), 1.7] },
      { h: 0.14, units: [2.3, ...Array(10).fill(1), 2.2] },
      { h: 0.14, units: [1, 1, 1, 1.25, 5.2, 1.25, 1, 2.05] },
    ]
    const width = 2.46
    const gap = 0.022
    const list = []
    let z = -0.86
    rows.forEach((row) => {
      const total = row.units.reduce((s, u) => s + u, 0)
      const unit = (width - gap * (row.units.length - 1)) / total
      let x = -width / 2
      row.units.forEach((u) => {
        const kw = u * unit
        list.push({ x: x + kw / 2, z: z + row.h / 2, w: kw, d: row.h })
        x += kw + gap
      })
      z += row.h + gap
    })
    return list
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    keys.forEach((k, i) => {
      m.compose(new THREE.Vector3(k.x, BASE_T + 0.004, k.z), new THREE.Quaternion(), new THREE.Vector3(k.w, 1, k.d))
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [keys])
  return <instancedMesh ref={ref} args={[null, null, keys.length]} castShadow>
    <boxGeometry args={[1, 0.008, 1]} />
    <meshStandardMaterial color={KEY} roughness={0.55} metalness={0.1} />
  </instancedMesh>
}

function MacBook({ progress }) {
  const group = useRef()
  const lid = useRef()
  const screen = useScreenTexture()
  const lastDraw = useRef(-1)
  const rose = useMemo(() => new THREE.MeshPhysicalMaterial({ color: ROSE, metalness: 0.85, roughness: 0.34, clearcoat: 0.25, clearcoatRoughness: 0.4 }), [])
  const { camera, size } = useThree()
  const state = useRef({ p: 0 })

  useFrame((_, delta) => {
    const s = state.current
    s.p = THREE.MathUtils.damp(s.p, progress.value, 6, delta)
    const p = s.p
    const portrait = size.width / size.height < 0.9
    const t = performance.now() / 1000

    // Placement: on the right beside the copy, then centred.
    const travel = smooth(p, 0.05, 0.38)
    const startX = portrait ? 0 : 2.0
    const startY = portrait ? -3.1 : -0.15
    group.current.position.set(mix(startX, 0, travel), mix(startY, 0, travel), 0)

    // Orbit: most of a turn while it opens, then face the viewer.
    const orbit = smooth(p, 0.05, 0.44)
    const idle = (1 - smooth(p, 0, 0.08)) * Math.sin(t * 0.6) * 0.08
    group.current.rotation.y = mix(-0.55 - Math.PI * 1.5, 0, orbit) + idle
    group.current.rotation.x = mix(0.18, 0, smooth(p, 0.05, 0.4))

    // Hinge: closed, open, then upright for the push in.
    const open = smooth(p, 0.18, 0.42)
    const upright = smooth(p, 0.8, 0.88)
    lid.current.rotation.x = mix(mix(0, OPEN, open), UPRIGHT, upright)

    // Camera: a three-quarter view that becomes frontal, then pushes into the screen.
    const fit = portrait ? 1.9 : 1
    const push = smooth(p, 0.82, 1)
    const screenY = BASE_T + D / 2
    const screenZ = -D / 2 + LID_T
    const cx = 0
    const cy = mix(mix(2.3, 1.25, smooth(p, 0.1, 0.45)), screenY, push)
    const cz = mix(mix(8.8, 6.6, smooth(p, 0.1, 0.45)) * fit, screenZ + 2.5, push)
    camera.position.set(cx, cy, cz)
    camera.lookAt(0, mix(0.55, screenY, push), mix(0, screenZ, push))

    // Repaint the screen only when it changes (or for the blinking caret while typing).
    const key = Math.round(p * 2000)
    const typing = p > 0.46 && p < 0.72
    if (key !== lastDraw.current || typing) {
      lastDraw.current = key
      drawScreen(screen.ctx, screen.canvas.width, screen.canvas.height, p)
      screen.texture.needsUpdate = true
    }
  })

  const lidY = LID_T / 2
  return <group ref={group}>
    {/* Base */}
    <RoundedBox args={[W, BASE_T, D]} radius={0.03} smoothness={4} position={[0, BASE_T / 2, 0]} material={rose} castShadow receiveShadow />
    <mesh position={[0, BASE_T + 0.001, -0.43]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.52, 0.86]} />
      <meshStandardMaterial color="#c9a69b" metalness={0.6} roughness={0.5} />
    </mesh>
    <Keyboard />
    <RoundedBox args={[1.16, 0.004, 0.66]} radius={0.002} smoothness={2} position={[0, BASE_T + 0.001, 0.52]}>
      <meshPhysicalMaterial color="#e9cdc3" metalness={0.5} roughness={0.22} clearcoat={0.6} />
    </RoundedBox>

    {/* Lid, hinged at the back edge of the base */}
    <group position={[0, BASE_T, -D / 2]}>
      <group ref={lid}>
        <RoundedBox args={[W, LID_T, D]} radius={0.016} smoothness={4} position={[0, lidY + 0.003, D / 2]} material={rose} castShadow />
        {/* Glass and display on the inside face */}
        <mesh position={[0, 0.0015, D / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W - 0.06, D - 0.06]} />
          <meshPhysicalMaterial color="#0b0809" roughness={0.08} metalness={0.2} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.001, D / 2 + 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.61, 1.63]} />
          <meshBasicMaterial map={screen.texture} toneMapped={false} />
        </mesh>
      </group>
    </group>
  </group>
}

function Scene({ progress }) {
  return <>
    <ambientLight intensity={0.35} />
    <directionalLight position={[3, 6, 4]} intensity={1.4} castShadow />
    <Environment resolution={256}>
      <Lightformer intensity={2.2} position={[0, 5, -6]} scale={[12, 4, 1]} color="#fff4ef" />
      <Lightformer intensity={1.4} position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} color="#f7e3dc" />
      <Lightformer intensity={1.1} position={[6, 1, 3]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} color="#E8DFD9" />
      <Lightformer intensity={0.6} position={[0, -4, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} color="#A88F92" />
    </Environment>
    <MacBook progress={progress} />
    <ContactShadows position={[0, -0.01, 0]} opacity={0.32} scale={10} blur={2.6} far={3} color="#46343D" />
  </>
}

/** The hero's 3D laptop. Renders only while the hero is on screen. */
export default function Laptop3D() {
  const wrap = useRef(null)
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(wrap.current)
    return () => observer.disconnect()
  }, [])
  return <div className="laptop-3d" ref={wrap} aria-hidden="true">
    <Canvas frameloop={visible ? 'always' : 'never'} dpr={[1, 2]} camera={{ fov: 30, position: [0, 2.3, 7.4], near: 0.05, far: 60 }} gl={{ antialias: true, alpha: true }} shadows>
      <Scene progress={heroProgress} />
    </Canvas>
  </div>
}
