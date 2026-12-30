import { useConnected } from '../online/useConnected'
import './ConnectionStatus.css'

/** A bar across the top while this device has no connection. */
export function ConnectionStatus() {
  const connected = useConnected()
  return (
    <p className="connection-status" role="status">
      {connected ? '' : 'No connection. Trying again…'}
    </p>
  )
}
