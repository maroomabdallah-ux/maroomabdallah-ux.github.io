import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Download, MapPin } from 'lucide-react'
import { Navigation } from './components/Navigation'
import { CaseStudy } from './components/CaseStudy'
import { BuildLaptop } from './components/BuildLaptop'
import { heroProgress } from './hooks/heroProgress'
import { GithubIcon, LinkedinIcon } from './components/SocialIcons'
import { experience, profile, projects, skills } from './data/portfolio'
import { useScrollMotion } from './hooks/useScrollMotion'
import './styles.css'

const Laptop3D = lazy(() => import('./components/Laptop3D'))

const hasWebGL = (() => {
  try { const canvas = document.createElement('canvas'); return !!(canvas.getContext('webgl2') || canvas.getContext('webgl')) } catch { return false }
})()

// With reduced motion there is no scroll scene: show the laptop open with the code written.
if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) heroProgress.value = 0.69

/** If the 3D scene fails for any reason, the illustrated laptop takes its place. */
class LaptopBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <BuildLaptop /> : this.props.children }
}

function HeroLaptop() {
  if (!hasWebGL) return <BuildLaptop />
  return <LaptopBoundary><Suspense fallback={null}><Laptop3D /></Suspense></LaptopBoundary>
}

const roles = ['AI Engineer', 'Full-Stack Web Developer', 'Backend Developer']

const approach = 'Good AI products are mostly good engineering. I give agents explicit tools instead of open database access, keep permissions in the service layer where they cannot be talked around, and design integrations so a data provider can change without rewriting the product.'

function Hero() {
  return <section className="hero" id="home" data-theme="light">
    <div className="hero-pin">
      <div className="container hero-copy">
        <ul className="hero-roles" aria-label="Roles">{roles.map((role) => <li key={role}>{role}</li>)}</ul>
        <h1 className="hero-title" aria-label="Turning ideas into intelligent experiences.">
          <span className="line" aria-hidden="true"><span>Turning ideas into</span></span>
          <span className="line" aria-hidden="true"><span><em>intelligent experiences.</em></span></span>
        </h1>
        <p className="hero-intro">I’m Maroom Abdalla. I build AI-powered systems, reliable backends, and thoughtful web experiences.</p>
        <div className="hero-actions">
          <a className="button button-solid" href="#projects" data-scroll-to="projects">Explore my work <ArrowDownRight /></a>
          <a className="button button-line" href={profile.cv} target="_blank" rel="noreferrer"><Download /> Download CV</a>
        </div>
      </div>
      <HeroLaptop />
      <p className="hero-hint" aria-hidden="true"><i />Scroll to open the laptop</p>
      <div className="hero-shade" aria-hidden="true" />
    </div>
  </section>
}

const cardTones = ['custard', 'olive', 'paper', 'cream']

function Work({ onOpen }) {
  return <section className="work" id="projects" data-theme="dark">
    <div className="container">
      <header className="work-head">
        <h2>Selected work</h2>
        <p>Four products I designed and built end to end. Open any of them for the full case study and screenshots.</p>
      </header>
      <div className="work-stack">
        {projects.map((project, index) => <article className={`work-card tone-${cardTones[index % cardTones.length]}`} style={{ '--i': index }} key={project.slug}>
          <div className="work-card-inner">
            <div className="work-card-copy">
              <p className="work-card-count">{project.number} of {String(projects.length).padStart(2, '0')}</p>
              <p className="work-kind">{project.subtitle}</p>
              <h3>{project.title}</h3>
              <p className="work-desc">{project.description}</p>
              <ul className="tag-list">{project.technologies.map((technology) => <li key={technology}>{technology}</li>)}</ul>
              <button type="button" className="button button-solid" onClick={() => onOpen(project)}>Read the case study <ArrowUpRight /></button>
            </div>
            <button type="button" className="work-shot" onClick={() => onOpen(project)} aria-label={`Open the ${project.title} case study`}>
              <span className="work-shot-bar" aria-hidden="true"><i /><i /><i /></span>
              <span className="work-shot-view"><img src={project.coverImage} alt={project.imageAlt} loading="lazy" /></span>
            </button>
            <span className="work-card-dim" aria-hidden="true" />
          </div>
        </article>)}
      </div>
    </div>
  </section>
}

function Approach() {
  return <section className="approach" data-theme="light" aria-labelledby="approach-title">
    <div className="container">
      <h2 id="approach-title" className="small-heading">How I work</h2>
      <p className="approach-text" aria-label={approach}>{approach.split(' ').map((word, index) => <span aria-hidden="true" key={index}>{word} </span>)}</p>
    </div>
  </section>
}

function Skills() {
  const [active, setActive] = useState(0)
  const sectionRef = useRef(null)
  const group = skills[active]
  const allTools = skills.flatMap((item) => item.items)

  useEffect(() => {
    const section = sectionRef.current
    const onActive = (event) => setActive(event.detail)
    section?.addEventListener('skills:active', onActive)
    return () => section?.removeEventListener('skills:active', onActive)
  }, [])

  // While the stage is pinned, scroll picks the group; a click jumps the scroll there.
  const choose = (index) => {
    const pinned = sectionRef.current?.dataset.pinned === 'true'
    if (pinned) sectionRef.current.dispatchEvent(new CustomEvent('skills:goto', { detail: index }))
    else setActive(index)
  }

  return <section className="skills" id="skills" data-theme="light" ref={sectionRef}>
    <div className="skills-stage">
      <div className="container skills-inner">
        <header className="skills-head">
          <h2>Tools I work with</h2>
          <p>Four toolkits, one way of working: {allTools.length} tools I use to take an idea from prompt to production.</p>
        </header>
        <div className="skills-board">
          <ol className="skills-index" role="tablist" aria-label="Skill groups">
            {skills.map((item, index) => <li key={item.title}>
              <button type="button" role="tab" aria-selected={index === active} className={index === active ? 'is-active' : ''} onClick={() => choose(index)}>
                <span className="skills-num">0{index + 1}</span>
                <span className="skills-name">{item.title}</span>
                <span className="skills-count">{String(item.items.length).padStart(2, '0')} tools</span>
                <i className="skills-bar" aria-hidden="true" />
              </button>
            </li>)}
          </ol>
          <div className="skills-panel" role="tabpanel" aria-label={group.title}>
            <span className="skills-ghost" aria-hidden="true">0{active + 1}</span>
            <div className="skills-panel-top">
              <span className="skills-panel-label">0{active + 1} / 04 · {group.title}</span>
              <p className="skills-panel-desc" key={`d-${active}`}>{group.description}</p>
            </div>
            <ul className="skills-chips" key={`c-${active}`}>
              {group.items.map((item, index) => <li key={item} style={{ '--n': index }}>{item}</li>)}
            </ul>
            <div className="skills-dots" aria-hidden="true">{skills.map((item, index) => <i key={item.title} className={index === active ? 'is-active' : ''} />)}</div>
          </div>
        </div>
      </div>
    </div>
    <div className="skills-marquee" aria-hidden="true">
      <div className="skills-marquee-track">
        {[0, 1].map((copy) => <span key={copy}>{allTools.map((tool) => <em key={tool}>{tool}<b>✦</b></em>)}</span>)}
      </div>
    </div>
  </section>
}

function Experience() {
  return <section className="experience" id="experience" data-theme="light">
    <div className="container">
      <header className="section-head"><h2>Experience</h2><p>Full-stack, AI, and backend roles, most recent first.</p></header>
      <ol className="timeline">
        <span className="timeline-line" aria-hidden="true"><i /></span>
        {experience.map((item) => <li className="timeline-entry" key={item.company}>
          <div className="timeline-when"><time>{item.period}</time>{item.status && <b>{item.status}</b>}</div>
          <div className="timeline-what">
            <h3>{item.role}</h3>
            <p className="timeline-company">{item.company}</p>
            <p>{item.summary}</p>
            <ul className="tag-list">{item.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
          </div>
        </li>)}
      </ol>
      <div className="education" id="education">
        <h3 className="small-heading">Education</h3>
        <div className="education-body">
          <p className="education-degree">BSc Computer Science, 2026</p>
          <p>The World Islamic Sciences and Education University (WISE)</p>
          <dl>
            <div><dt>GPA</dt><dd>89%</dd></div>
            <div><dt>Cohort rank</dt><dd>2nd in computer science</dd></div>
            <div><dt>Instruction</dt><dd>English</dd></div>
          </dl>
        </div>
      </div>
    </div>
  </section>
}

function Contact() {
  const submit = (event) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(`Portfolio message from ${data.get('name')}`)}&body=${encodeURIComponent(`${data.get('message')}\n\nFrom: ${data.get('name')} (${data.get('email')})`)}`
  }
  return <section className="contact" id="contact" data-theme="dark">
    <div className="container">
      <h2 className="contact-title">Have a role or a product in mind? Let’s talk.</h2>
      <div className="contact-grid">
        <div className="contact-details">
          <p className="availability"><i />Available for the right opportunity</p>
          <a className="contact-email" href={`mailto:${profile.email}`}>{profile.email}</a>
          <div className="contact-links">
            <span><MapPin />Amman, Jordan</span>
            <a href={profile.github} target="_blank" rel="noreferrer"><GithubIcon />GitHub</a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer"><LinkedinIcon />LinkedIn</a>
            <a href={profile.cv} target="_blank" rel="noreferrer"><Download />CV</a>
          </div>
        </div>
        <form className="contact-form" onSubmit={submit}>
          <label>Name<input required name="name" autoComplete="name" /></label>
          <label>Email<input required type="email" name="email" autoComplete="email" /></label>
          <label>Message<textarea required name="message" rows="4" /></label>
          <button className="button button-solid" type="submit">Write the email</button>
          <p className="form-note">Opens your email app with the message filled in. Nothing is stored here.</p>
        </form>
      </div>
    </div>
    <footer className="container footer">
      <p>© {new Date().getFullYear()} Maroom Abdalla</p>
      <a href="#home" data-scroll-to="home">Back to top</a>
    </footer>
  </section>
}

function App() {
  const [activeProject, setActiveProject] = useState(null)
  const rootRef = useRef(null)
  useScrollMotion(rootRef)
  return <div className="site" ref={rootRef}>
    <a className="skip-link" href="#projects">Skip to selected work</a>
    <div className="scroll-progress" aria-hidden="true"><i /></div>
    <Navigation />
    <main><Hero /><Work onOpen={setActiveProject} /><Approach /><Skills /><Experience /><Contact /></main>
    {activeProject && <CaseStudy project={activeProject} onClose={() => setActiveProject(null)} />}
  </div>
}

export default App
