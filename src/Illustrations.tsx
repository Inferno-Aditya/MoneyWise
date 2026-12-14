export function GoalArt() {
  return (
    <svg
      viewBox="0 0 130 100"
      aria-hidden="true"
      className="goal-art"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="65" cy="50" r="42" fill="var(--raised)" />
      <g stroke="var(--art-line)" strokeWidth="2.2">
        <path d="M33 78L63 41L96 78" fill="var(--art-peak)" />
        <path d="M63 54V14" strokeWidth="2.8" />
        <path d="M64 15Q74 11 84 16T104 15L100 25L104 33Q94 37 84 33T64 32Z" fill="var(--art-flag)" />
        <path d="M14 81Q40 52 72 64T116 81Z" fill="var(--art-hill)" />
        <path d="M55 81Q77 72 69 62" stroke="var(--art-path)" strokeWidth="6" fill="none" />
        <path d="M14 81H117" />
      </g>
    </svg>
  )
}
