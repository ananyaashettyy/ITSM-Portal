import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Navbar from '../components/Navbar'
import { getAnalyticsOverview } from '../services/api'

const chartColors = ['#1769e0', '#13a67a', '#d28b23', '#cb4a4a', '#7657c9', '#3d8ca8', '#d25f8a']
const label = (value) => String(value || '').replaceAll('_', ' ')

function Analytics() {
  const [days, setDays] = useState('all')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    getAnalyticsOverview(days).then((result) => { if (active) { setData(result); setError('') } }).catch((requestError) => { if (active) setError(requestError.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [days])

  const statusCount = (status) => Number(data?.statusDistribution?.find((item) => item.status === status)?.count || 0)

  return <><Navbar /><main className="app-shell analytics-page"><section className="page-heading analytics-heading"><div><p className="eyebrow">Operations intelligence</p><h1>ITSM Analytics</h1><p className="muted">Understand ticket volume, SLA health, and support workload.</p></div><label className="analytics-period">Time period<select value={days} onChange={(event) => setDays(event.target.value)}><option value="all">All time</option><option value="1">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></label></section>{error && <div className="alert alert-error">{error}</div>}{loading ? <div className="loading-state">Loading analytics…</div> : data ? <><section className="analytics-cards"><div className="analytics-card blue"><span>Total tickets</span><strong>{data.totalTickets}</strong><small>Tickets in selected period</small></div><div className="analytics-card amber"><span>Open tickets</span><strong>{statusCount('OPEN')}</strong><small>Waiting to be handled</small></div><div className="analytics-card green"><span>Resolved</span><strong>{statusCount('RESOLVED') + statusCount('CLOSED')}</strong><small>Resolved or closed</small></div><div className="analytics-card red"><span>SLA breached</span><strong>{data.sla.breached}</strong><small>Active tickets past deadline</small></div><div className="analytics-card amber"><span>SLA at risk</span><strong>{data.sla.at_risk}</strong><small>Due within one hour</small></div><div className="analytics-card purple"><span>Avg resolution</span><strong>{Number(data.avgResolutionHours).toFixed(2)}<small>hrs</small></strong><small>For resolved tickets</small></div><div className="analytics-card green"><span>SLA compliance</span><strong>{Number(data.slaCompliance).toFixed(2)}<small>%</small></strong><small>Resolved within SLA</small></div></section><section className="analytics-charts"><article className="analytics-panel"><div className="analytics-panel-heading"><div><h2>Tickets by status</h2><p>Current workflow distribution</p></div></div>{data.statusDistribution.length ? <div className="chart-frame"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.statusDistribution} dataKey="count" nameKey="status" cx="50%" cy="46%" outerRadius="70%" label={({ status, percent }) => `${label(status)} ${(percent * 100).toFixed(0)}%`}>{data.statusDistribution.map((item, index) => <Cell key={item.status} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip formatter={(value) => [value, 'Tickets']} /><Legend formatter={(value) => label(value)} /></PieChart></ResponsiveContainer></div> : <div className="chart-empty">No ticket data for this period.</div>}</article><article className="analytics-panel"><div className="analytics-panel-heading"><div><h2>Priority breakdown</h2><p>Where support demand is concentrated</p></div></div>{data.priorityDistribution.length ? <div className="chart-frame"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.priorityDistribution} margin={{ top: 10, right: 18, left: -18, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="priority" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="count" name="Tickets" fill="#1769e0" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div> : <div className="chart-empty">No priority data for this period.</div>}</article><article className="analytics-panel analytics-panel-wide"><div className="analytics-panel-heading"><div><h2>Agent workload</h2><p>Assigned tickets by support agent</p></div></div>{data.agentWorkload.length ? <div className="chart-frame"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.agentWorkload} margin={{ top: 10, right: 22, left: -18, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="assigned_tickets" name="Assigned tickets" fill="#13a67a" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div> : <div className="chart-empty">No agent workload data yet.</div>}</article></section></> : null}</main></>
}

export default Analytics
