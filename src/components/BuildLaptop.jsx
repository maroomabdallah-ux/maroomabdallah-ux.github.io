const code = [
  [{ t: 'from ', c: 'kw' }, { t: 'agents ' }, { t: 'import ', c: 'kw' }, { t: 'Agent, Tool' }],
  [{ t: 'agent ' }, { t: '= ', c: 'op' }, { t: 'Agent', c: 'fn' }, { t: '(tools=[search, analyze])' }],
  [{ t: 'context ' }, { t: '= ', c: 'op' }, { t: 'retrieve', c: 'fn' }, { t: '(user_request)' }],
  [{ t: 'plan ' }, { t: '= ', c: 'op' }, { t: 'agent.' }, { t: 'reason', c: 'fn' }, { t: '(context)' }],
  [{ t: 'result ' }, { t: '= ', c: 'op' }, { t: 'agent.' }, { t: 'execute', c: 'fn' }, { t: '(plan)' }],
  [{ t: 'return ', c: 'kw' }, { t: 'validate', c: 'fn' }, { t: '(result)' }],
]

const keyRows = [
  { y: 8, height: 11, widths: Array(14).fill(33), gap: 5 },
  { y: 24, height: 13, widths: [50, ...Array(12).fill(33), 50], gap: 5 },
  { y: 42, height: 13, widths: [58, ...Array(11).fill(33), 64], gap: 5 },
  { y: 60, height: 13, widths: [74, ...Array(10).fill(33), 80], gap: 5 },
  { y: 78, height: 13, widths: [40, 40, 50, 196, 50, 40, 40], gap: 5 },
]

function Keyboard() {
  return <svg className="lt-keyboard" viewBox="0 0 600 96" aria-hidden="true">
    {keyRows.map((row, rowIndex) => {
      const total = row.widths.reduce((sum, width) => sum + width, 0) + row.gap * (row.widths.length - 1)
      let x = (600 - total) / 2
      return row.widths.map((width, keyIndex) => {
        const key = <rect key={`${rowIndex}-${keyIndex}`} x={x} y={row.y} width={width} height={row.height} rx="2.5" />
        x += width + row.gap
        return key
      })
    })}
  </svg>
}

/** Illustrative AI-agent workflow on a CSS 3D laptop. Not a live execution or a project screenshot. */
export function BuildLaptop() {
  return <div className="lt-scene" role="img" aria-label="A laptop opens, an AI agent is written in Python on its screen, and the agent's workflow runs">
    <div className="lt-rig">
      <div className="lt-lid">
        <div className="lt-screen">
          <span className="lt-camera" />
          <div className="lt-display">
            <div className="lt-editor">
              <div className="lt-editor-top"><span className="lt-dots"><i /><i /><i /></span><span>agent.py</span></div>
              <div className="lt-code">{code.map((parts, index) => <div className="lt-line" key={index}>
                <span className="lt-num">{index + 1}</span>
                <span className="lt-text">{parts.map((part, partIndex) => <span className={part.c} key={partIndex}>{part.t}</span>)}</span>
              </div>)}</div>
              <div className="lt-status"><span>Python</span><span className="lt-run">Running agent</span></div>
            </div>
            <div className="lt-agent">
              <p className="lt-agent-head"><span className="lt-pulse" />AI agent workflow</p>
              <p className="lt-agent-title">From intent to action.</p>
              <div className="lt-flow">
                <div className="lt-node"><small>Input</small><b>User request</b></div>
                <i />
                <div className="lt-node"><small>Reason</small><b>AI agent</b></div>
                <i />
                <div className="lt-node"><small>Act</small><b>Safe tools</b></div>
              </div>
              <p className="lt-agent-foot">Context, plan, validate. Illustrative demo.</p>
            </div>
            <div className="lt-boot" />
          </div>
        </div>
        <div className="lt-lid-back"><span>m</span></div>
      </div>
      <div className="lt-base">
        <div className="lt-deck"><Keyboard /><span className="lt-trackpad" /></div>
        <div className="lt-lip" />
      </div>
      <div className="lt-shadow" />
    </div>
  </div>
}
