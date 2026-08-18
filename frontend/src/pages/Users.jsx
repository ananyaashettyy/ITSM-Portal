import { useEffect, useMemo, useState } from 'react'
import Navbar from '../components/Navbar'
import { getUser, getUsers, updateUserRole, updateUserStatus } from '../services/api'

const dateFormat = (value) => value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—'

function Users() {
  const currentUser = JSON.parse(localStorage.getItem('user') || 'null')
  const [users, setUsers] = useState([])
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(null)

  const loadUsers = async () => {
    try { setUsers(await getUsers()); setError('') } catch (requestError) { setError(requestError.message) } finally { setLoading(false) }
  }
  useEffect(() => { loadUsers() }, [])

  const filteredUsers = useMemo(() => users.filter((user) => {
    const term = search.trim().toLowerCase()
    return (!term || user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term)) && (roleFilter === 'ALL' || user.role === roleFilter) && (statusFilter === 'ALL' || (statusFilter === 'ACTIVE' ? user.is_active : !user.is_active))
  }), [users, search, roleFilter, statusFilter])

  const changeRole = async (id, role) => {
    setSaving(id); setError('')
    try { await updateUserRole(id, role); await loadUsers() } catch (requestError) { setError(requestError.message) } finally { setSaving(null) }
  }
  const changeStatus = async (user) => {
    if (!window.confirm(`Are you sure you want to ${user.is_active ? 'deactivate' : 'activate'} ${user.name}?`)) return
    setSaving(user.id); setError('')
    try { await updateUserStatus(user.id, !user.is_active); await loadUsers(); if (selected?.id === user.id) setSelected({ ...selected, is_active: !user.is_active }) } catch (requestError) { setError(requestError.message) } finally { setSaving(null) }
  }
  const showDetails = async (id) => {
    try { setSelected(await getUser(id)); setError('') } catch (requestError) { setError(requestError.message) }
  }

  return <><Navbar /><main className="app-shell"><section className="page-heading"><div><p className="eyebrow">Administration</p><h1>User management</h1><p className="muted">Search members, manage roles, and control account access.</p></div><span className="role-badge">{filteredUsers.length} shown</span></section>{error && <div className="alert alert-error">{error}</div>}<section className="content-panel"><div className="user-filters"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or email…" aria-label="Search users" /><select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} aria-label="Filter by role"><option value="ALL">All roles</option><option value="ADMIN">Admin</option><option value="AGENT">Agent</option><option value="USER">User</option></select><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status"><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></div>{loading ? <div className="loading-state">Loading users…</div> : <div className="users-table"><div className="users-row users-row-heading"><span>User</span><span>Role</span><span>Activity</span><span>Tickets</span><span>Actions</span></div>{filteredUsers.map((user) => <div className="users-row" key={user.id}><div><strong>{user.name}</strong><small>{user.email}</small></div><select value={user.role} disabled={saving === user.id || user.id === currentUser?.id} onChange={(event) => changeRole(user.id, event.target.value)} aria-label={`Role for ${user.name}`}><option value="USER">USER</option><option value="AGENT">AGENT</option><option value="ADMIN">ADMIN</option></select><span className={user.is_active ? 'active-status' : 'inactive-status'}>{user.is_active ? 'Active' : 'Inactive'}</span><span>{user.ticket_count || 0} created · {user.assigned_ticket_count || 0} assigned · {user.resolved_ticket_count || 0} resolved</span><div className="user-actions"><button className="button button-ghost" type="button" onClick={() => showDetails(user.id)}>Details</button><button className="button button-secondary" type="button" disabled={saving === user.id || user.id === currentUser?.id} onClick={() => changeStatus(user)}>{user.is_active ? 'Deactivate' : 'Activate'}</button></div></div>)}</div>}</section>{selected && <section className="content-panel user-detail-panel"><div className="section-heading"><div><h2>{selected.name}</h2><p className="muted">{selected.email} · {selected.role} · {selected.is_active ? 'Active' : 'Inactive'}</p></div><button className="button button-ghost" type="button" onClick={() => setSelected(null)}>Close</button></div><div className="user-detail-stats"><span><strong>{selected.ticket_count || 0}</strong> tickets created</span><span><strong>{selected.assigned_ticket_count || 0}</strong> tickets assigned</span><span><strong>{selected.resolved_ticket_count || 0}</strong> resolved</span><span>Joined {dateFormat(selected.created_at)}</span></div><h3>Recent activity</h3>{selected.recent_activity?.length ? <div className="user-activity">{selected.recent_activity.map((activity) => <div key={activity.id}><strong>{activity.event_type.replaceAll('_', ' ')}</strong><span>Ticket #{activity.ticket_id} · {activity.comment || 'Workflow action'}</span><small>{dateFormat(activity.changed_at)}</small></div>)}</div> : <p className="muted">No recent ticket activity.</p>}</section>}</main></>
}

export default Users
