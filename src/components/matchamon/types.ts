export type MatchaMonState =
  | 'idle'
  | 'searching'
  | 'restocked'
  | 'sleeping'
  | 'error'
  | 'waving'

export interface MatchaMonProps {
  state?: MatchaMonState
  size?: number | string
  className?: string
  label?: string
  loop?: boolean
}
