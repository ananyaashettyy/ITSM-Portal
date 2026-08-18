import { Link, NavLink, useNavigate } from 'react-router-dom'
import Notifications from './Notifications'

function Navbar() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  return (
    <header className="topbar">
      <Link className="brand" to="/dashboard"><span className="brand-mark">i</span><span>ITSM Portal</span></Link>
      <nav className="nav-links" aria-label="Main navigation">
        <NavLink to="/dashboard">Overview</NavLink>
        <NavLink to="/tickets">Tickets</NavLink>
        {['ADMIN', 'AGENT'].includes(user?.role) && <NavLink to="/analytics">Analytics</NavLink>}
        {['ADMIN', 'AGENT'].includes(user?.role) && <NavLink to="/reports">Reports</NavLink>}
        <NavLink to="/knowledge">Knowledge Base</NavLink>
        {['ADMIN', 'AGENT'].includes(user?.role) && <NavLink to="/knowledge/new">Write article</NavLink>}
        {user?.role === 'ADMIN' && <NavLink to="/users">Users</NavLink>}
        {user?.role === 'ADMIN' && <NavLink to="/audit">Audit</NavLink>}
        <NavLink className="nav-action" to="/tickets/new">New incident <span>+</span></NavLink>
      </nav>
      <div className="account">
        <Notifications />
        <div className="avatar">{user?.name?.slice(0, 1).toUpperCase() || '?'}</div>
        <div className="account-copy"><strong>{user?.name || 'Account'}</strong><span>{user?.role || 'USER'}</span></div>
        <button className="icon-button" onClick={logout} aria-label="Log out" title="Log out">↪</button>
      </div>
    </header>
  )
}

export default Navbar
