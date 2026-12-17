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
    0.05–0.44  it travels to centre while orbiting most of a turn; lid opens 0.10–0.32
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

const ROSE = '#EDC6BA'
const CORNER = 0.14
const EDGE = 0.012
const KEY = '#161314'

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

/** A rounded-rectangle outline centred on the origin. */
function roundedRect(w, d, r) {
  const shape = new THREE.Shape()
  const x = -w / 2
  const y = -d / 2
  shape.moveTo(x + r, y)
  shape.lineTo(x + w - r, y)
  shape.quadraticCurveTo(x + w, y, x + w, y + r)
  shape.lineTo(x + w, y + d - r)
  shape.quadraticCurveTo(x + w, y + d, x + w - r, y + d)
  shape.lineTo(x + r, y + d)
  shape.quadraticCurveTo(x, y + d, x, y + d - r)
  shape.lineTo(x, y + r)
  shape.quadraticCurveTo(x, y, x + r, y)
  return shape
}

/**
 * A thin aluminium slab with large rounded corners and softly rounded edges,
 * lying flat: footprint w (x) by d (z), thickness t (y from 0 to t).
 */
function useSlab(w, d, t, r, edge) {
  return useMemo(() => {
    const geometry = new THREE.ExtrudeGeometry(roundedRect(w - edge * 2, d - edge * 2, r - edge), {
      depth: t - edge * 2, bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelSegments: 6, curveSegments: 32,
    })
    geometry.rotateX(-Math.PI / 2)
    geometry.translate(0, edge, 0)
    geometry.computeVertexNormals()
    return geometry
  }, [w, d, t, r, edge])
}

/** The lid logo, drawn once into an alpha mask. */
function useLogoMask() {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 512
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.moveTo(256, 178)
    ctx.bezierCurveTo(226, 160, 122, 140, 106, 250)
    ctx.bezierCurveTo(94, 340, 150, 442, 200, 446)
    ctx.bezierCurveTo(226, 448, 238, 433, 256, 433)
    ctx.bezierCurveTo(274, 433, 288, 448, 312, 446)
    ctx.bezierCurveTo(356, 442, 398, 372, 414, 326)
    ctx.bezierCurveTo(362, 304, 350, 228, 402, 200)
    ctx.bezierCurveTo(380, 166, 336, 152, 300, 166)
    ctx.bezierCurveTo(282, 173, 268, 180, 256, 178)
    ctx.closePath()
    ctx.fill()
    ctx.save()
    ctx.translate(292, 112)
    ctx.rotate(0.72)
    ctx.beginPath()
    ctx.ellipse(0, 0, 26, 58, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    const texture = new THREE.CanvasTexture(canvas)
    texture.anisotropy = 8
    return texture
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
    <meshStandardMaterial color={KEY} roughness={0.62} metalness={0.05} />
  </instancedMesh>
}

function MacBook({ progress }) {
  const group = useRef()
  const lid = useRef()
  const screen = useScreenTexture()
  const lastDraw = useRef(-1)
  // Satin, lightly brushed rose gold; the logo is darker and close to a mirror.
  const rose = useMemo(() => new THREE.MeshPhysicalMaterial({ color: ROSE, metalness: 0.78, roughness: 0.42, sheen: 0.4, sheenColor: new THREE.Color('#fff1ec'), sheenRoughness: 0.5 }), [])
  const logoMask = useLogoMask()
  const baseGeometry = useSlab(W, D, BASE_T, CORNER, EDGE)
  const lidGeometry = useSlab(W, D, LID_T, CORNER, EDGE * 0.8)
  const glassGeometry = useMemo(() => new THREE.ShapeGeometry(roundedRect(W - 0.05, D - 0.05, CORNER - 0.025), 24), [])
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
    const open = smooth(p, 0.1, 0.32)
    const upright = smooth(p, 0.8, 0.88)
    lid.current.rotation.x = mix(mix(0, OPEN, open), UPRIGHT, upright)

    // Camera: a three-quarter view that becomes frontal, then pushes into the screen.
    // On a phone, fill the width: the narrower the screen, the further the camera sits.
    // While it orbits it needs more room, so the camera eases in only once it faces you.
    const fit = portrait ? Math.min(1.9, 0.8 / (size.width / size.height)) * mix(1.18, 1, smooth(p, 0.3, 0.46)) : 1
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

  return <group ref={group}>
    {/* Base: rose gold slab, black keys with rose gaps, trackpad, headphone jack */}
    <mesh geometry={baseGeometry} material={rose} castShadow receiveShadow />
    <Keyboard />
    <RoundedBox args={[1.16, 0.003, 0.68]} radius={0.0015} smoothness={2} position={[0, BASE_T, 0.53]}>
      <meshPhysicalMaterial color="#ecccc2" metalness={0.55} roughness={0.3} clearcoat={0.5} />
    </RoundedBox>
    <mesh position={[W / 2 + 0.001, BASE_T / 2, -0.25]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.018, 0.018, 0.004, 24]} />
      <meshStandardMaterial color="#1a1517" roughness={0.6} />
    </mesh>

    {/* Lid, hinged at the back edge of the base, with a hairline gap */}
    <group position={[0, BASE_T, -D / 2]}>
      <mesh position={[0, 0.006, 0.03]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, W - 0.5, 16]} />
        <meshStandardMaterial color="#2a2326" roughness={0.5} />
      </mesh>
      <group ref={lid}>
        <mesh geometry={lidGeometry} material={rose} position={[0, 0.004, D / 2]} castShadow />
        {/* Logo on the outside of the lid, centred */}
        <mesh position={[0, 0.004 + LID_T + 0.0008, D / 2]} rotation={[-Math.PI / 2, 0, Math.PI]}>
          <planeGeometry args={[0.36, 0.36]} />
          <meshPhysicalMaterial color="#D4A193" metalness={0.8} roughness={0.26} alphaMap={logoMask} transparent alphaTest={0.4} clearcoat={1} />
        </mesh>
        {/* Black glass and the display on the inside face */}
        <mesh geometry={glassGeometry} position={[0, 0.0035, D / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <meshPhysicalMaterial color="#0b0809" roughness={0.08} metalness={0.2} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.003, D / 2 + 0.03]} rotation={[Math.PI / 2, 0, 0]}>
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
      <Lightformer intensity={0.9} position={[0, -4, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} color="#F3E6E1" />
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
