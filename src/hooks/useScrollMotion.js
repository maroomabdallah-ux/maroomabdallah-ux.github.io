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
      onUpdate: (self) => {
        heroProgress.value = self.progress
        const p = self.progress
        const step = p > 0.12 && p < 0.42 ? 1 : p > 0.47 && p < 0.69 ? 2 : p > 0.71 && p < 0.83 ? 3 : 0
        const hero = document.querySelector('.hero')
        if (hero && hero.dataset.step !== String(step)) hero.dataset.step = step
      },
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
      })

      // Work: sticky cards stack on top of each other. As the next card rises,
      // the one beneath settles back (smaller, dimmer) so the pile reads as depth.
      const cards = gsap.utils.toArray('.work-card', root)
      cards.forEach((card, index) => {
        const next = cards[index + 1]
        if (next) {
          gsap.to(card.querySelector('.work-card-inner'), {
            scale: 0.9 + index * 0.012, ease: 'none',
            scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true },
          })
          gsap.to(card.querySelector('.work-card-dim'), { opacity: 0.55, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true } })
        }
        gsap.fromTo(card.querySelector('.work-shot img'), { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } })
        gsap.fromTo(card.querySelectorAll('.work-card-copy > *'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 70%', toggleActions: 'play none none reverse' } })
      })

      // Skills: on wide screens the board pins and scrolling steps through the four groups.
      mm.add('(min-width: 900px)', () => {
        const section = root.querySelector('.skills')
        if (!section) return undefined
        const count = section.querySelectorAll('.skills-index li').length
        let current = 0
        const trigger = ScrollTrigger.create({
          trigger: '.skills-stage', start: 'top top', end: () => `+=${window.innerHeight * 0.7 * (count - 1)}`, pin: true, scrub: true,
          onUpdate: (self) => {
            section.style.setProperty('--skills-progress', self.progress.toFixed(4))
            const index = Math.min(count - 1, Math.floor(self.progress * count * 0.999))
            if (index !== current) { current = index; section.dispatchEvent(new CustomEvent('skills:active', { detail: index })) }
          },
        })
        const onGoto = (event) => {
          const y = trigger.start + (trigger.end - trigger.start) * ((event.detail + 0.5) / count)
          if (lenis) lenis.scrollTo(y, { duration: 1 })
          else window.scrollTo({ top: y, behavior: 'smooth' })
        }
        section.dataset.pinned = 'true'
        section.addEventListener('skills:goto', onGoto)
        return () => { section.dataset.pinned = 'false'; section.removeEventListener('skills:goto', onGoto) }
      })
      gsap.fromTo('.skills-index li', { autoAlpha: 0, x: -24 }, { autoAlpha: 1, x: 0, stagger: 0.07, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.skills', start: 'top 65%', toggleActions: 'play none none reverse' } })

      // The approach statement lights up word by word as it is read.
      gsap.fromTo('.approach-text span', { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.approach-text', start: 'top 78%', end: 'bottom 45%', scrub: true } })

      gsap.fromTo('.timeline-line i', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 65%', end: 'bottom 60%', scrub: true } })
      gsap.utils.toArray('.timeline-entry', root).forEach((entry) => ScrollTrigger.create({ trigger: entry, start: 'top 65%', end: 'bottom 35%', toggleClass: 'is-active' }))

      // Contact: the invitation rises line by line, then the details and the form follow.
      gsap.fromTo('.contact-title .line > span', { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.contact-title', start: 'top 80%', toggleActions: 'play none none reverse' } })
      gsap.fromTo('.contact-seal', { scale: 0.6, autoAlpha: 0, rotate: -40 }, { scale: 1, autoAlpha: 1, rotate: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.contact-title', start: 'top 70%', toggleActions: 'play none none reverse' } })
      gsap.fromTo('.contact-details > *, .contact-form', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.contact-grid', start: 'top 80%', toggleActions: 'play none none reverse' } })
      gsap.fromTo('.footer-mark', { yPercent: 40 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } })
      gsap.fromTo('.contact-glow', { xPercent: 10, yPercent: -10 }, { xPercent: -20, yPercent: 15, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom bottom', scrub: true } })

      // Page colour follows the section in the middle of the screen. It is worked out from
      // the scroll position every time (not from enter/leave events), so it is always right:
      // scrolling back up, after a refresh, or when the browser restores the scroll.
      const sections = gsap.utils.toArray('[data-theme]', root)
      let currentTheme = 'light'
      const applyTheme = (instant) => {
        const mid = window.innerHeight * 0.55
        let theme = 'light'
        for (const section of sections) {
          const box = (section.parentElement?.classList.contains('pin-spacer') ? section.parentElement : section).getBoundingClientRect()
          // Work turns the page dark as soon as it enters, so the camera push lands in the dark.
          const line = section.classList.contains('work') ? window.innerHeight : mid
          if (box.top <= line && box.bottom > (section.classList.contains('hero') ? window.innerHeight : mid)) theme = section.dataset.theme
        }
        if (theme === currentTheme && !instant) return
        currentTheme = theme
        if (instant) gsap.set(root, themes[theme])
        else gsap.to(root, { ...themes[theme], duration: 0.8, ease: 'power2.out', overwrite: 'auto' })
      }
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: () => applyTheme(false), onRefresh: () => applyTheme(true) })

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
