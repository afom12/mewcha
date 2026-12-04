import PhoneFrame from '../components/PhoneFrame'
import PhoneApp from '../phone/PhoneApp'
import { useFitScale } from '../lib/useFitScale'

// ?frame=1 forces the phone bezel (used inside the presenter view).
export default function PhonePage({ app: App = PhoneApp }) {
  const force = new URLSearchParams(window.location.search).has('frame')
  const scale = useFitScale(force)
  return (
    <div className="paper flex h-full min-h-full items-center justify-center overflow-hidden p-4">
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}>
        <PhoneFrame force={force}>
          <App />
        </PhoneFrame>
      </div>
    </div>
  )
}

