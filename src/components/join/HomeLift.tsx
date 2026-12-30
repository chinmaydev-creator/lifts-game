import { useEffect, useState } from 'react'
import { teamTheme } from '../../theme/teamColours'
import { Lift } from '../building/Lift'
import { useLiftRide } from '../building/useLiftRide'
import './HomeLift.css'

const TOP_FLOOR = 30
/** How long the doors stay open at each stop. */
const STOP_MS = 2000

type HomeLiftProps = {
  side: 'left' | 'right'
  /** The floors it visits, over and over. */
  stops: number[]
}

/** A lift that rides up and down beside the home screen, just for show. */
export function HomeLift({ side, stops }: HomeLiftProps) {
  const [stop, setStop] = useState(0)
  const { car, shownFloor, riding } = useLiftRide(stops[stop], TOP_FLOOR, stops[0])

  useEffect(() => {
    if (riding || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => setStop((stop + 1) % stops.length), STOP_MS)
    return () => clearTimeout(timer)
  }, [riding, stop, stops.length])

  return (
    <div
      className={`home-lift home-lift--${side}`}
      style={teamTheme('blue')}
      aria-hidden="true"
    >
      <div className="home-lift__car" ref={car}>
        <Lift floor={shownFloor} doorsOpen={!riding} />
      </div>
    </div>
  )
}
