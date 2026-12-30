import './Lift.css'

type LiftProps = {
  floor: number
  /** Doors open on this team's turn, once the lift has stopped. */
  doorsOpen: boolean
}

/** One lift car. LiftShaft decides where it sits; this draws the car. */
export function Lift({ floor, doorsOpen }: LiftProps) {
  return (
    <div className={doorsOpen ? 'lift lift--open' : 'lift'}>
      <span className="lift__door lift__door--left" />
      <span className="lift__door lift__door--right" />
      <span className="lift__floor">{floor}</span>
    </div>
  )
}
