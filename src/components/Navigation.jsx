import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { scrollToId } from '../hooks/useScrollMotion'

const items = [['Work', 'projects'], ['Skills', 'skills'], ['Experience', 'experience'], ['Contact', 'contact']]

export function Navigation() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.isIntersecting && setActive(entry.target.id))
    }, { rootMargin: '-45% 0px -50% 0px' })
    ;['home', ...items.map(([, id]) => id)].forEach((id) => { const section = document.getElementById(id); if (section) observer.observe(section) })
    return () => observer.disconnect()
  }, [])

  useEffect(() => { document.body.classList.toggle('menu-is-open', open); return () => document.body.classList.remove('menu-is-open') }, [open])
  const go = (id) => { setOpen(false); scrollToId(id) }

  return <header className={`nav ${open ? 'is-open' : ''}`}>
    <nav className="container nav-inner" aria-label="Primary navigation">
      <button className="brand" onClick={() => go('home')} aria-label="Back to the top">maroom</button>
      <div className="nav-links">{items.map(([label, id]) => <button className={active === id ? 'is-active' : ''} aria-current={active === id ? 'true' : undefined} key={id} onClick={() => go(id)}>{label}</button>)}</div>
      <button className="menu-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-navigation" aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X /> : <Menu />}</button>
    </nav>
    <div className="mobile-nav" id="mobile-navigation" hidden={!open}>
      <div className="container">{items.map(([label, id]) => <button key={id} onClick={() => go(id)}>{label}</button>)}</div>
    </div>
  </header>
}
