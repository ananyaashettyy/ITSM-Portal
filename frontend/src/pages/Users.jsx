import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import { getUsers } from '../services/api'

function Users() {
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getUsers().then(setUsers).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false))
  }, [])

  return <><Navbar /><main className="app-shell"><section className="page-heading"><div><p className="eyebrow">Administration</p><h1>Users</h1><p className="muted">Review service desk members and their roles.</p></div></section>{error && <div className="alert alert-error">{error}</div>}{loading ? <div className="loading-state">Loading users…</div> : <section className="content-panel users-panel"><div className="users-table"><div className="users-row users-row-heading"><span>Name</span><span>Email</span><span>Role</span><span>Joined</span></div>{users.map((user) => <div className="users-row" key={user.id}><strong>{user.name}</strong><span>{user.email}</span><span className="role-badge">{user.role}</span><span>{new Date(user.created_at).toLocaleDateString()}</span></div>)}</div></section>}</main></>
}

export default Users
