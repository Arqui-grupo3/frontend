import { useCallback } from 'react'
import { useAuth } from '../context/useAuth'
import { dataService } from '../services/dataService'
import { useLiveFeed } from '../hooks/useLiveFeed'

const KIND_LABEL = {
  market: 'Mercado',
  wallet: 'Wallet',
  'bid-received': 'Bid recibido',
  'bid-sent': 'Bid enviado',
  saga: 'Saga',
  alert: 'Alerta',
}
const STATUS_LABEL = { connecting: 'Conectando…', open: 'En vivo', reconnecting: 'Reconectando…' }

function describe({ kind, data }) {
  switch (kind) {
    case 'market': return `${data.cityId} · ${data.offerId}`
    case 'wallet': return data.swapId
    case 'bid-received': return `${data.buyerCityId} · ${data.quantity} kWh a ${data.pricePerEnergy}${data.reason ? ` · ${data.reason}` : ''}`
    case 'bid-sent': return `${data.sellerCityId} · ${data.quantity} kWh a ${data.pricePerEnergy}`
    case 'saga': return `${data.role}${data.reason ? ` · ${data.reason}` : ''}`
    case 'alert': return `${data.priority} · ${data.title}`
    default: return ''
  }
}

export function LiveFeed() {
  const { getAccessToken, isAuthenticated } = useAuth()
  const getTicket = useCallback(async () => {
    const token = await getAccessToken({ authorizationParams: { audience: import.meta.env.VITE_AUTH0_AUDIENCE } })
    const { ticket } = await dataService.getFeedTicket(token)
    return ticket
  }, [getAccessToken])
  const { events, status } = useLiveFeed(getTicket, { enabled: isAuthenticated })

  return (
    <div className="table-card" style={{ padding: 0, overflowX: 'auto', marginBottom: '2rem' }}>
      <div className="heading" style={{ padding: '16px 24px' }}>
        <h2>Feed en vivo</h2>
        <span className="badge">{STATUS_LABEL[status]}</span>
      </div>
      <table>
        <thead>
          <tr><th>Hora</th><th>Tipo</th><th>Evento</th><th>Ciclo</th><th>Detalle</th></tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.seq}>
              <td>{new Date(event.at).toLocaleTimeString('es-CL')}</td>
              <td>{KIND_LABEL[event.kind]}</td>
              <td>{event.type}</td>
              <td>{event.cycleId}</td>
              <td>{describe(event)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
