import { useEffect, useMemo, useState } from 'react'
import Navbar from '../components/Navbar'
import { getAuditLogs } from '../services/api'

const dateFormat = (value) => value ? new Date(value).toLocaleString() : '—'

function AuditLogs() {
  const [logs, setLogs] = useState([])
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => { getAuditLogs().then(setLogs).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false)) }, [])
  const actions = useMemo(() => [...new Set(logs.map((entry) => entry.action))].sort(), [logs])
  const visibleLogs = useMemo(() => logs.filter((entry) => {
    const haystack = `${entry.action} ${entry.description || ''} ${entry.user_name || ''} ${entry.user_email || ''} ${entry.entity_type || ''} ${entry.entity_id || ''}`.toLowerCase()
    return haystack.includes(search.toLowerCase()) && (action === 'ALL' || entry.action === action)
  }), [logs, search, action])
  return <><Navbar /><main className="app-shell"><section className="page-heading"><div><p className="eyebrow">Administration</p><h1>Audit log</h1><p className="muted">Review security and operational changes made across the service desk.</p></div><span className="role-badge">{visibleLogs.length} shown</span></section>{error && <div className="alert alert-error">{error}</div>}<section className="content-panel"><div className="user-filters"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search audit activity…" aria-label="Search audit activity" /><select value={action} onChange={(event) => setAction(event.target.value)} aria-label="Filter audit actions"><option value="ALL">All actions</option>{actions.map((value) => <option value={value} key={value}>{value.replaceAll('_', ' ')}</option>)}</select></div>{loading ? <div className="loading-state">Loading audit activity…</div> : visibleLogs.length ? <div className="audit-table">{visibleLogs.map((entry) => <div className="audit-row" key={entry.id}><div><strong>{entry.action.replaceAll('_', ' ')}</strong><small>{entry.entity_type || 'SYSTEM'}{entry.entity_id ? ` #${entry.entity_id}` : ''}</small></div><span>{entry.description || 'Activity recorded'}</span><div><strong>{entry.user_name}</strong><small>{entry.user_email}</small></div><time>{dateFormat(entry.created_at)}</time></div>)}</div> : <div className="empty-state"><h3>No audit entries found</h3><p>Changes made by Admins and support agents will appear here.</p></div>}</section></main></>
}

export default AuditLogs
