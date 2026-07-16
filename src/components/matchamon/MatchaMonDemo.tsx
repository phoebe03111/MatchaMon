'use client'

import { useState } from 'react'
import { MatchaMon } from './MatchaMon'
import type { MatchaMonState } from './types'

const states: MatchaMonState[] = [
  'idle',
  'searching',
  'restocked',
  'sleeping',
  'error',
  'waving',
]

export function MatchaMonDemo() {
  const [state, setState] = useState<MatchaMonState>('idle')

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#FFFDF7', padding: 32 }}>
      <section style={{ display: 'grid', gap: 24, justifyItems: 'center' }}>
        <MatchaMon state={state} size={320} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          {states.map((item) => (
            <button
              key={item}
              onClick={() => setState(item)}
              style={{
                border: '1px solid #DCCFBA',
                borderRadius: 999,
                padding: '8px 14px',
                background: state === item ? '#A7C957' : '#FFF7E6',
                color: '#5A3822',
                cursor: 'pointer',
              }}
            >
              {item}
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}
