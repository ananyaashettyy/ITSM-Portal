import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { createTicket, getKnowledgeArticles } from '../services/api'

function CreateTicket() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '', category: 'NETWORK', priority: 'MEDIUM' })
  const [suggestions, setSuggestions] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const value = form.title.trim()
    if (value.length < 3) { setSuggestions([]); return undefined }
    let active = true
    const timer = window.setTimeout(async () => {
      try {
        const results = await getKnowledgeArticles(value)
        if (active) setSuggestions(results.slice(0, 3))
      } catch {
        if (active) setSuggestions([])
      }
    }, 250)
    return () => { active = false; window.clearTimeout(timer) }
  }, [form.title])

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  const submit = async (event) => {
    event.preventDefault(); setError(''); setBusy(true)
    try { await createTicket(form); navigate('/tickets') } catch (requestError) { setError(requestError.message) } finally { setBusy(false) }
  }

  return <><Navbar /><main className="app-shell narrow-shell"><Link className="back-link" to="/tickets">← Back to incidents</Link><section className="form-panel"><div className="page-heading compact-heading"><div><p className="eyebrow">New request</p><h1>Report an incident</h1><p className="muted">Tell us what happened and we’ll route it to the right support team.</p></div><span className="form-step">01 <i>/</i> 01</span></div>{error && <div className="alert alert-error">{error}</div>}<form onSubmit={submit} className="ticket-form"><label>Incident title<span className="required">*</span><input name="title" placeholder="e.g. Laptop cannot connect to Wi-Fi" value={form.title} onChange={update} required /></label>{suggestions.length > 0 && <div className="knowledge-suggestions"><h3>💡 Possible solutions</h3><p>Check these articles before submitting your ticket:</p>{suggestions.map((article) => <Link key={article.id} to={`/knowledge/${article.id}`}><strong>{article.title}</strong><span>{article.category}</span></Link>)}</div>}<label>Description<span className="required">*</span><textarea name="description" rows="6" placeholder="Describe the issue, what you were doing, and any error message…" value={form.description} onChange={update} required /></label><div className="form-grid"><label>Category<select name="category" value={form.category} onChange={update}><option value="NETWORK">Network</option><option value="HARDWARE">Hardware</option><option value="SOFTWARE">Software</option><option value="ACCESS">Access</option><option value="OTHER">Other</option></select></label><label>Priority<select name="priority" value={form.priority} onChange={update}><option value="LOW">Low · 48 hours</option><option value="MEDIUM">Medium · 24 hours</option><option value="HIGH">High · 8 hours</option><option value="CRITICAL">Critical · 4 hours</option></select></label></div><div className="form-actions"><Link className="button button-ghost" to="/tickets">Cancel</Link><button className="button button-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit incident'} <span>→</span></button></div></form></section></main></>
}

export default CreateTicket
