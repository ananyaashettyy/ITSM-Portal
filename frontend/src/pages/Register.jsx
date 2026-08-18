import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerUser } from '../services/api'

function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault(); setError(''); setBusy(true)
    try { await registerUser(form); navigate('/login', { state: { registered: true } }) } catch (requestError) { setError(requestError.message) } finally { setBusy(false) }
  }

  return <main className="auth-shell"><section className="auth-card"><div className="auth-brand"><span className="brand-mark">i</span><span>ITSM Portal</span></div><p className="eyebrow">Get started</p><h1>Create your account</h1><p className="muted">Join your service desk workspace and report an incident.</p>{error && <div className="alert alert-error" role="alert">{error}</div>}<form onSubmit={submit} className="stack-form"><label>Full name<input name="name" autoComplete="name" placeholder="Alex Morgan" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label><label>Email address<input type="email" name="email" autoComplete="email" placeholder="you@company.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label><label>Password<input type="password" name="password" autoComplete="new-password" placeholder="Create a password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} minLength="8" required /></label><button className="button button-primary button-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'} <span>→</span></button></form><p className="auth-footer">Already have an account? <Link to="/login">Sign in</Link></p></section><aside className="auth-aside"><span className="aside-kicker">Your support, organized</span><h2>Turn interruptions into progress.</h2><p>Give your team the context they need to respond quickly and thoughtfully.</p></aside></main>
}

export default Register
