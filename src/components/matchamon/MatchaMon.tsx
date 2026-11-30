'use client'

import { useRef } from 'react'
import { motion, useInView, useReducedMotion } from 'motion/react'
import type { MatchaMonProps } from './types'

const P = {
  green: '#A7C957',
  green2: '#C4DE78',
  greenDark: '#6F963A',
  cream: '#FFF7E6',
  cream2: '#F8E8C5',
  brown: '#8B5E34',
  brown2: '#B67A45',
  brownDark: '#5A3822',
  pink: '#FFB4C2',
  leaf: '#84B844',
  lens: '#4E8B58',
  lensDark: '#2D6841',
  gold: '#E9C36A',
  shadow: '#DCCFBA',
} as const

export function MatchaMon({
  state = 'idle',
  size = 280,
  className,
  label,
  loop = true,
}: MatchaMonProps) {
  const mascotRef = useRef<SVGSVGElement>(null)
  const isInView = useInView(mascotRef, { amount: 0.2 })
  const prefersReducedMotion = useReducedMotion()
  const shouldAnimate = isInView && !prefersReducedMotion
  const shouldLoop = shouldAnimate && loop
  const is = (value: MatchaMonProps['state']) => state === value

  const bodyAnimate = shouldAnimate
    ? is('restocked')
      ? { y: [0, -34, 0], scaleY: [1, 1.04, 0.98, 1] }
      : is('error')
        ? { x: [0, -7, 7, -5, 5, 0], rotate: [0, -2, 2, -1, 1, 0] }
        : is('searching')
          ? { rotate: [0, -1.5, 1.5, 0], y: [0, -2, 0] }
          : { scaleY: [1, 1.018, 1], y: [0, -2, 0] }
    : { x: 0, y: 0, rotate: 0, scaleY: 1 }

  const bodyTransition = is('restocked')
    ? { duration: 0.82, repeat: shouldLoop ? Infinity : 0, repeatDelay: 1.5 }
    : is('error')
      ? { duration: 0.5, repeat: shouldLoop ? Infinity : 0, repeatDelay: 1.4 }
      : { duration: 2.8, repeat: shouldLoop ? Infinity : 0, ease: 'easeInOut' as const }

  const eyeBlink = shouldAnimate
    ? is('sleeping')
      ? { scaleY: 0.12 }
      : { scaleY: [1, 1, 0.1, 1, 1] }
    : { scaleY: is('sleeping') ? 0.12 : 1 }

  const eyeTransition = is('sleeping')
    ? { duration: 0.2 }
    : { duration: 4.6, repeat: shouldLoop ? Infinity : 0, times: [0, 0.43, 0.46, 0.49, 1] }

  const rightArmAnimate = shouldAnimate
    ? is('waving')
      ? { rotate: [-18, 18, -18] }
      : is('restocked')
        ? { rotate: [0, 18, 0] }
        : undefined
    : { rotate: 0 }

  const leftArmAnimate = shouldAnimate && is('restocked')
    ? { rotate: [0, -18, 0] }
    : { rotate: 0 }

  return (
    <motion.svg
      ref={mascotRef}
      viewBox="0 0 400 400"
      width={size}
      height={size}
      overflow="visible"
      className={className}
      role="img"
      aria-label={label ?? `MatchaMon: ${state}`}
      initial={false}
    >
      <defs>
        <linearGradient id="mm-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={P.green2} />
          <stop offset="55%" stopColor={P.green} />
          <stop offset="100%" stopColor={P.greenDark} />
        </linearGradient>
        <linearGradient id="mm-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="100%" stopColor={P.cream} />
        </linearGradient>
        <linearGradient id="mm-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={P.brownDark} />
          <stop offset="45%" stopColor={P.brown2} />
          <stop offset="100%" stopColor={P.brown} />
        </linearGradient>
        <radialGradient id="mm-lens" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#9FD69A" />
          <stop offset="50%" stopColor={P.lens} />
          <stop offset="100%" stopColor={P.lensDark} />
        </radialGradient>
        <filter id="mm-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#6A4B2E" floodOpacity=".18" />
        </filter>
      </defs>

      <motion.ellipse
        cx="200"
        cy="337"
        rx="105"
        ry="20"
        fill={P.shadow}
        opacity={0.65}
        animate={
          shouldAnimate
            ? is('restocked')
              ? { scaleX: [1, 0.8, 1], opacity: [0.65, 0.35, 0.65] }
              : { scaleX: [1, 1.03, 1], opacity: 0.65 }
            : { scaleX: 1, opacity: 0.65 }
        }
        transition={{
          duration: is('restocked') ? 0.82 : 2.8,
          repeat: shouldLoop ? Infinity : 0,
        }}
        style={{ transformOrigin: '200px 337px' }}
      />

      <motion.g animate={bodyAnimate} transition={bodyTransition} style={{ transformOrigin: '200px 220px' }} filter="url(#mm-shadow)">
        {/* Tea canister backpack */}
        <g>
          <rect x="70" y="145" width="62" height="102" rx="23" fill={P.brownDark} />
          <rect x="77" y="151" width="48" height="88" rx="19" fill="url(#mm-body)" />
          <rect x="76" y="160" width="50" height="11" rx="5.5" fill={P.brown} />
          <rect x="77" y="219" width="49" height="11" rx="5.5" fill={P.brown} />
          <path d="M87 145 Q104 125 122 145" fill="none" stroke={P.brownDark} strokeWidth="8" strokeLinecap="round" />
          <circle cx="101" cy="194" r="17" fill={P.cream} opacity=".92" />
          <path d="M93 198 Q100 183 111 183 Q109 196 101 203 Q96 205 93 198Z" fill={P.leaf} />
        </g>

        {/* Body */}
        <path
          d="M115 146 C118 88 151 55 198 55 C252 55 286 94 284 151 C310 184 314 246 286 286 C261 322 139 322 114 286 C86 247 88 183 115 146Z"
          fill="url(#mm-body)"
        />

        {/* Sprout */}
        <motion.g
          animate={
            shouldAnimate
              ? { rotate: is('error') ? [-8, 8, -6, 6, 0] : [-3, 3, -3] }
              : { rotate: 0 }
          }
          transition={{ duration: is('error') ? 0.55 : 2.4, repeat: shouldLoop ? Infinity : 0, ease: 'easeInOut' }}
          style={{ transformOrigin: '170px 62px' }}
        >
          <path d="M148 70 C120 48 115 23 130 15 C149 5 169 32 169 59Z" fill={P.leaf} />
          <ellipse cx="192" cy="58" rx="17" ry="13" transform="rotate(-16 192 58)" fill={P.leaf} />
        </motion.g>

        <path d="M129 104 Q149 79 180 72" fill="none" stroke="#D9E99A" strokeWidth="8" strokeLinecap="round" opacity=".45" />
        <ellipse cx="200" cy="205" rx="87" ry="98" fill="url(#mm-face)" />

        {/* Arms */}
        <motion.g animate={leftArmAnimate} transition={{ duration: 0.82, repeat: shouldLoop ? Infinity : 0, repeatDelay: 1.5 }} style={{ transformOrigin: '112px 190px' }}>
          <ellipse cx="112" cy={is('restocked') ? 184 : 223} rx="24" ry="42" transform={is('restocked') ? 'rotate(-42 112 184)' : 'rotate(22 112 223)'} fill="url(#mm-body)" />
        </motion.g>

        <motion.g
          animate={rightArmAnimate}
          transition={is('waving') ? { duration: 0.7, repeat: shouldLoop ? Infinity : 0, ease: 'easeInOut' } : { duration: 0.82, repeat: shouldLoop ? Infinity : 0, repeatDelay: 1.5 }}
          style={{ transformOrigin: '288px 184px' }}
        >
          <ellipse
            cx="288"
            cy={is('waving') || is('restocked') ? 184 : 223}
            rx="24"
            ry={is('waving') ? 48 : 42}
            transform={is('waving') ? 'rotate(-35 288 184)' : is('restocked') ? 'rotate(42 288 184)' : 'rotate(-22 288 223)'}
            fill="url(#mm-body)"
          />
        </motion.g>

        {/* Feet */}
        <ellipse cx="145" cy="312" rx="34" ry="15" fill={P.greenDark} />
        <ellipse cx="255" cy="312" rx="34" ry="15" fill={P.greenDark} />

        {/* Eyes */}
        {is('sleeping') ? (
          <>
            <path d="M151 194 Q163 202 175 194" fill="none" stroke={P.brownDark} strokeWidth="6" strokeLinecap="round" />
            <path d="M225 194 Q237 202 249 194" fill="none" stroke={P.brownDark} strokeWidth="6" strokeLinecap="round" />
          </>
        ) : is('restocked') ? (
          <>
            <path d="M150 194 Q162 181 174 194" fill="none" stroke={P.brownDark} strokeWidth="6" strokeLinecap="round" />
            <path d="M226 194 Q238 181 250 194" fill="none" stroke={P.brownDark} strokeWidth="6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <motion.g animate={eyeBlink} transition={eyeTransition} style={{ transformOrigin: '163px 193px' }}>
              <ellipse cx="163" cy="193" rx="13" ry="18" fill={P.brownDark} />
              <ellipse cx="158" cy="186" rx="4.5" ry="6" fill="#fff" />
            </motion.g>
            <motion.g animate={eyeBlink} transition={eyeTransition} style={{ transformOrigin: '237px 193px' }}>
              <ellipse cx="237" cy="193" rx="13" ry="18" fill={P.brownDark} />
              <ellipse cx="232" cy="186" rx="4.5" ry="6" fill="#fff" />
            </motion.g>
          </>
        )}

        <ellipse cx="143" cy="229" rx="17" ry="9" fill={P.pink} opacity=".9" />
        <ellipse cx="257" cy="229" rx="17" ry="9" fill={P.pink} opacity=".9" />

        {/* Mouth */}
        {is('restocked') ? (
          <path d="M184 217 Q200 243 216 217 Q200 227 184 217Z" fill={P.pink} stroke={P.brownDark} strokeWidth="5" strokeLinejoin="round" />
        ) : is('error') ? (
          <path d="M188 227 Q200 216 212 227" fill="none" stroke={P.brownDark} strokeWidth="5" strokeLinecap="round" />
        ) : (
          <path d="M190 220 Q200 229 210 220" fill="none" stroke={P.brownDark} strokeWidth="5" strokeLinecap="round" />
        )}

        {/* Telescope */}
        {is('searching') && (
          <motion.g
            animate={shouldAnimate ? { rotate: [-5, 5, -5], x: [-3, 3, -3] } : { rotate: 0, x: 0 }}
            transition={{ duration: 2.2, repeat: shouldLoop ? Infinity : 0, ease: 'easeInOut' }}
            style={{ transformOrigin: '250px 182px' }}
          >
            <rect x="208" y="160" width="103" height="40" rx="20" fill="url(#mm-wood)" />
            <rect x="225" y="163" width="13" height="34" rx="7" fill={P.brownDark} opacity=".82" />
            <rect x="255" y="163" width="13" height="34" rx="7" fill={P.brownDark} opacity=".72" />
            <rect x="198" y="156" width="18" height="48" rx="9" fill={P.gold} />
            <rect x="301" y="154" width="23" height="52" rx="11" fill={P.cream2} />
            <ellipse cx="318" cy="180" rx="16" ry="21" fill="url(#mm-lens)" stroke={P.brownDark} strokeWidth="4" />
            <ellipse cx="313" cy="172" rx="5" ry="8" fill="#fff" opacity=".88" />
            <path d="M278 197 C289 214 287 229 280 242" fill="none" stroke={P.brownDark} strokeWidth="4" strokeLinecap="round" />
            <circle cx="279" cy="251" r="12" fill={P.brown} stroke={P.brownDark} strokeWidth="3" />
          </motion.g>
        )}
      </motion.g>

      {/* State effects */}
      {is('restocked') && shouldAnimate && (
        <>
          {[{x:70,y:105,d:0},{x:325,y:94,d:0.18},{x:88,y:175,d:0.32},{x:316,y:170,d:0.46}].map((s, i) => (
            <motion.g key={i} initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.2, 0], opacity: [0, 1, 0], rotate: [0, 30, 60] }} transition={{ duration: 1.1, repeat: shouldLoop ? Infinity : 0, repeatDelay: 1.2, delay: s.d }} style={{ transformOrigin: `${s.x}px ${s.y}px` }}>
              <path d={`M${s.x} ${s.y-14} l5 10 10 5-10 5-5 10-5-10-10-5 10-5Z`} fill={i < 2 ? P.gold : P.pink} />
            </motion.g>
          ))}
        </>
      )}

      {is('sleeping') && shouldAnimate && (
        <>
          {[0, 1, 2].map((i) => (
            <motion.text
              key={i}
              x={290 + i * 27}
              y={115 - i * 28}
              fontSize={30 - i * 6}
              fontFamily="Arial, sans-serif"
              fontWeight="700"
              fill={P.brownDark}
              animate={{ y: [0, -18, -36], opacity: [0, 1, 0] }}
              transition={{ duration: 2.2, repeat: shouldLoop ? Infinity : 0, delay: i * 0.45 }}
            >
              Z
            </motion.text>
          ))}
        </>
      )}

      {is('error') && (
        <motion.path
          d="M292 111 C316 88 339 116 316 130 C342 136 332 166 306 151 C309 177 278 176 282 149 C257 166 240 137 267 126 C244 108 270 84 288 110"
          fill="none"
          stroke={P.brownDark}
          strokeWidth="7"
          strokeLinecap="round"
          animate={shouldAnimate ? { rotate: [-5, 5, -5], scale: [0.95, 1.05, 0.95] } : { rotate: 0, scale: 1 }}
          transition={{ duration: 0.8, repeat: shouldLoop ? Infinity : 0 }}
          style={{ transformOrigin: '292px 130px' }}
        />
      )}

      {is('waving') && shouldAnimate && (
        <>
          <motion.path d="M326 123 q15 -12 27 1" fill="none" stroke={P.pink} strokeWidth="6" strokeLinecap="round" animate={{ opacity: [0, 1, 0], pathLength: [0, 1, 1] }} transition={{ duration: 1, repeat: shouldLoop ? Infinity : 0 }} />
          <motion.path d="M333 101 q17 -10 29 4" fill="none" stroke={P.pink} strokeWidth="6" strokeLinecap="round" animate={{ opacity: [0, 1, 0], pathLength: [0, 1, 1] }} transition={{ duration: 1, repeat: shouldLoop ? Infinity : 0, delay: 0.18 }} />
        </>
      )}
    </motion.svg>
  )
}

export default MatchaMon
