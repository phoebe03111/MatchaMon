# MatchaMon Animated MVP

Animated React / Next.js mascot component using `motion/react` and inline SVG.

## Included states

- `idle`
- `searching`
- `restocked`
- `sleeping`
- `error`
- `waving`

## Install

```bash
npm install motion
```

## App location

```txt
src/components/
  matchamon/
    MatchaMon.tsx
    types.ts
    index.ts
```

## Usage

```tsx
import { MatchaMon } from '@/components/matchamon'

export default function Page() {
  return <MatchaMon state="searching" size={280} />
}
```

## Props

```ts
type MatchaMonState =
  | 'idle'
  | 'searching'
  | 'restocked'
  | 'sleeping'
  | 'error'
  | 'waving'

interface MatchaMonProps {
  state?: MatchaMonState
  size?: number | string
  className?: string
  label?: string
  loop?: boolean
}
```

## Example state mapping

```tsx
const mascotState =
  status === 'in_stock' ? 'restocked' :
  status === 'checking' ? 'searching' :
  status === 'error' ? 'error' :
  'idle'

<MatchaMon state={mascotState} />
```

## Notes

- The mascot is rendered as inline SVG, so it stays sharp at every size.
- All animations are code-controlled and can be connected to real application state.
- Animations loop by default while the mascot is visible in the viewport.
- Off-screen mascots pause, and the system reduced-motion preference keeps them static.
- `loop={false}` plays one cycle when the mascot enters the viewport.
- Keep the component as the canonical mascot source instead of editing separate SVG copies.
