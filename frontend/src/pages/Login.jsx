import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { loginUser } from '../services/api'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const data = await loginUser(form)
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      navigate(location.state?.from || '/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally { setBusy(false) }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-brand"><span className="brand-mark">i</span><span>ITSM Portal</span></div>
        <p className="eyebrow">Service desk workspace</p>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to manage incidents and keep work moving.</p>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <form onSubmit={submit} className="stack-form">
          <label>Email address<input type="email" name="email" autoComplete="email" placeholder="you@company.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
          <label>Password<input type="password" name="password" autoComplete="current-password" placeholder="Enter your password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
          <button className="button button-primary button-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <span>→</span></button>
        </form>
        <p className="auth-footer">New to the service desk? <Link to="/register">Create an account</Link></p>
      </section>
      <aside className="auth-aside"><span className="aside-kicker">One place for every incident</span><h2>Resolve issues with clarity.</h2><p>Track ownership, priority, SLA, and resolution from the first report to closure.</p><div className="aside-flow"><span>Report</span><i>→</i><span>Resolve</span><i>→</i><span>Close</span></div></aside>
    </main>
  )
}

export default Login
