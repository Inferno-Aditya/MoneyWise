function Spark({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}
      d="M0 -12 Q2 -2 9 0 Q2 2 0 12 Q-2 2 -9 0 Q-2 -2 0 -12"
      fill="#fff587"
      stroke="#94651a"
      strokeWidth="1.6"
    />
  )
}

export function Landscape() {
  return (
    <svg viewBox="0 0 1100 260" preserveAspectRatio="none" className="landscape" aria-hidden="true">
      <circle cx="885" cy="175" r="144" fill="#ecffcf" opacity=".72" />
      <g fill="white" opacity=".85">
        <path d="M560 87Q560 73 580 74C582 44 627 43 630 68Q654 65 656 87Z" />
        <path d="M956 60Q958 49 970 50Q977 25 1001 42Q1006 45 1007 52Q1023 49 1026 60Z" />
      </g>
      <path fill="#a9e7c6" d="M335 260Q550 103 720 145T1100 101V260Z" />
      <path fill="#82d3a7" d="M480 260Q685 180 832 196T1100 126V260Z" />
      <path fill="#62c591" d="M535 260Q730 168 932 212L1100 240V260" />
      <g fill="none" stroke="#329e73" strokeWidth="3.5" strokeLinecap="round">
        <path d="M590 211l-7 -7m12 5l2 -11m6 11l5 -5M1042 189l-6 -6m13 4l4 -10M698 244l-6 -7m13 5l4 -11" />
      </g>
      {[
        [649, 180],
        [548, 240],
        [1006, 232],
        [1067, 163],
      ].map(([x, y]) => (
        <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cy="5" r="3.8" transform={'rotate(' + a + ')'} fill="#fffef0" />
          ))}
          <circle r="3.5" fill="#ffbc31" />
        </g>
      ))}
    </svg>
  )
}

export function GoalArt() {
  return (
    <svg
      viewBox="0 0 130 100"
      aria-hidden="true"
      className="goal-art"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="65" cy="50" r="45" fill="#fff2c8" />
      <g stroke="#244e40" strokeWidth="2.6">
        <path d="M33 78L63 41L96 78" fill="#79d6ad" />
        <path d="M63 54V12" strokeWidth="3.5" />
        <path d="M64 13Q74 9 84 14T105 13L101 24L105 33Q95 38 84 33T64 32Z" fill="#ff8f70" />
        <path d="M12 81Q39 49 72 63T117 81Z" fill="#54bf88" />
        <path d="M54 81Q78 72 69 62" stroke="#ffefb8" strokeWidth="7" fill="none" />
        <path d="M12 81H119" />
      </g>
      <Spark x={31} y={32} s={0.78} />
      <Spark x={108} y={55} s={0.52} />
    </svg>
  )
}
