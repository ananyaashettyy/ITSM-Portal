import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getNotifications, getUnreadNotificationCount, markNotificationRead } from '../services/api'

const dateFormat = (value) => value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : ''

function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')

  const loadNotifications = useCallback(async () => {
    try {
      const [items, count] = await Promise.all([getNotifications(), getUnreadNotificationCount()])
      setNotifications(items)
      setUnreadCount(Number(count.count || 0))
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }, [])

  useEffect(() => {
    loadNotifications()
    const interval = window.setInterval(loadNotifications, 60_000)
    return () => window.clearInterval(interval)
  }, [loadNotifications])

  const handleRead = async (id) => {
    try {
      await markNotificationRead(id)
      await loadNotifications()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return <div className="notification-wrapper">
    <button className="notification-button" type="button" onClick={() => setOpen((value) => !value)} aria-label="Notifications" aria-expanded={open}>
      <span aria-hidden="true">🔔</span>
      {unreadCount > 0 && <span className="notification-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </button>
    {open && <div className="notification-popover" role="dialog" aria-label="Notifications">
      <div className="notification-popover-heading"><strong>Notifications</strong>{unreadCount > 0 && <span>{unreadCount} unread</span>}</div>
      {error && <p className="notification-error">{error}</p>}
      {!notifications.length && !error ? <p className="notification-empty">No notifications yet.</p> : <div className="notification-list">
        {notifications.slice(0, 8).map((notification) => <div className={`notification-item${notification.is_read ? '' : ' unread'}`} key={notification.id}>
          {notification.ticket_id ? <Link to={`/tickets/${notification.ticket_id}`} onClick={() => handleRead(notification.id)}><strong>{notification.title}</strong><span>{notification.message}</span></Link> : <button type="button" onClick={() => handleRead(notification.id)}><strong>{notification.title}</strong><span>{notification.message}</span></button>}
          <small>{dateFormat(notification.created_at)}</small>
        </div>)}
      </div>}
      {notifications.length > 8 && <p className="notification-footnote">Showing the eight most recent notifications.</p>}
    </div>}
  </div>
}

export default Notifications
