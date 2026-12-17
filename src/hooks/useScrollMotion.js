import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

let lenis = null

/** Scroll to a section, through smooth scrolling when it is running. */
export function scrollToId(id) {
  const target = document.getElementById(id)
  if (!target) return
  if (lenis) lenis.scrollTo(target, { duration: 1.4 })
  else target.scrollIntoView({ behavior: 'smooth' })
}

/** Pause page scrolling while a dialog is open. */
export function setScrollLocked(locked) {
  if (lenis) locked ? lenis.stop() : lenis.start()
}

const themes = {
  light: { '--bg': '#F8F5F2', '--fg': '#241C23', '--muted': '#75676E', '--line': 'rgba(70,52,61,.17)', '--accent': '#46343D', '--surface': '#EFE8E3' },
  dark: { '--bg': '#241C23', '--fg': '#F8F5F2', '--muted': '#B6A3A6', '--line': 'rgba(248,245,242,.16)', '--accent': '#E8DFD9', '--surface': '#2F252E' },
}

/**
 * The hero scene, scrubbed by scroll while the hero is pinned:
 * the closed laptop moves to the centre and its lid opens, the screen wakes,
 * the agent code types itself line by line, the agent workflow runs,
 * then the camera pushes into the screen and the page fades into the work section.
 */
function heroScene(root, { start, center, end }) {
  const scene = root.querySelector('.lt-scene')
  const lines = gsap.utils.toArray('.lt-line .lt-text', root)
  const zoom = () => {
    const w = scene.offsetWidth
    return Math.max(window.innerWidth / w, window.innerHeight / (w * 0.625)) * 1.08
  }
  gsap.set(scene, { ...start })
  gsap.set(lines, { clipPath: 'inset(0% 100% 0% 0%)' })
  gsap.set('.lt-boot', { opacity: 1 })
  gsap.set('.lt-run', { autoAlpha: 0 })

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.hero', start: 'top top', end: end, pin: true, scrub: 0.7, anticipatePin: 1, invalidateOnRefresh: true },
  })
  tl.to('.hero-copy', { autoAlpha: 0, y: -40, duration: 0.12 }, 0.02)
    .to('.hero-hint', { autoAlpha: 0, duration: 0.05 }, 0)
    .fromTo(scene, { ...start }, { ...center, duration: 0.24, ease: 'power1.inOut', immediateRender: false }, 0.02)
    .fromTo('.lt-boot', { opacity: 1 }, { opacity: 0, duration: 0.06, immediateRender: false }, 0.25)

  // Typing: each line is revealed in character steps, one after another.
  const typeStart = 0.31
  const typeSpan = 0.3
  lines.forEach((line, index) => {
    const at = typeStart + (typeSpan / lines.length) * index
    tl.set(line, { '--caret': 1 }, at)
      .fromTo(line, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: typeSpan / lines.length, ease: `steps(${line.textContent.length})`, immediateRender: false }, at)
    if (index < lines.length - 1) tl.set(line, { '--caret': 0 }, at + typeSpan / lines.length)
  })
  tl.fromTo('.lt-run', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03, immediateRender: false }, typeStart + typeSpan + 0.01)
    .to('.lt-editor', { autoAlpha: 0, duration: 0.06 }, 0.66)
    .fromTo('.lt-agent', { autoAlpha: 0, scale: 1.04 }, { autoAlpha: 1, scale: 1, duration: 0.06 }, 0.66)
    .fromTo('.lt-agent-title, .lt-node, .lt-flow > i', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, stagger: 0.012, duration: 0.04 }, 0.68)
    .to('.lt-node:nth-child(3)', { backgroundColor: 'rgba(232,223,217,.16)', borderColor: 'rgba(232,223,217,.6)', duration: 0.03 }, 0.76)

  // Push into the screen.
  tl.fromTo(scene, { ...center }, { left: '50%', top: '50%', scale: zoom, duration: 0.17, ease: 'power2.in', immediateRender: false }, 0.82)
    .to('.hero-shade', { opacity: 1, duration: 0.07 }, 0.93)
  // Camera angle and hinge are derived from the timeline's own (smoothed) time,
  // so they are always correct in both scroll directions.
  const inOut = gsap.parseEase('power2.inOut')
  const span = (time, from, to) => inOut(gsap.utils.clamp(0, 1, (time - from) / (to - from)))
  const pose = () => {
    const time = tl.time()
    const flatten = span(time, 0.8, 0.9)
    scene.style.setProperty('--tilt', `${-34 + 24 * span(time, 0.04, 0.28) + 10 * flatten}deg`)
    scene.style.setProperty('--lid', `${-90 + 96 * span(time, 0.06, 0.28) - 6 * flatten}deg`)
  }
  tl.eventCallback('onUpdate', pose)
  pose()
  return tl
}

/**
 * The page's motion, in story order:
 * 1. A short intro as the headline rises into place.
 * 2. Hero: the laptop opens, the agent is written on its screen, then the
 *    camera pushes into the screen, which is where the work section begins.
 * 3. Work: on wide screens the four projects move sideways as you scroll.
 * 4. The page colour follows each section, so light and dark sections blend.
 * Everything is scrubbed to the scroll position, so it plays backwards too.
 */
export function useScrollMotion(rootRef) {
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    root.classList.add('has-motion')

    const fine = window.matchMedia('(pointer: fine)').matches
    let tick
    if (fine) {
      lenis = new Lenis({ lerp: 0.1 })
      lenis.on('scroll', ScrollTrigger.update)
      tick = (time) => lenis.raf(time * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
    }

    const onAnchor = (event) => {
      const link = event.target.closest('[data-scroll-to]')
      if (!link) return
      event.preventDefault()
      scrollToId(link.dataset.scrollTo)
    }
    root.addEventListener('click', onAnchor)

    const context = gsap.context(() => {
      gsap.set(root, themes.light)

      gsap.timeline({ defaults: { ease: 'expo.out' } })
        .from('.hero-title .line > span', { yPercent: 115, duration: 1.3, stagger: 0.1 }, 0.15)
        .from('.hero-roles li, .hero-intro, .hero-actions > *', { autoAlpha: 0, y: 16, duration: 1, stagger: 0.06 }, 0.45)
        .from('.lt-rig', { autoAlpha: 0, y: 40, duration: 1.6 }, 0.3)

      const mm = gsap.matchMedia()

      mm.add('(max-width: 899px)', () => {
        heroScene(root, {
          start: { left: '50%', top: '72%', scale: 1 },
          center: { top: '40%', scale: 1 },
          end: '+=260%',
        })
      })

      mm.add('(min-width: 900px)', () => {
        heroScene(root, {
          start: { left: '73%', top: '40%', scale: 0.95 },
          center: { left: '50%', top: '38%', scale: 1.15 },
          end: '+=320%',
        })

        // Work: a sideways track driven by vertical scroll.
        const track = root.querySelector('.work-track')
        const panels = gsap.utils.toArray('.work-panel', root)
        const count = root.querySelector('.work-count-current')
        const distance = () => Math.max(0, track.scrollWidth - window.innerWidth)
        const sideways = gsap.to(track, {
          x: () => -distance(), ease: 'none',
          scrollTrigger: {
            trigger: '.work', start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true,
            onUpdate: (self) => { count.textContent = String(Math.min(panels.length, Math.round(self.progress * (panels.length - 1)) + 1)) },
          },
        })
        gsap.fromTo('.work-bar i', { scaleX: 1 / panels.length }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.work', start: 'top top', end: () => `+=${distance()}`, scrub: 0.8, invalidateOnRefresh: true } })
        panels.forEach((panel) => {
          gsap.fromTo(panel.querySelector('.work-media img'), { xPercent: -5 }, { xPercent: 5, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: sideways, start: 'left right', end: 'right left', scrub: true } })
          gsap.fromTo(panel.querySelector('.work-copy'), { autoAlpha: 0.2, x: 80 }, { autoAlpha: 1, x: 0, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: sideways, start: 'left 85%', end: 'left 25%', scrub: true } })
        })
      })

      mm.add('(max-width: 899px)', () => {
        gsap.utils.toArray('.work-media img', root).forEach((image) => {
          gsap.fromTo(image, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: image, start: 'top bottom', end: 'center center', scrub: true } })
        })
      })

      // The approach statement lights up word by word as it is read.
      gsap.fromTo('.approach-text span', { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.approach-text', start: 'top 78%', end: 'bottom 45%', scrub: true } })

      gsap.fromTo('.timeline-line i', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 65%', end: 'bottom 60%', scrub: true } })
      gsap.utils.toArray('.timeline-entry', root).forEach((entry) => ScrollTrigger.create({ trigger: entry, start: 'top 65%', end: 'bottom 35%', toggleClass: 'is-active' }))

      gsap.fromTo('.contact-title', { yPercent: 30, autoAlpha: 0.2 }, { yPercent: 0, autoAlpha: 1, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top 85%', end: 'top 35%', scrub: true } })

      // Page colour follows the section in the middle of the screen.
      gsap.utils.toArray('[data-theme]', root).forEach((section) => ScrollTrigger.create({
        trigger: section, start: section.classList.contains('work') ? 'top bottom' : 'top 55%', end: section.classList.contains('hero') ? 'bottom bottom' : 'bottom 55%',
        onToggle: (self) => self.isActive && gsap.to(root, { ...themes[section.dataset.theme], duration: 0.8, ease: 'power2.out', overwrite: 'auto' }),
      }))

      gsap.fromTo('.scroll-progress i', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } })

      const nav = document.querySelector('.nav')
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => nav?.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 240 && !nav.classList.contains('is-open')) })
    }, root)

    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh, { once: true })
    document.fonts?.ready.then(refresh)

    return () => {
      window.removeEventListener('load', refresh)
      root.removeEventListener('click', onAnchor)
      context.revert()
      root.classList.remove('has-motion')
      if (tick) gsap.ticker.remove(tick)
      lenis?.destroy()
      lenis = null
    }
  }, [rootRef])
}
