import { useId } from 'react'
import { motion, useReducedMotion } from 'motion/react'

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

function Coin({ x, y, s = 1, angle = 0 }: { x: number; y: number; s?: number; angle?: number }) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')'}
      stroke="#975415"
      strokeWidth="2.2"
    >
      <circle cx="3" cy="3" r="23" fill="#f69b1b" />
      <circle r="23" fill="#ffda4d" />
      <circle r="17" stroke="#f2a321" fill="#ffca32" strokeWidth="2" />
      <path d="M-18 -5Q-16 -14 -7 -17M-3 -18L-2 -18" stroke="#fff5b0" strokeWidth="3.6" />
      <path d="M-7 -10H7M-7 -4H7M-4 -10C5 -10 6 2 -6 2L4 12" strokeWidth="3.3" fill="none" />
    </g>
  )
}

function Stack({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} stroke="#995815" strokeWidth="1.9">
      {Array.from({ length: n }, (_, i) => (
        <g key={i} transform={'translate(' + (i % 2) * 2 + ' ' + -i * 8 + ')'}>
          <path d="M-22 -9V0C-22 7 22 7 22 0V-9" fill="#ffb329" />
          <path d="M-14 -6V0 M-9 -5V1 M12 -6V0" stroke="#fff281" strokeWidth="3" />
          <ellipse cy="-9" rx="22" ry="5" fill="#ffe06b" />
        </g>
      ))}
    </g>
  )
}

function Plant({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') scale(' + s + ' ' + Math.abs(s) + ')'}
      fill="#55ba7e"
      stroke="#246b51"
      strokeWidth="2.4"
    >
      <path d="M0 0C-48 -1 -60 -36 -43 -34Q-27 -33 -15 -15C-38 -55 -21 -83 -5 -54Q4 -40 0 0" />
      <path d="M-14 -43Q-5 -23 -4 -4M-37 -24L-12 -6" fill="none" />
    </g>
  )
}

export function Jar({
  percent,
  event = 0,
  celebrate = false,
}: {
  percent: number
  event?: number
  celebrate?: boolean
}) {
  const uid = useId()
  const reduce = useReducedMotion()
  const shape =
    'M-52 90V102C-52 111 -73 111 -73 136V201Q-73 231 -43 231H43Q73 231 73 201V136C73 111 52 111 52 102V90Z'
  return (
    <svg
      viewBox="0 0 410 266"
      aria-hidden="true"
      className="jar"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <clipPath id={uid}>
          <path d={shape} />
        </clipPath>
      </defs>
      <ellipse cx="205" cy="232" rx="154" ry="12" fill="#258d60" opacity=".2" />
      <Plant x={129} y={219} s={1.12} />
      <Plant x={272} y={214} s={-1.27} />
      <g transform="translate(205 0)">
        <path d={shape} fill="#a9e4cd" stroke="#114c3f" strokeWidth="3.6" />
        <path
          d="M-49 100C-49 114 -66 112 -66 136V199Q-66 223 -43 223H34Q59 223 59 198V137Q59 119 43 111V100Z"
          fill="#ddfff2"
        />
        <g clipPath={'url(#' + uid + ')'}>
          <motion.g
            opacity=".78"
            initial={false}
            animate={{ y: 250 - percent * 1.18 }}
            transition={{ duration: reduce ? 0 : 0.65 }}
          >
            {Array.from({ length: 5 }, (_, row) =>
              Array.from({ length: 6 }, (_, i) => (
                <Coin
                  key={row * 6 + i}
                  x={i * 34 - 86 + (row % 2) * 12}
                  y={row * 24 + (i % 2) * 5}
                  s={0.82}
                  angle={i * 29 - 70}
                />
              )),
            )}
          </motion.g>
          <path d="M-53 99H54" stroke="#398568" opacity=".48" strokeWidth="8" />
          <path
            d="M-54 133Q-54 124 -45 121M-55 144V168 M48 199Q48 211 36 211"
            fill="none"
            stroke="white"
            strokeWidth="7"
          />
        </g>
        <path d={shape} fill="none" stroke="#124738" strokeWidth="3.4" />
        <rect
          x="-63"
          y="77"
          width="126"
          height="21"
          rx="9"
          fill="#ffbc34"
          stroke="#274c31"
          strokeWidth="3.5"
        />
        <path d="M-58 86Q-58 80 -50 80H50Q56 80 58 86" fill="#ffe76b" />
        <path
          d="M-49 89V93M-41 89V93M-33 89V93M33 89V93M41 89V93M49 89V93"
          stroke="#e38320"
          strokeWidth="3.5"
        />
        <path d="M-21 83H21" stroke="#604217" strokeWidth="4" />
        <g fill="#113e33" transform="translate(0 -7)">
          {percent > 20 && <ellipse cy="163" rx="49" ry="25" fill="#ecfff2" opacity=".88" />}
          <ellipse cx="-24" cy="158" rx="5.5" ry="7.5" />
          <ellipse cx="24" cy="158" rx="5.5" ry="7.5" />
          <path d="M-9 167 Q0 181 9 167" fill="none" stroke="#113e33" strokeWidth="4" />
          <g fill="#ff9986">
            <ellipse cx="-35" cy="171" rx="9" ry="4.8" />
            <ellipse cx="35" cy="171" rx="9" ry="4.8" />
          </g>
          <g fill="white">
            <circle cx="-25" cy="155" r="1.8" />
            <circle cx="23" cy="155" r="1.8" />
          </g>
        </g>
      </g>
      <Stack x={303} y={230} n={4} />
      <Stack x={270} y={235} n={2} />
      <Coin x={120} y={215} s={0.94} angle={-23} />
      <Spark x={123} y={86} />
      <Spark x={288} y={66} s={1.25} />
      <Spark x={143} y={43} s={0.55} />
      <Spark x={327} y={124} s={0.72} />
      <Spark x={79} y={139} s={0.74} />
      <motion.g
        initial={reduce ? false : { y: 0, opacity: 1 }}
        key={event}
        animate={reduce ? {} : event ? { y: [0, 46, -26, 0], opacity: [1, 0, 0, 1] } : { y: [0, -7, 0] }}
        transition={{ duration: event ? 0.8 : 2.3, repeat: event ? 0 : 1 }}
      >
        <Coin x={205} y={42} s={1.1} angle={14} />
      </motion.g>
      {celebrate &&
        !reduce &&
        Array.from({ length: 14 }, (_, i) => (
          <motion.circle
            key={i}
            cx={205}
            cy={105}
            r={4}
            fill={['#ffb91d', '#ef7661', '#189969'][i % 3]}
            animate={{
              x: [i % 2 ? 45 : -45, (i % 2 ? 1 : -1) * (90 + i * 7)],
              y: [0, -70 + (i % 4) * 24, 94],
              opacity: [0, 1, 0],
            }}
            transition={{ duration: 1.45, delay: i * 0.04 }}
          />
        ))}
    </svg>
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
