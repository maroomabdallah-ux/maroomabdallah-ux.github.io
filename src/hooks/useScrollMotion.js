import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { heroProgress } from './heroProgress'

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
 * The hero is pinned while the 3D laptop plays its scene (see Laptop3D.jsx).
 * Here we only pin, publish the scroll progress, fade the copy out and,
 * at the very end, fade the page to espresso as the camera enters the screen.
 */
function heroScene(end) {
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.hero', start: 'top top', end, pin: true, scrub: true, anticipatePin: 1,
      onUpdate: (self) => { heroProgress.value = self.progress },
      onRefresh: (self) => { heroProgress.value = self.progress },
    },
  })
    .to('.hero-copy', { autoAlpha: 0, y: -40, duration: 0.1 }, 0.02)
    .to('.hero-hint', { autoAlpha: 0, duration: 0.04 }, 0)
    .to('.hero-shade', { opacity: 1, duration: 0.06 }, 0.94)
    .set({}, {}, 1)
}

/**
 * The page's motion, in story order:
 * 1. A short intro as the headline rises into place.
 * 2. Hero: the 3D laptop orbits and opens, the agent is written on its screen,
 *    then the camera pushes into the screen, which is where the work section begins.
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

      const mm = gsap.matchMedia()

      mm.add('(max-width: 899px)', () => {
        heroScene('+=300%')
      })

      mm.add('(min-width: 900px)', () => {
        heroScene('+=360%')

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
