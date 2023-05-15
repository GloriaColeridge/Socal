import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useWeb3 } from '../contexts/Web3Context'
import PostCard from '../components/PostCard'
import './Profile.css'

function Profile() {
  const { user, updateProfile } = useAuth()
  const { isConnected } = useWeb3()
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({
    displayName: '',
    username: '',
    bio: '',
  })
  const [userPosts, setUserPosts] = useState([])

  useEffect(() => {
    if (user) {
      setEditData({
        displayName: user.displayName || '',
        username: user.username || '',
        bio: user.bio || '',
      })
      loadUserPosts()
    }
  }, [user])

  const loadUserPosts = async () => {
    // Mock data - in real app, fetch from blockchain/backend
    const mockPosts = [
      {
        id: 1,
        author: {
          address: user?.address,
          username: user?.username,
          avatar: user?.avatar,
        },
        content: 'Just joined BlockSocial! Excited to be part of the decentralized social revolution.',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        likes: 15,
        comments: 3,
        shares: 1,
        tokens: '5.2',
        liked: false,
      },
    ]
    setUserPosts(mockPosts)
  }

  const handleEdit = () => {
    setIsEditing(true)
  }

  const handleSave = async () => {
    await updateProfile(editData)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setEditData({
      displayName: user?.displayName || '',
      username: user?.username || '',
      bio: user?.bio || '',
    })
    setIsEditing(false)
  }

  const handleInputChange = (field, value) => {
    setEditData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  if (!isConnected) {
    return (
      <div className="profile">
        <div className="container">
          <div className="not-connected">
            <h1>Please connect your wallet to view your profile</h1>
            <p>Connect your wallet to access your profile and start using BlockSocial.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="profile">
      <div className="container">
        <div className="profile-header">
          <div className="profile-avatar">
            <img 
              src={user?.avatar} 
              alt="Profile" 
              className="avatar-image"
            />
            <button className="avatar-edit-btn">📷</button>
          </div>
          
          <div className="profile-info">
            <div className="profile-name">
              {isEditing ? (
                <input
                  type="text"
                  value={editData.displayName}
                  onChange={(e) => handleInputChange('displayName', e.target.value)}
                  className="input"
                  placeholder="Display Name"
                />
              ) : (
                <h1>{user?.displayName}</h1>
              )}
            </div>
            
            <div className="profile-username">
              {isEditing ? (
                <input
                  type="text"
                  value={editData.username}
                  onChange={(e) => handleInputChange('username', e.target.value)}
                  className="input"
                  placeholder="Username"
                />
              ) : (
                <span>@{user?.username}</span>
              )}
            </div>
            
            <div className="profile-bio">
              {isEditing ? (
                <textarea
                  value={editData.bio}
                  onChange={(e) => handleInputChange('bio', e.target.value)}
                  className="input bio-input"
                  placeholder="Tell us about yourself..."
                  rows="3"
                />
              ) : (
                <p>{user?.bio || 'No bio yet'}</p>
              )}
            </div>

            <div className="profile-actions">
              {isEditing ? (
                <div className="edit-actions">
                  <button onClick={handleSave} className="btn btn-primary">
                    Save Changes
                  </button>
                  <button onClick={handleCancel} className="btn btn-secondary">
                    Cancel
                  </button>
                </div>
              ) : (
                <button onClick={handleEdit} className="btn btn-primary">
                  Edit Profile
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="profile-stats">
          <div className="stat">
            <div className="stat-number">{user?.followers || 0}</div>
            <div className="stat-label">Followers</div>
          </div>
          <div className="stat">
            <div className="stat-number">{user?.following || 0}</div>
            <div className="stat-label">Following</div>
          </div>
          <div className="stat">
            <div className="stat-number">{user?.posts || 0}</div>
            <div className="stat-label">Posts</div>
          </div>
          <div className="stat">
            <div className="stat-number">{user?.tokens || '0'}</div>
            <div className="stat-label">Tokens</div>
          </div>
        </div>

        <div className="profile-posts">
          <h2>Your Posts</h2>
          {userPosts.length > 0 ? (
            <div className="posts-grid">
              {userPosts.map(post => (
                <PostCard
                  key={post.id}
                  post={post}
                  onLike={() => {}}
                  onComment={() => {}}
                  onShare={() => {}}
                />
              ))}
            </div>
          ) : (
            <div className="no-posts">
              <p>No posts yet. Create your first post to get started!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Profile
