import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useWeb3 } from '../contexts/Web3Context'
import PostCard from '../components/PostCard'
import './PostDetail.css'

function PostDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isConnected } = useWeb3()
  const [post, setPost] = useState(null)
  const [comments, setComments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [newComment, setNewComment] = useState('')

  useEffect(() => {
    loadPost()
  }, [id])

  const loadPost = async () => {
    try {
      setIsLoading(true)
      // Mock data - in real app, fetch from blockchain/backend
      const mockPost = {
        id: parseInt(id),
        author: {
          address: '0x1234...5678',
          username: 'crypto_creator',
          avatar: 'https://api.dicebear.com/5.x/avataaars/svg?seed=crypto_creator',
        },
        content: 'Just discovered this amazing new DeFi protocol! The yield farming opportunities are incredible. What do you think about the future of decentralized finance?',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        likes: 42,
        comments: 8,
        shares: 3,
        tokens: '12.5',
        liked: false,
      }
      setPost(mockPost)
      loadComments()
    } catch (error) {
      console.error('Failed to load post:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadComments = async () => {
    // Mock comments - in real app, fetch from blockchain/backend
    const mockComments = [
      {
        id: 1,
        author: {
          address: '0x9876...5432',
          username: 'defi_enthusiast',
          avatar: 'https://api.dicebear.com/5.x/avataaars/svg?seed=defi_enthusiast',
        },
        content: 'Great find! I\'ve been following this protocol for a while. The APY is really impressive.',
        timestamp: new Date(Date.now() - 1800000).toISOString(),
        likes: 5,
        liked: false,
      },
      {
        id: 2,
        author: {
          address: '0x5555...7777',
          username: 'yield_farmer',
          avatar: 'https://api.dicebear.com/5.x/avataaars/svg?seed=yield_farmer',
        },
        content: 'I\'ve been farming there for 2 weeks now. So far so good! The rewards are consistent.',
        timestamp: new Date(Date.now() - 900000).toISOString(),
        likes: 3,
        liked: true,
      },
    ]
    setComments(mockComments)
  }

  const handleLike = async (postId) => {
    if (post) {
      setPost({
        ...post,
        liked: !post.liked,
        likes: post.liked ? post.likes - 1 : post.likes + 1
      })
    }
  }

  const handleComment = async () => {
    if (!newComment.trim() || !isConnected) return

    try {
      const comment = {
        id: Date.now(),
        author: {
          address: '0x1111...2222',
          username: 'current_user',
          avatar: 'https://api.dicebear.com/5.x/avataaars/svg?seed=current_user',
        },
        content: newComment.trim(),
        timestamp: new Date().toISOString(),
        likes: 0,
        liked: false,
      }
      
      setComments([comment, ...comments])
      setNewComment('')
      
      if (post) {
        setPost({
          ...post,
          comments: post.comments + 1
        })
      }
    } catch (error) {
      console.error('Failed to add comment:', error)
    }
  }

  const handleShare = async () => {
    if (post) {
      setPost({
        ...post,
        shares: post.shares + 1
      })
    }
  }

  const handleCommentLike = async (commentId) => {
    setComments(comments.map(comment => 
      comment.id === commentId 
        ? { ...comment, liked: !comment.liked, likes: comment.liked ? comment.likes - 1 : comment.likes + 1 }
        : comment
    ))
  }

  if (isLoading) {
    return (
      <div className="post-detail">
        <div className="container">
          <div className="loading">Loading post...</div>
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="post-detail">
        <div className="container">
          <div className="not-found">
            <h1>Post not found</h1>
            <p>The post you're looking for doesn't exist or has been removed.</p>
            <button onClick={() => navigate('/')} className="btn btn-primary">
              Go Home
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="post-detail">
      <div className="container">
        <div className="post-detail-header">
          <button onClick={() => navigate('/')} className="back-btn">
            ← Back to Home
          </button>
        </div>

        <div className="post-detail-content">
          <PostCard
            post={post}
            onLike={handleLike}
            onComment={() => {}}
            onShare={handleShare}
          />

          <div className="comments-section">
            <h3>Comments ({comments.length})</h3>
            
            {isConnected ? (
              <div className="comment-form">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Write a comment..."
                  className="comment-input"
                  rows="3"
                />
                <button
                  onClick={handleComment}
                  className="btn btn-primary btn-sm"
                  disabled={!newComment.trim()}
                >
                  Comment
                </button>
              </div>
            ) : (
              <div className="login-prompt">
                <p>Please connect your wallet to comment</p>
              </div>
            )}

            <div className="comments-list">
              {comments.map(comment => (
                <div key={comment.id} className="comment">
                  <img 
                    src={comment.author.avatar} 
                    alt={comment.author.username}
                    className="comment-avatar"
                  />
                  <div className="comment-content">
                    <div className="comment-header">
                      <span className="comment-author">@{comment.author.username}</span>
                      <span className="comment-time">
                        {new Date(comment.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="comment-text">{comment.content}</div>
                    <div className="comment-actions">
                      <button
                        className={`comment-action ${comment.liked ? 'liked' : ''}`}
                        onClick={() => handleCommentLike(comment.id)}
                      >
                        <span>❤️</span>
                        <span>{comment.likes}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PostDetail
