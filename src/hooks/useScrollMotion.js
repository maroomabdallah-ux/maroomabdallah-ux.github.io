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
  light: { '--bg': '#E8EAE4', '--fg': '#131A2A', '--muted': '#596274', '--line': 'rgba(19,26,42,.16)', '--accent': '#2E3FE0', '--surface': '#F6F7F3' },
  dark: { '--bg': '#131A2A', '--fg': '#ECEEE8', '--muted': '#9CA4B5', '--line': 'rgba(236,238,232,.16)', '--accent': '#9AA6FF', '--surface': '#1C2438' },
}

/**
 * The page's motion, in story order:
 * 1. A short intro as the headline rises into place.
 * 2. Hero: the CareerPilot screen grows from a window into the whole viewport,
 *    then fades to ink, which is where the work section begins.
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
        .from('.hero-title .line > span', { yPercent: 115, duration: 1.3, stagger: 0.09 }, 0.15)
        .from('.hero-top > *, .hero-foot > *', { autoAlpha: 0, y: 18, duration: 1, stagger: 0.08 }, 0.55)
        .from('.hero-stage-inner', { autoAlpha: 0, scale: 1.12, duration: 1.6 }, 0.35)

      const mm = gsap.matchMedia()

      mm.add('(min-width: 900px)', () => {
        // Hero: pinned for a little over one screen of scrolling.
        gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=140%', pin: true, scrub: 0.6, anticipatePin: 1 },
        })
          .fromTo('.hero-stage', { top: '38%', left: '57%', width: '37%', height: '44%', borderRadius: 18 }, { top: '0%', left: '0%', width: '100%', height: '100%', borderRadius: 0, duration: 1 }, 0)
          .fromTo('.hero-stage img', { scale: 1.08 }, { scale: 1, duration: 1 }, 0)
          .to('.hero-title .line', { yPercent: -60, autoAlpha: 0, stagger: 0.05, duration: 0.45 }, 0)
          .to('.hero-top, .hero-foot', { autoAlpha: 0, duration: 0.3 }, 0)
          .to('.hero-stage-shade', { opacity: 1, duration: 0.35 }, 0.85)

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
        trigger: section, start: 'top 55%', end: 'bottom 55%',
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
