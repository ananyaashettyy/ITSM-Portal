import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { createKnowledgeArticle } from '../services/api'

function CreateKnowledgeArticle() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const [form, setForm] = useState({ title: '', category: '', content: '', tags: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('')
    try { const result = await createKnowledgeArticle(form); navigate(`/knowledge/${result.id}`) } catch (requestError) { setError(requestError.message) } finally { setBusy(false) }
  }

  if (!['ADMIN', 'AGENT'].includes(user?.role)) return <><Navbar /><main className="app-shell narrow-shell"><div className="alert alert-error">Only Admin and Support Agent users can create knowledge articles.</div><Link className="back-link" to="/knowledge">← Back to Knowledge Base</Link></main></>

  return <><Navbar /><main className="app-shell narrow-shell"><Link className="back-link" to="/knowledge">← Back to Knowledge Base</Link><section className="form-panel"><div className="page-heading compact-heading"><div><p className="eyebrow">Knowledge management</p><h1>Write an article</h1><p className="muted">Share a reusable solution with the service desk.</p></div></div>{error && <div className="alert alert-error">{error}</div>}<form className="ticket-form" onSubmit={submit}><label>Title<span className="required">*</span><input name="title" value={form.title} onChange={update} placeholder="e.g. VPN connection troubleshooting" required /></label><label>Category<span className="required">*</span><input name="category" value={form.category} onChange={update} placeholder="e.g. Network" required /></label><label>Content<span className="required">*</span><textarea name="content" value={form.content} onChange={update} rows="10" placeholder="Describe the steps to solve the problem..." required /></label><label>Tags<input name="tags" value={form.tags} onChange={update} placeholder="vpn, network, remote" /></label><div className="form-actions"><Link className="button button-ghost" to="/knowledge">Cancel</Link><button className="button button-primary" disabled={busy}>{busy ? 'Publishing…' : 'Publish article'} <span>→</span></button></div></form></section></main></>
}

export default CreateKnowledgeArticle
