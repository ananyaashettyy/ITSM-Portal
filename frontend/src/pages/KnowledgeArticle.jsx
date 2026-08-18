import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { getKnowledgeArticle, submitKnowledgeFeedback } from '../services/api'

function KnowledgeArticle() {
  const { id } = useParams()
  const [article, setArticle] = useState(null)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [myFeedback, setMyFeedback] = useState(null)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let active = true
    setArticle(null)
    setError('')
    setMyFeedback(null)
    getKnowledgeArticle(id).then((data) => { if (active) setArticle(data) }).catch((requestError) => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [id])

  const handleFeedback = async (isHelpful) => {
    setSending(true); setFeedback('')
    try {
      await submitKnowledgeFeedback(id, isHelpful)
      setFeedback('Thanks — your feedback helps us improve this article.')
      setArticle((current) => {
        if (!current || myFeedback === isHelpful) return current
        return {
          ...current,
          helpful_count: Number(current.helpful_count) + (isHelpful ? 1 : myFeedback === true ? -1 : 0),
          not_helpful_count: Number(current.not_helpful_count) + (isHelpful ? (myFeedback === false ? -1 : 0) : 1),
        }
      })
      setMyFeedback(isHelpful)
    } catch (requestError) { setFeedback(requestError.message) } finally { setSending(false) }
  }

  return <><Navbar /><main className="app-shell narrow-shell"><Link className="back-link" to="/knowledge">← Back to Knowledge Base</Link>{error ? <div className="alert alert-error">{error}</div> : !article ? <div className="loading-state">Loading article…</div> : <article className="knowledge-article"><span className="article-category">{article.category}</span><h1>{article.title}</h1><p className="article-meta">By {article.author_name} · {article.view_count} views</p><div className="article-content">{article.content}</div>{article.tags && <div className="article-tags">{article.tags.split(',').map((tag) => <span key={tag}>{tag.trim()}</span>)}</div>}<div className="article-feedback"><strong>Was this article helpful?</strong><div><button className="button button-secondary" type="button" disabled={sending} onClick={() => handleFeedback(true)}>Yes</button><button className="button button-ghost" type="button" disabled={sending} onClick={() => handleFeedback(false)}>No</button></div>{feedback && <p className={feedback.startsWith('Thanks') ? 'feedback-success' : 'feedback-error'}>{feedback}</p>}</div><div className="article-next-step"><p>Still need help?</p><Link className="button button-primary" to="/tickets/new">Create an incident →</Link></div></article>}</main></>
}

export default KnowledgeArticle
