import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatAddress } from '../utils/web3'
import './PostCard.css'

function PostCard({ post, onLike, onComment, onShare }) {
  const [showComments, setShowComments] = useState(false)
  const [newComment, setNewComment] = useState('')

  const formatTimeAgo = (timestamp) => {
    const now = new Date()
    const postTime = new Date(timestamp)
    const diffInSeconds = Math.floor((now - postTime) / 1000)

    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    return `${Math.floor(diffInSeconds / 86400)}d ago`
  }

  const handleLike = () => {
    onLike(post.id)
  }

  const handleComment = () => {
    if (newComment.trim()) {
      onComment(post.id, newComment)
      setNewComment('')
    }
  }

  const handleShare = () => {
    onShare(post.id)
  }

  return (
    <div className="post-card">
      <div className="post-header">
        <div className="author-info">
          <img 
            src={post.author.avatar} 
            alt={post.author.username}
            className="author-avatar"
          />
          <div className="author-details">
            <div className="author-name">
              <Link to={`/profile/${post.author.address}`} className="author-link">
                @{post.author.username}
              </Link>
              <span className="author-address">
                {formatAddress(post.author.address)}
              </span>
            </div>
            <div className="post-time">
              {formatTimeAgo(post.timestamp)}
            </div>
          </div>
        </div>
        <div className="post-tokens">
          <span className="token-icon">🪙</span>
          <span className="token-amount">{post.tokens}</span>
        </div>
      </div>

      <div className="post-content">
        <p>{post.content}</p>
      </div>

      <div className="post-actions">
        <button 
          className={`action-btn like-btn ${post.liked ? 'liked' : ''}`}
          onClick={handleLike}
        >
          <span className="action-icon">❤️</span>
          <span className="action-count">{post.likes}</span>
        </button>

        <button 
          className="action-btn comment-btn"
          onClick={() => setShowComments(!showComments)}
        >
          <span className="action-icon">💬</span>
          <span className="action-count">{post.comments}</span>
        </button>

        <button 
          className="action-btn share-btn"
          onClick={handleShare}
        >
          <span className="action-icon">🔄</span>
          <span className="action-count">{post.shares}</span>
        </button>

        <button className="action-btn tip-btn">
          <span className="action-icon">💰</span>
          <span className="action-text">Tip</span>
        </button>
      </div>

      {showComments && (
        <div className="comments-section">
          <div className="comment-input">
            <input
              type="text"
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="input"
            />
            <button 
              onClick={handleComment}
              className="btn btn-primary btn-sm"
              disabled={!newComment.trim()}
            >
              Comment
            </button>
          </div>
          
          <div className="comments-list">
            <div className="comment">
              <img 
                src="https://api.dicebear.com/5.x/avataaars/svg?seed=commenter1"
                alt="Commenter"
                className="comment-avatar"
              />
              <div className="comment-content">
                <div className="comment-author">@crypto_enthusiast</div>
                <div className="comment-text">Great post! This is exactly what we need in the space.</div>
                <div className="comment-time">2h ago</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PostCard
