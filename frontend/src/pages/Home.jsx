import React, { useState, useEffect } from 'react'
import { useWeb3 } from '../contexts/Web3Context'
import { useAuth } from '../contexts/AuthContext'
import PostCard from '../components/PostCard'
import CreatePost from '../components/CreatePost'
import './Home.css'

function Home() {
  const { isConnected } = useWeb3()
  const { user } = useAuth()
  const [posts, setPosts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [showCreatePost, setShowCreatePost] = useState(false)

  useEffect(() => {
    loadPosts()
  }, [])

  const loadPosts = async () => {
    try {
      setIsLoading(true)
      // Mock data for now - in real app, fetch from blockchain/backend
      const mockPosts = [
        {
          id: 1,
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
        },
        {
          id: 2,
          author: {
            address: '0x9876...5432',
            username: 'nft_artist',
            avatar: 'https://api.dicebear.com/5.x/avataaars/svg?seed=nft_artist',
          },
          content: 'Working on my latest NFT collection inspired by blockchain technology. Each piece represents a different aspect of decentralization. Can\'t wait to share the final results!',
          timestamp: new Date(Date.now() - 7200000).toISOString(),
          likes: 28,
          comments: 15,
          shares: 7,
          tokens: '8.3',
          liked: true,
        },
        {
          id: 3,
          author: {
            address: '0x5555...7777',
            username: 'web3_builder',
            avatar: 'https://api.dicebear.com/5.x/avataaars/svg?seed=web3_builder',
          },
          content: 'The future of social media is decentralized! No more data harvesting, no more shadow banning. Users own their content and relationships. This is the revolution we need!',
          timestamp: new Date(Date.now() - 10800000).toISOString(),
          likes: 67,
          comments: 23,
          shares: 12,
          tokens: '15.7',
          liked: false,
        },
      ]
      setPosts(mockPosts)
    } catch (error) {
      console.error('Failed to load posts:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handlePostCreated = (newPost) => {
    setPosts([newPost, ...posts])
    setShowCreatePost(false)
  }

  const handleLike = async (postId) => {
    // In real app, this would interact with smart contracts
    setPosts(posts.map(post => 
      post.id === postId 
        ? { ...post, liked: !post.liked, likes: post.liked ? post.likes - 1 : post.likes + 1 }
        : post
    ))
  }

  const handleComment = async (postId, comment) => {
    // In real app, this would interact with smart contracts
    console.log('Comment on post', postId, ':', comment)
  }

  const handleShare = async (postId) => {
    // In real app, this would interact with smart contracts
    setPosts(posts.map(post => 
      post.id === postId 
        ? { ...post, shares: post.shares + 1 }
        : post
    ))
  }

  if (!isConnected) {
    return (
      <div className="home">
        <div className="container">
          <div className="welcome-section">
            <h1>Welcome to BlockSocial</h1>
            <p className="welcome-description">
              A decentralized social platform where you own your data and earn rewards 
              for your content and engagement.
            </p>
            <div className="features">
              <div className="feature">
                <div className="feature-icon">🔐</div>
                <h3>Decentralized Identity</h3>
                <p>Connect with your wallet, own your identity</p>
              </div>
              <div className="feature">
                <div className="feature-icon">💰</div>
                <h3>Token Rewards</h3>
                <p>Earn tokens for creating and engaging with content</p>
              </div>
              <div className="feature">
                <div className="feature-icon">🤝</div>
                <h3>Community Governance</h3>
                <p>Participate in platform decisions through DAO voting</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="home">
      <div className="container">
        <div className="home-header">
          <h1>Welcome back, {user?.displayName || 'User'}!</h1>
          <button 
            onClick={() => setShowCreatePost(true)}
            className="btn btn-primary"
          >
            Create Post
          </button>
        </div>

        {showCreatePost && (
          <CreatePost 
            onPostCreated={handlePostCreated}
            onCancel={() => setShowCreatePost(false)}
          />
        )}

        <div className="posts-section">
          <h2>Latest Posts</h2>
          {isLoading ? (
            <div className="loading">Loading posts...</div>
          ) : (
            <div className="posts-grid">
              {posts.map(post => (
                <PostCard
                  key={post.id}
                  post={post}
                  onLike={handleLike}
                  onComment={handleComment}
                  onShare={handleShare}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Home
