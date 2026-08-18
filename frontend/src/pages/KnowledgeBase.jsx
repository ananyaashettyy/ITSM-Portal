import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { getKnowledgeArticles } from '../services/api'

function KnowledgeBase() {
  const [articles, setArticles] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      try {
        setLoading(true)
        const data = await getKnowledgeArticles(search)
        if (active) { setArticles(data); setError('') }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }, search ? 250 : 0)
    return () => { active = false; window.clearTimeout(timer) }
  }, [search])

  return <><Navbar /><main className="app-shell knowledge-page"><section className="knowledge-header"><p className="eyebrow">Self-service support</p><h1>Knowledge Base</h1><p className="muted">Find a solution before creating a support ticket.</p><label className="knowledge-search"><span aria-hidden="true">⌕</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search for a problem or solution..." aria-label="Search knowledge base" /></label></section>{error && <div className="alert alert-error">{error}</div>}{loading ? <div className="loading-state">Searching knowledge articles…</div> : articles.length ? <section className="article-grid">{articles.map((article) => <Link key={article.id} to={`/knowledge/${article.id}`} className="article-card"><span className="article-category">{article.category}</span><h2>{article.title}</h2><p>{article.content.length > 155 ? `${article.content.slice(0, 155)}…` : article.content}</p><small>{article.view_count} views · {article.helpful_count} found helpful</small></Link>)}</section> : <section className="empty-state knowledge-empty"><span className="empty-icon">⌕</span><h3>No articles found</h3><p>Try a different search or create an incident for your support team.</p><Link className="button button-secondary" to="/tickets/new">Create an incident</Link></section>}</main></>
}

export default KnowledgeBase
