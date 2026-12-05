import { useState } from 'react'
import { ChevronDown, ChevronUp, Send, BedDouble, Info, Columns3 } from 'lucide-react'
import { NEED_LABEL, AREAS, LANGUAGES, tri } from '../lib/matching'

// Shown under the AI brief. Needs and matches are computed by rules from documented facts and the
// registered directory; this component never creates a referral. "Propose referral" only pre-fills
// the existing referral form, where her consent is still required.
export default function ProviderMatches({ brief, filters, onFilters, onPropose, busy }) {
  const [openId, setOpenId] = useState(null)
  const [compare, setCompare] = useState(false)
  const [showUnavailable, setShowUnavailable] = useState(false)
  const { supportNeeds = [], matches } = brief
  if (!matches) return null

  return (
    <div className="space-y-3 border-t border-forest-200/60 pt-3" data-testid="provider-matches">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Support needs <span className="font-normal normal-case">· only what her answers, note and requests document</span></p>
        {supportNeeds.length === 0 ? <p className="mt-1 text-muted">No support needs are documented yet. Ask her during the safe call.</p> : (
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {supportNeeds.map((n) => (
              <li key={n.need} title={n.evidence.join('\n')} className="rounded-md bg-white px-2 py-1 text-xs ring-1 ring-forest-200">
                <b>{n.label}</b> <span className="text-muted">· {n.evidence[0]}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {supportNeeds.length > 0 && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Registered providers that match</p>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <select aria-label="Her area" value={filters.area} disabled={busy} onChange={(e) => onFilters({ ...filters, area: e.target.value })} className="h-8 rounded-md border border-sand-300 bg-white px-1.5">
                <option value="">Her area: any</option>{AREAS.map((a) => <option key={a}>{a}</option>)}
              </select>
              <select aria-label="Her language" value={filters.language} disabled={busy} onChange={(e) => onFilters({ ...filters, language: e.target.value })} className="h-8 rounded-md border border-sand-300 bg-white px-1.5">
                <option value="">Language: any</option>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}
              </select>
              {matches.recommended.length > 1 && (
                <button onClick={() => setCompare((x) => !x)} className={`flex h-8 items-center gap-1 rounded-md border px-2 font-semibold ${compare ? 'border-forest-700 bg-forest-700 text-white' : 'border-sand-300 bg-white'}`}><Columns3 size={13} /> Compare</button>
              )}
            </div>
          </div>

          {matches.recommended.length === 0 && <p className="mt-2 rounded-lg bg-white p-3 text-muted">No registered, verified provider matches these needs right now.</p>}

          {compare && matches.recommended.length > 1 ? <Compare list={matches.recommended} /> : (
            <ul className="mt-2 space-y-2">
              {matches.recommended.map((p) => {
                const avail = tri(p.accepting, p.type === 'shelter' ? `${p.capacity} free place${p.capacity === 1 ? '' : 's'}` : 'Accepting referrals', 'Not accepting')
                const open = openId === p.id
                return (
                  <li key={p.id} className="rounded-lg bg-white p-3 ring-1 ring-sand-200" data-testid="match">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold">{p.name} <span className="font-normal text-muted">· {p.area}</span></p>
                        <p className="text-xs text-muted">{p.matchingLabels.join(', ')}</p>
                      </div>
                      <span className={`shrink-0 text-xs font-semibold ${avail.tone}`}>{avail.text}</span>
                    </div>
                    <ul className="mt-1.5 space-y-0.5 text-xs">
                      {p.reasons.map((r) => <li key={r} className="text-forest-800">✓ {r}</li>)}
                      {p.unknown.map((u) => <li key={u} className="text-gold-600">? {u}</li>)}
                    </ul>
                    {open && <Details p={p} />}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button onClick={() => setOpenId(open ? null : p.id)} className="flex h-8 items-center gap-1 rounded-md border border-sand-300 px-2.5 text-xs font-semibold">
                        {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />} Details
                      </button>
                      {p.type === 'shelter' ? (
                        <span className="flex items-center gap-1 text-xs text-muted"><BedDouble size={13} /> Assign it in the Safe house box (address never stored)</span>
                      ) : (
                        <button onClick={() => onPropose(p.id, p.matching)} className="flex h-8 items-center gap-1 rounded-md bg-forest-700 px-2.5 text-xs font-semibold text-white hover:bg-forest-800">
                          <Send size={13} /> Propose referral
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {matches.unmet.length > 0 && (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-gold-100 p-2.5 text-xs text-ink">
              <Info size={13} className="mt-0.5 shrink-0 text-gold-600" />
              No suitable registered provider for: <b>{matches.unmet.map((u) => u.label).join(', ')}</b>. Nothing is assumed; consider asking the programme admin to register one.
            </p>
          )}

          {matches.notAvailable.length > 0 && (
            <div className="mt-2">
              <button onClick={() => setShowUnavailable((x) => !x)} className="text-xs font-semibold text-muted underline">
                {showUnavailable ? 'Hide' : 'Show'} {matches.notAvailable.length} matching but not available
              </button>
              {showUnavailable && (
                <ul className="mt-1.5 space-y-1 text-xs">
                  {matches.notAvailable.map((p) => <li key={p.id} className="rounded-md bg-sand-100 px-2.5 py-1.5"><b>{p.name}</b> · {p.blocked.join('; ')}</li>)}
                </ul>
              )}
            </div>
          )}
          <p className="mt-2 text-[11px] text-muted">Ranked by rules from registered details. Recommendations never send a referral; she must agree first.</p>
        </div>
      )}
    </div>
  )
}

function Details({ p }) {
  const kids = tri(p.acceptsChildren, 'Accepts women with children', 'Does not accept children')
  return (
    <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 rounded-md bg-sand-50 p-2.5 text-xs sm:grid-cols-2">
      <div><dt className="text-muted">Services</dt><dd>{p.offers.map((o) => NEED_LABEL[o]).join(', ')}{p.offersSource !== 'registered' && <span className="text-gold-600"> (from service type)</span>}</dd></div>
      <div><dt className="text-muted">Eligibility</dt><dd>{p.eligibility ?? <span className="text-gold-600">Not registered (unknown)</span>}</dd></div>
      <div><dt className="text-muted">Children</dt><dd className={kids.tone}>{kids.text}</dd></div>
      <div><dt className="text-muted">Covers</dt><dd>{p.coverage ? p.coverage.join(', ') : <span className="text-gold-600">Not registered (unknown)</span>}</dd></div>
      <div><dt className="text-muted">Languages</dt><dd>{p.languages ? p.languages.join(', ') : <span className="text-gold-600">Not registered (unknown)</span>}</dd></div>
      <div><dt className="text-muted">Hours</dt><dd>{p.hours ?? <span className="text-gold-600">Not registered</span>}</dd></div>
      {p.description && <div className="sm:col-span-2"><dt className="text-muted">About</dt><dd>{p.description}</dd></div>}
    </dl>
  )
}

function Compare({ list }) {
  const rows = [
    ['Matches', (p) => p.matchingLabels.join(', ')],
    ['Availability', (p) => tri(p.accepting, p.type === 'shelter' ? `${p.capacity} free` : 'Accepting', 'Not accepting').text],
    ['Eligibility', (p) => p.eligibility ?? 'Unknown'],
    ['Children', (p) => tri(p.acceptsChildren, 'Yes', 'No').text],
    ['Covers', (p) => (p.coverage ? p.coverage.join(', ') : 'Unknown')],
    ['Languages', (p) => (p.languages ? p.languages.join(', ') : 'Unknown')],
  ]
  return (
    <div className="mt-2 overflow-x-auto rounded-lg bg-white ring-1 ring-sand-200">
      <table className="w-full min-w-[520px] text-xs">
        <thead><tr className="bg-sand-50 text-left"><th className="px-2.5 py-2" />{list.map((p) => <th key={p.id} className="px-2.5 py-2 font-semibold">{p.name}</th>)}</tr></thead>
        <tbody className="divide-y divide-sand-200">
          {rows.map(([label, f]) => (
            <tr key={label}><td className="px-2.5 py-1.5 text-muted">{label}</td>{list.map((p) => <td key={p.id} className="px-2.5 py-1.5">{f(p)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
