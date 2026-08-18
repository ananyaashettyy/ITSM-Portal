import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { getKnowledgeArticles } from '../services/api'

function KnowledgeBase() {
  const [articles, setArticles] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('ALL')
  const [sort, setSort] = useState('recent')
  const [categories, setCategories] = useState(['Account', 'Access', 'Hardware', 'Network', 'Software'])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      setLoading(true)
      setError('')
      getKnowledgeArticles(search, { category, sort }).then((data) => {
        if (!active) return
        setArticles(data)
        setCategories((current) => [...new Set([...current, ...data.map((article) => article.category)])].sort())
      }).catch((requestError) => { if (active) setError(requestError.message) }).finally(() => { if (active) setLoading(false) })
    }, search ? 250 : 0)
    return () => { active = false; clearTimeout(timer) }
  }, [search, category, sort])

  const resultLabel = useMemo(() => `${articles.length} ${articles.length === 1 ? 'article' : 'articles'}`, [articles.length])
  return <><Navbar /><main className="app-shell knowledge-page"><section className="knowledge-header"><p className="eyebrow">Self-service support</p><h1>Knowledge Base</h1><p className="muted">Find a solution before creating a support ticket.</p><label className="knowledge-search"><span aria-hidden="true">⌕</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search for a problem or solution..." aria-label="Search knowledge base" /></label></section><section className="knowledge-toolbar"><span className="muted">{resultLabel}</span><div><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter knowledge articles by category"><option value="ALL">All categories</option>{categories.map((value) => <option value={value} key={value}>{value}</option>)}</select><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort knowledge articles"><option value="recent">Most recent</option><option value="popular">Most viewed</option><option value="helpful">Most helpful</option></select></div></section>{error && <div className="alert alert-error">{error}</div>}{loading ? <div className="loading-state">Searching knowledge articles…</div> : articles.length ? <section className="article-grid">{articles.map((article) => <Link key={article.id} to={`/knowledge/${article.id}`} className="article-card"><span className="article-category">{article.category}</span><h2>{article.title}</h2><p>{article.content.length > 155 ? `${article.content.slice(0, 155)}…` : article.content}</p><small>{article.view_count} views · {Number(article.helpful_percent || 0).toFixed(0)}% found helpful</small></Link>)}</section> : <section className="empty-state knowledge-empty"><span className="empty-icon">⌕</span><h3>No articles found</h3><p>Try a different search or create an incident for your support team.</p><Link className="button button-secondary" to="/tickets/new">Create an incident</Link></section>}</main></>
}

export default KnowledgeBase
