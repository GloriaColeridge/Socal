const request = require('supertest')
const app = require('../src/index')
const User = require('../src/models/User')
const Post = require('../src/models/Post')

describe('Post Routes', () => {
  let token
  let userId

  beforeEach(async () => {
    // Clean up database
    await User.deleteMany({})
    await Post.deleteMany({})

    // Create and login a test user
    const userData = {
      address: '0x1234567890123456789012345678901234567890',
      username: 'testuser',
      displayName: 'Test User',
      bio: 'Test bio'
    }

    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send(userData)

    token = registerResponse.body.data.token
    userId = registerResponse.body.data.user.id
  })

  describe('POST /api/posts', () => {
    it('should create a new post successfully', async () => {
      const postData = {
        content: 'This is a test post',
        hashtags: ['test', 'blockchain'],
        visibility: 'public'
      }

      const response = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .send(postData)
        .expect(201)

      expect(response.body.success).toBe(true)
      expect(response.body.data.post.content).toBe(postData.content)
      expect(response.body.data.post.author).toBe(userId)
    })

    it('should not create post without content', async () => {
      const postData = {
        hashtags: ['test']
      }

      const response = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .send(postData)
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Post content is required')
    })

    it('should not create post with content too long', async () => {
      const longContent = 'a'.repeat(2001) // Exceeds 2000 character limit

      const postData = {
        content: longContent
      }

      const response = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .send(postData)
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Post content too long (max 2000 characters)')
    })

    it('should not create post without authentication', async () => {
      const postData = {
        content: 'This is a test post'
      }

      const response = await request(app)
        .post('/api/posts')
        .send(postData)
        .expect(401)

      expect(response.body.success).toBe(false)
    })
  })

  describe('GET /api/posts', () => {
    beforeEach(async () => {
      // Create some test posts
      const posts = [
        {
          author: userId,
          content: 'First test post',
          hashtags: ['test']
        },
        {
          author: userId,
          content: 'Second test post',
          hashtags: ['blockchain']
        }
      ]

      await Post.insertMany(posts)
    })

    it('should get all posts successfully', async () => {
      const response = await request(app)
        .get('/api/posts')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.posts).toHaveLength(2)
      expect(response.body.data.pagination).toBeDefined()
    })

    it('should get posts with pagination', async () => {
      const response = await request(app)
        .get('/api/posts?page=1&limit=1')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.posts).toHaveLength(1)
      expect(response.body.data.pagination.current).toBe(1)
    })
  })

  describe('GET /api/posts/:id', () => {
    let postId

    beforeEach(async () => {
      const post = await Post.create({
        author: userId,
        content: 'Test post for single get',
        hashtags: ['test']
      })
      postId = post._id
    })

    it('should get single post successfully', async () => {
      const response = await request(app)
        .get(`/api/posts/${postId}`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.post._id).toBe(postId.toString())
      expect(response.body.data.post.content).toBe('Test post for single get')
    })

    it('should return 404 for non-existent post', async () => {
      const fakeId = '507f1f77bcf86cd799439011'
      const response = await request(app)
        .get(`/api/posts/${fakeId}`)
        .expect(404)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Post not found')
    })
  })

  describe('PUT /api/posts/:id', () => {
    let postId

    beforeEach(async () => {
      const post = await Post.create({
        author: userId,
        content: 'Original content',
        hashtags: ['test']
      })
      postId = post._id
    })

    it('should update post successfully', async () => {
      const updateData = {
        content: 'Updated content',
        hashtags: ['updated', 'test']
      }

      const response = await request(app)
        .put(`/api/posts/${postId}`)
        .set('Authorization', `Bearer ${token}`)
        .send(updateData)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.post.content).toBe(updateData.content)
    })

    it('should not update post by another user', async () => {
      // Create another user
      const anotherUser = await User.create({
        address: '0x0987654321098765432109876543210987654321',
        username: 'anotheruser',
        displayName: 'Another User'
      })

      const anotherUserToken = 'another-user-token' // In real test, would get from login

      const updateData = {
        content: 'Hacked content'
      }

      const response = await request(app)
        .put(`/api/posts/${postId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send(updateData)
        .expect(403)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Not authorized to update this post')
    })
  })

  describe('DELETE /api/posts/:id', () => {
    let postId

    beforeEach(async () => {
      const post = await Post.create({
        author: userId,
        content: 'Post to be deleted',
        hashtags: ['test']
      })
      postId = post._id
    })

    it('should delete post successfully', async () => {
      const response = await request(app)
        .delete(`/api/posts/${postId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.message).toBe('Post deleted successfully')

      // Verify post is soft deleted
      const deletedPost = await Post.findById(postId)
      expect(deletedPost.isDeleted).toBe(true)
    })
  })

  describe('POST /api/posts/:id/like', () => {
    let postId

    beforeEach(async () => {
      const post = await Post.create({
        author: userId,
        content: 'Post to be liked',
        hashtags: ['test']
      })
      postId = post._id
    })

    it('should like post successfully', async () => {
      const response = await request(app)
        .post(`/api/posts/${postId}/like`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.message).toBe('Post liked successfully')
      expect(response.body.likes).toBe(1)
    })

    it('should not like non-existent post', async () => {
      const fakeId = '507f1f77bcf86cd799439011'
      const response = await request(app)
        .post(`/api/posts/${fakeId}/like`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Post not found')
    })
  })

  describe('GET /api/posts/trending', () => {
    beforeEach(async () => {
      // Create posts with different engagement scores
      const posts = [
        {
          author: userId,
          content: 'High engagement post',
          hashtags: ['trending'],
          totalLikes: 100,
          totalComments: 50,
          totalShares: 25
        },
        {
          author: userId,
          content: 'Low engagement post',
          hashtags: ['test'],
          totalLikes: 5,
          totalComments: 2,
          totalShares: 1
        }
      ]

      await Post.insertMany(posts)
    })

    it('should get trending posts successfully', async () => {
      const response = await request(app)
        .get('/api/posts/trending')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.posts).toHaveLength(2)
    })
  })

  describe('GET /api/posts/search', () => {
    beforeEach(async () => {
      const posts = [
        {
          author: userId,
          content: 'Blockchain technology is amazing',
          hashtags: ['blockchain', 'technology']
        },
        {
          author: userId,
          content: 'Web3 development is the future',
          hashtags: ['web3', 'development']
        }
      ]

      await Post.insertMany(posts)
    })

    it('should search posts by content', async () => {
      const response = await request(app)
        .get('/api/posts/search?q=blockchain')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.posts).toHaveLength(1)
      expect(response.body.data.posts[0].content).toContain('blockchain')
    })

    it('should search posts by hashtag', async () => {
      const response = await request(app)
        .get('/api/posts/search?q=web3')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.posts).toHaveLength(1)
      expect(response.body.data.posts[0].hashtags).toContain('web3')
    })

    it('should return empty results for non-matching query', async () => {
      const response = await request(app)
        .get('/api/posts/search?q=nonexistent')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.posts).toHaveLength(0)
    })
  })
})
