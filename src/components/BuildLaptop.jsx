const code = [
  ['01', 'from agents import Agent, Tool'],
  ['02', 'agent = Agent(tools=[search, analyze])'],
  ['03', 'context = retrieve(user_request)'],
  ['04', 'plan = agent.reason(context)'],
  ['05', 'result = agent.execute(plan)'],
  ['06', 'return validate(result)'],
]

const keyRows = [
  { y: 10, height: 10, widths: Array(14).fill(32), gap: 4 },
  { y: 24, height: 11, widths: Array(14).fill(35), gap: 4 },
  { y: 39, height: 11, widths: Array(13).fill(37), gap: 4 },
  { y: 54, height: 11, widths: [45, 36, 36, 36, 36, 112, 36, 36, 45], gap: 5 },
]

function Keyboard() {
  return <svg className="laptop-keyboard-svg" viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="keyboard-deck" x2="0" y2="1"><stop stopColor="#b9aeb1"/><stop offset="1" stopColor="#d1c8c8"/></linearGradient>
      <linearGradient id="keycap" x2="0" y2="1"><stop stopColor="#474147"/><stop offset="1" stopColor="#28252a"/></linearGradient>
    </defs>
    <path d="M18 4H582L555 72H45Z" fill="url(#keyboard-deck)" stroke="#a99da1" strokeWidth="1.5"/>
    {keyRows.map((row, rowIndex) => {
      const total = row.widths.reduce((sum, width) => sum + width, 0) + row.gap * (row.widths.length - 1)
      let x = (600 - total) / 2
      return row.widths.map((width, keyIndex) => {
        const item = <rect key={`${rowIndex}-${keyIndex}`} x={x} y={row.y} width={width} height={row.height} rx="2" fill="url(#keycap)" stroke="#5b535a" strokeWidth=".8" />
        x += width + row.gap
        return item
      })
    })}
  </svg>
}

/** Illustrative AI-agent workflow, not a live execution or a project screenshot. */
export function BuildLaptop() {
  return <div className="build-laptop" aria-label="Illustration of an AI agent being programmed and executing a workflow">
    <div className="laptop-lid"><div className="laptop-bezel">
      <span className="laptop-camera" aria-hidden="true" />
      <div className="laptop-display">
        <div className="laptop-editor" aria-hidden="true">
          <div className="editor-top"><span className="editor-dots"><i /><i /><i /></span><span>agent.py</span><span>● DESIGNING</span></div>
          <div className="editor-body">{code.map(([number, line], index) => <div className="code-line" key={number} style={{ '--line': index }}><span className="line-number">{number}</span><span className="agent-code-text">{line}</span>{index === 5 && <i className="editor-caret" />}</div>)}</div>
          <div className="editor-status">PYTHON · AGENT WORKFLOW <span>Illustrative demo</span></div>
        </div>
        <div className="laptop-live-preview" aria-hidden="true">
          <div className="agent-preview"><div className="agent-preview-head"><span className="agent-pulse"/> AI AGENT / WORKFLOW <small>CONCEPT DEMO</small></div>
            <div className="agent-preview-title">From intent to action<span>.</span></div>
            <div className="agent-flow"><div className="agent-node"><small>01 / INPUT</small><strong>User request</strong></div><i>→</i><div className="agent-node agent-node-active"><small>02 / REASON</small><strong>AI Agent</strong></div><i>→</i><div className="agent-node"><small>03 / TOOLS</small><strong>Safe actions</strong></div></div>
            <div className="agent-preview-foot"><span>CONTEXT → PLAN → VALIDATE</span><span className="agent-progress"><i/></span></div>
          </div>
        </div>
        <div className="laptop-build-caption" aria-hidden="true">CODE <span>→</span> AGENT</div>
      </div>
    </div></div>
    <div className="laptop-base" aria-hidden="true"><div className="laptop-keyboard"><Keyboard /></div><div className="laptop-trackpad" /></div><div className="laptop-foot" />
    <p className="laptop-undertext"><span>01 / WRITE</span><span>02 / REASON</span><span>03 / EXECUTE</span></p>
  </div>
}
