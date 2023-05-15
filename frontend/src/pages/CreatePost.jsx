import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useWeb3 } from '../contexts/Web3Context'
import './CreatePost.css'

function CreatePost() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { isConnected } = useWeb3()
  const [content, setContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)

  const handleImageSelect = (event) => {
    const file = event.target.files[0]
    if (file) {
      setSelectedImage(file)
      const reader = new FileReader()
      reader.onload = (e) => setImagePreview(e.target.result)
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!content.trim() && !selectedImage) return

    try {
      setIsSubmitting(true)
      
      // In a real app, this would:
      // 1. Upload image to IPFS
      // 2. Create post transaction on blockchain
      // 3. Wait for transaction confirmation
      
      const newPost = {
        id: Date.now(),
        author: {
          address: user?.address,
          username: user?.username,
          avatar: user?.avatar,
        },
        content: content.trim(),
        image: imagePreview,
        timestamp: new Date().toISOString(),
        likes: 0,
        comments: 0,
        shares: 0,
        tokens: '0',
        liked: false,
      }

      // Simulate blockchain transaction delay
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      console.log('Post created:', newPost)
      navigate('/')
    } catch (error) {
      console.error('Failed to create post:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    navigate('/')
  }

  if (!isConnected) {
    return (
      <div className="create-post">
        <div className="container">
          <div className="not-connected">
            <h1>Please connect your wallet to create posts</h1>
            <p>Connect your wallet to start sharing content on BlockSocial.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="create-post">
      <div className="container">
        <div className="create-post-header">
          <h1>Create New Post</h1>
          <p>Share your thoughts with the community</p>
        </div>

        <form onSubmit={handleSubmit} className="create-post-form">
          <div className="post-author">
            <img 
              src={user?.avatar} 
              alt="Author" 
              className="author-avatar"
            />
            <div className="author-info">
              <div className="author-name">{user?.displayName}</div>
              <div className="author-username">@{user?.username}</div>
            </div>
          </div>

          <div className="post-content">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's on your mind?"
              className="content-textarea"
              rows="6"
              maxLength="500"
            />
            <div className="character-count">
              {content.length}/500
            </div>
          </div>

          {imagePreview && (
            <div className="image-preview">
              <img src={imagePreview} alt="Preview" className="preview-image" />
              <button
                type="button"
                onClick={() => {
                  setSelectedImage(null)
                  setImagePreview(null)
                }}
                className="remove-image-btn"
              >
                ✕
              </button>
            </div>
          )}

          <div className="post-actions">
            <div className="action-buttons">
              <label className="file-input-label">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="file-input"
                />
                <span className="file-input-text">📷 Add Image</span>
              </label>
              
              <button
                type="button"
                className="action-btn"
                title="Add GIF"
              >
                🎬 GIF
              </button>
              
              <button
                type="button"
                className="action-btn"
                title="Add Poll"
              >
                📊 Poll
              </button>
            </div>

            <div className="submit-actions">
              <button
                type="button"
                onClick={handleCancel}
                className="btn btn-secondary"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!content.trim() && !selectedImage || isSubmitting}
              >
                {isSubmitting ? 'Publishing...' : 'Publish Post'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreatePost
