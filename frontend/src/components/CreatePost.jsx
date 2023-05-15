import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import './CreatePost.css'

function CreatePost({ onPostCreated, onCancel }) {
  const { user } = useAuth()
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
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      onPostCreated(newPost)
      setContent('')
      setSelectedImage(null)
      setImagePreview(null)
    } catch (error) {
      console.error('Failed to create post:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="create-post-modal">
      <div className="create-post-content">
        <div className="create-post-header">
          <h3>Create New Post</h3>
          <button onClick={onCancel} className="close-btn">✕</button>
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
              rows="4"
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
                <span className="file-input-text">📷</span>
              </label>
              
              <button
                type="button"
                className="action-btn"
                title="Add GIF"
              >
                🎬
              </button>
              
              <button
                type="button"
                className="action-btn"
                title="Add Poll"
              >
                📊
              </button>
            </div>

            <div className="submit-actions">
              <button
                type="button"
                onClick={onCancel}
                className="btn btn-secondary btn-sm"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={!content.trim() && !selectedImage || isSubmitting}
              >
                {isSubmitting ? 'Publishing...' : 'Publish'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreatePost
