// Espace admin : CRM de Lemen's Prod. Les données viennent de /api/admin (réservé à l'admin connecté).
import { useCallback, useEffect, useState } from 'react'

const STAGES = ['À démarcher', 'Contacté', 'Rendez-vous', 'Devis envoyé', 'Signé', 'En production', 'Livré', 'Suivi après projet', 'Perdu']
const SOURCES = ['Instagram', 'Bouche-à-oreille', 'Démarchage direct', 'LinkedIn', 'Recommandation', 'Réseau local', 'Autre']
const pairs = (list) => list.map((x) => [x, x])
const FIELDS = [
  ['company', 'Entreprise', 'text'], ['stage', 'Étape', 'select', pairs(STAGES)],
  ['next_followup', 'Prochaine relance', 'date'], ['action', 'Action à faire', 'text'],
  ['contact', 'Contact', 'text'], ['email', 'E-mail', 'email'], ['phone', 'Téléphone', 'tel'], ['web', 'Site ou compte', 'text'],
  ['sector', 'Secteur', 'text'], ['source', 'Source', 'select', [['', '—'], ...pairs(SOURCES)]],
  ['service', 'Prestation', 'text'], ['amount', 'Montant (€)', 'number'],
  ['last_contact', 'Dernier contact', 'date'], ['shoot', 'Tournage', 'date'], ['delivery', 'Livraison prévue', 'date'],
  ['testimonial', 'Témoignage', 'select', pairs(['Pas encore demandé', 'Demandé', 'Reçu'])],
  ['to_check', 'À vérifier', 'select', [['0', 'Non'], ['1', 'Oui']]],
  ['notes', 'Notes', 'textarea'],
]

async function api(path, body, method = body ? 'POST' : 'GET') {
  const r = await fetch('/api/admin/' + path, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body && JSON.stringify(body) })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(data.error || 'Erreur réseau'), { status: r.status })
  return data
}

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const day = (s) => new Date(s + 'T00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
const Tag = ({ hot, children }) => <span className={'tag' + (hot ? ' hot' : '')}>{children}</span>

function useAsync(load, deps) {
  const [state, setState] = useState({ data: null, error: null })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(load, deps)
  useEffect(() => {
    let live = true
    reload().then((data) => live && setState({ data, error: null }), (error) => live && setState({ data: null, error }))
    return () => { live = false }
  }, [reload])
  return state
}

function Form({ fields, initial, submit, onSubmit }) {
  const [values, setValues] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <form className="glass" onSubmit={async (e) => {
      e.preventDefault(); setError(''); setBusy(true)
      try { await onSubmit(values) } catch (err) { setError(err.message); setBusy(false) }
    }}>
      {fields.map(([name, label, type, options]) => {
        const props = { id: 'f-' + name, name, value: values[name] ?? '', onChange: (e) => setValues({ ...values, [name]: e.target.value }) }
        return (
          <label key={name}>{label}
            {type === 'select' ? <select {...props}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
              : type === 'textarea' ? <textarea rows={4} {...props} />
              : <input type={type} inputMode={name === 'code' ? 'numeric' : undefined} autoComplete={name === 'email' ? 'email' : name === 'code' ? 'one-time-code' : undefined} {...props} />}
          </label>
        )
      })}
      <p className="error" role="alert">{error}</p>
      <button className="cta" disabled={busy}>{submit}</button>
    </form>
  )
}

function Login({ onDone }) {
  const [mail, setMail] = useState(null)
  const [devCode, setDevCode] = useState('')
  return (
    <>
      <h1>{mail ? 'Entre ton code' : 'Espace admin'}</h1>
      <em className="sub">{mail ? `Si un compte existe pour ${mail}, un code à 6 chiffres vient d'être envoyé.` : 'Connecte-toi avec ton e-mail, sans mot de passe.'}</em>
      {mail
        ? <Form key="code" fields={[['code', 'Code reçu', 'text']]} initial={{}} submit="Se connecter" onSubmit={async (d) => { await api('login', { email: mail, code: d.code }); onDone() }} />
        : <Form key="mail" fields={[['email', 'E-mail', 'email']]} initial={{}} submit="Recevoir un code" onSubmit={async (d) => { const r = await api('code', d); setDevCode(r.dev_code || ''); setMail(d.email) }} />}
      {devCode && <p className="dev">Mode test : code {devCode}</p>}
      {mail && <button className="link" type="button" onClick={() => setMail(null)}>Changer d'e-mail</button>}
    </>
  )
}

const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d) }
function weekIso() {
  const n = new Date(), mon = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7))
  return [...Array(7)].map((_, i) => iso(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i)))
}
const isDesktop = () => matchMedia('(min-width:900px)').matches

// Appeler et Écrire ouvrent seulement l'appli téléphone ou mail ; rien n'est envoyé d'ici. Reporter change la date de relance.
function Actions({ p, reload }) {
  const [open, setOpen] = useState(false)
  const tel = p.phone && 'tel:' + p.phone.replace(/[^\d+]/g, ''), mail = p.email && 'mailto:' + p.email
  return (
    <div>
      <div className="crm-acts">
        {tel ? <a className="crm-btn" href={tel}>Appeler</a> : <span className="crm-btn off" aria-disabled="true" title="Pas de téléphone sur la fiche">Appeler</span>}
        {mail ? <a className="crm-btn ghost" href={mail}>Écrire</a> : <span className="crm-btn off" aria-disabled="true" title="Pas d'e-mail sur la fiche">Écrire</span>}
        <button type="button" className="crm-btn ghost" onClick={() => setOpen(!open)}>Reporter</button>
      </div>
      {open && <div className="crm-later">{[['Demain', 1], ['Dans 3 jours', 3], ['Dans 1 semaine', 7]].map(([label, n]) => (
        <button key={n} type="button" className="crm-btn ghost" onClick={async () => { await api('prospects/' + p.id, { ...p, next_followup: plus(n) }, 'PUT'); reload() }}>{label}</button>
      ))}</div>}
    </div>
  )
}

function Panel({ p, reload, t }) {
  const rows = [['Action', p.action], ['Étape', p.stage], ['Relance', p.next_followup && day(p.next_followup)], ['Montant', p.amount != null && p.amount + ' €'],
    ['Dernier contact', p.last_contact && day(p.last_contact)], ['Source', p.source], ['Téléphone', p.phone], ['E-mail', p.email]].filter(([, v]) => v)
  return (
    <aside className="crm-panel glass">
      {p.next_followup && <Tag hot={p.next_followup <= t}>{p.next_followup <= t ? 'À relancer' : 'Relance ' + day(p.next_followup)}</Tag>}
      <h3>{p.company}</h3>
      <div className="crm-sub">{[p.sector, p.contact].filter(Boolean).join(' · ')}</div>
      <Actions p={p} reload={reload} />
      <dl>{rows.flatMap(([k, v]) => [<dt key={k}>{k}</dt>, <dd key={k + 'v'}>{String(v)}</dd>])}</dl>
      {p.notes && <p className="notes">{p.notes}</p>}
      <a className="crm-btn ghost" href={'#fiche/' + p.id}>Modifier la fiche</a>
    </aside>
  )
}

function Crm() {
  const [tick, setTick] = useState(0)
  const [selected, setSelected] = useState(null)
  const reload = () => setTick((n) => n + 1)
  const { data, error } = useAsync(() => api('prospects'), [tick])
  const live = data?.filter((p) => p.stage !== 'Perdu') ?? []
  const next = live.find((p) => p.next_followup)
  const shown = isDesktop() ? (selected ?? next?.id ?? live[0]?.id) : null
  const nextDetail = useAsync(() => (next ? api('prospects/' + next.id) : Promise.resolve(null)), [next?.id, tick]).data
  const panel = useAsync(() => (shown ? api('prospects/' + shown) : Promise.resolve(null)), [shown, tick]).data
  if (error) return <p className="error" role="alert">{error.message}</p>
  if (!data) return null
  const t = today()
  const due = live.filter((p) => p.next_followup && p.next_followup <= t)
  const dated = new Set(live.map((p) => p.next_followup))
  const label = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const end = (p) => p.next_followup
    ? <i className={p.next_followup <= t ? 'crm-hot' : ''}>{p.next_followup === t ? "Aujourd'hui" : p.next_followup < t ? 'En retard · ' + day(p.next_followup) : day(p.next_followup)}</i>
    : <i>{p.stage.toLowerCase()}</i>
  const rows = (items, numbered) => (
    <ul className="crm-rows">{items.map((p, i) => (
      <li key={p.id}><a className={'crm-row' + (p.id === shown ? ' sel' : '')} href={'#fiche/' + p.id}
        onClick={(e) => { if (isDesktop()) { e.preventDefault(); setSelected(p.id) } }}>
        {numbered && <span className="n">{String(i + 1).padStart(2, '0')}</span>}
        <div><b>{p.company}</b><small>{[p.stage, p.action].filter(Boolean).join(' · ')}</small></div>{end(p)}
      </a></li>
    ))}</ul>
  )
  const sections = [['À relancer', due, true], ['À venir', live.filter((p) => p.next_followup > t)], ['Sans relance prévue', live.filter((p) => !p.next_followup)], ['Perdus', data.filter((p) => p.stage === 'Perdu')]]
  return (
    <div className="crm-grid">
      <div>
        <div className="crm-top"><p>{label[0].toUpperCase() + label.slice(1)}</p><a className="crm-btn ghost" href="#fiche">Nouvelle fiche</a></div>
        <div className="crm-big"><b>{due.length}</b><span>relances<em>à faire aujourd’hui</em></span></div>
        <div className="crm-week">{weekIso().map((d, i) => (
          <div key={d} className={(d === t ? 't ' : '') + (dated.has(d) ? 'r' : '')}>{'LMMJVSD'[i]}<b>{+d.slice(8)}</b><u /></div>
        ))}</div>
        <div className="crm-now">
          <small className="k">Prochaine relance</small>
          {nextDetail ? <>
            <h3>{nextDetail.company}</h3><p>{nextDetail.action || nextDetail.stage}</p>
            <div className="crm-meta">{[['Contact', nextDetail.contact], ['Montant', nextDetail.amount != null && nextDetail.amount + ' €'], ['Étape', nextDetail.stage]].filter(([, v]) => v).map(([k, v]) => <div key={k}><span>{k}</span>{v}</div>)}</div>
            <Actions p={nextDetail} reload={reload} />
          </> : <p>Aucune relance prévue.</p>}
        </div>
        {sections.filter(([, items]) => items.length).map(([title, items, numbered]) => <section key={title}><div className="crm-h">{title}</div>{rows(items, numbered)}</section>)}
      </div>
      <div>{panel && <Panel key={panel.id} p={panel} reload={reload} t={t} />}</div>
    </div>
  )
}

function Fiche({ id }) {
  const { data, error } = useAsync(() => (id ? api('prospects/' + id) : Promise.resolve({ stage: STAGES[0], testimonial: 'Pas encore demandé', to_check: 0 })), [id])
  if (error) return <p className="error" role="alert">{error.message}</p>
  if (!data) return null
  const initial = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? '']))
  return (
    <>
      <h1>{id ? data.company : 'Nouvelle fiche'}</h1>
      <Form fields={FIELDS} initial={initial} submit="Enregistrer" onSubmit={async (d) => { await api('prospects' + (id ? '/' + id : ''), d, id ? 'PUT' : 'POST'); location.hash = '' }} />
      <a className="link" href="#">Retour à la liste</a>
    </>
  )
}

export default function Admin() {
  const [me, setMe] = useState(undefined) // undefined : on vérifie ; null : pas connecté
  const [hash, setHash] = useState(location.hash.slice(1))
  const [day, setDay] = useState(() => localStorage.getItem('admin-theme') === 'day')
  useEffect(() => {
    const onHash = () => setHash(location.hash.slice(1))
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])
  const check = useCallback(() => api('me').then(setMe, () => setMe(null)), [])
  useEffect(() => { check() }, [check])
  if (me === undefined) return null
  const [page, id] = hash.split('/')
  return (
    <div className={'adm' + (day ? ' day' : '')}>
      <header>
        <span className="brand">Lemen's Prod<small>Admin</small></span>
        <span className="who">
          <button className="pill" type="button" aria-label="Passer en mode jour ou nuit" onClick={() => { localStorage.setItem('admin-theme', day ? 'night' : 'day'); setDay(!day) }}>{day ? '☾' : '☀'}</button>
          {me && <button className="pill" type="button" onClick={async () => { await api('logout', {}); location.hash = ''; setMe(null) }}>Quitter</button>}
        </span>
      </header>
      <main>
        {me ? (page === 'fiche' ? <Fiche key={id || 'new'} id={id} /> : <Crm key="crm" />) : <Login onDone={check} />}
      </main>
    </div>
  )
}
