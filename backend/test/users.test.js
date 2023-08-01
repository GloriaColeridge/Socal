const request = require('supertest')
const app = require('../src/index')
const User = require('../src/models/User')

describe('User Routes', () => {
  let token
  let userId
  let anotherUserId

  beforeEach(async () => {
    // Clean up database
    await User.deleteMany({})

    // Create test users
    const userData1 = {
      address: '0x1234567890123456789012345678901234567890',
      username: 'testuser',
      displayName: 'Test User',
      bio: 'Test bio'
    }

    const userData2 = {
      address: '0x0987654321098765432109876543210987654321',
      username: 'anotheruser',
      displayName: 'Another User',
      bio: 'Another bio'
    }

    const registerResponse1 = await request(app)
      .post('/api/auth/register')
      .send(userData1)

    const registerResponse2 = await request(app)
      .post('/api/auth/register')
      .send(userData2)

    token = registerResponse1.body.data.token
    userId = registerResponse1.body.data.user.id
    anotherUserId = registerResponse2.body.data.user.id
  })

  describe('GET /api/users', () => {
    it('should get all users successfully', async () => {
      const response = await request(app)
        .get('/api/users')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.users).toHaveLength(2)
      expect(response.body.data.pagination).toBeDefined()
    })

    it('should get users with pagination', async () => {
      const response = await request(app)
        .get('/api/users?page=1&limit=1')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.users).toHaveLength(1)
      expect(response.body.data.pagination.current).toBe(1)
    })
  })

  describe('GET /api/users/:id', () => {
    it('should get single user successfully', async () => {
      const response = await request(app)
        .get(`/api/users/${userId}`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.user._id).toBe(userId)
      expect(response.body.data.user.username).toBe('testuser')
    })

    it('should return 404 for non-existent user', async () => {
      const fakeId = '507f1f77bcf86cd799439011'
      const response = await request(app)
        .get(`/api/users/${fakeId}`)
        .expect(404)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('User not found')
    })
  })

  describe('POST /api/users/:id/follow', () => {
    it('should follow user successfully', async () => {
      const response = await request(app)
        .post(`/api/users/${anotherUserId}/follow`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.message).toBe('User followed successfully')
      expect(response.body.followingCount).toBe(1)
      expect(response.body.followerCount).toBe(1)
    })

    it('should not follow yourself', async () => {
      const response = await request(app)
        .post(`/api/users/${userId}/follow`)
        .set('Authorization', `Bearer ${token}`)
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Cannot follow yourself')
    })

    it('should not follow non-existent user', async () => {
      const fakeId = '507f1f77bcf86cd799439011'
      const response = await request(app)
        .post(`/api/users/${fakeId}/follow`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('User not found')
    })

    it('should not follow without authentication', async () => {
      const response = await request(app)
        .post(`/api/users/${anotherUserId}/follow`)
        .expect(401)

      expect(response.body.success).toBe(false)
    })
  })

  describe('DELETE /api/users/:id/follow', () => {
    beforeEach(async () => {
      // Follow the user first
      await request(app)
        .post(`/api/users/${anotherUserId}/follow`)
        .set('Authorization', `Bearer ${token}`)
    })

    it('should unfollow user successfully', async () => {
      const response = await request(app)
        .delete(`/api/users/${anotherUserId}/follow`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.message).toBe('User unfollowed successfully')
      expect(response.body.followingCount).toBe(0)
      expect(response.body.followerCount).toBe(0)
    })

    it('should not unfollow user you are not following', async () => {
      // Try to unfollow again
      const response = await request(app)
        .delete(`/api/users/${anotherUserId}/follow`)
        .set('Authorization', `Bearer ${token}`)
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Not following this user')
    })
  })

  describe('GET /api/users/:id/followers', () => {
    beforeEach(async () => {
      // Create another user to follow the test user
      const followerData = {
        address: '0x1111111111111111111111111111111111111111',
        username: 'follower',
        displayName: 'Follower User'
      }

      const followerResponse = await request(app)
        .post('/api/auth/register')
        .send(followerData)

      const followerToken = followerResponse.body.data.token

      // Follow the test user
      await request(app)
        .post(`/api/users/${userId}/follow`)
        .set('Authorization', `Bearer ${followerToken}`)
    })

    it('should get user followers successfully', async () => {
      const response = await request(app)
        .get(`/api/users/${userId}/followers`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.followers).toHaveLength(1)
      expect(response.body.data.followers[0].username).toBe('follower')
    })
  })

  describe('GET /api/users/:id/following', () => {
    beforeEach(async () => {
      // Follow another user
      await request(app)
        .post(`/api/users/${anotherUserId}/follow`)
        .set('Authorization', `Bearer ${token}`)
    })

    it('should get user following successfully', async () => {
      const response = await request(app)
        .get(`/api/users/${userId}/following`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.following).toHaveLength(1)
      expect(response.body.data.following[0].username).toBe('anotheruser')
    })
  })

  describe('GET /api/users/search', () => {
    it('should search users by username', async () => {
      const response = await request(app)
        .get('/api/users/search?q=testuser')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.users).toHaveLength(1)
      expect(response.body.data.users[0].username).toBe('testuser')
    })

    it('should search users by display name', async () => {
      const response = await request(app)
        .get('/api/users/search?q=Another')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.users).toHaveLength(1)
      expect(response.body.data.users[0].displayName).toBe('Another User')
    })

    it('should return empty results for non-matching query', async () => {
      const response = await request(app)
        .get('/api/users/search?q=nonexistent')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.users).toHaveLength(0)
    })

    it('should require search query', async () => {
      const response = await request(app)
        .get('/api/users/search')
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Search query is required')
    })
  })

  describe('GET /api/users/top', () => {
    it('should get top users successfully', async () => {
      const response = await request(app)
        .get('/api/users/top')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.users).toHaveLength(2)
    })

    it('should get top users with limit', async () => {
      const response = await request(app)
        .get('/api/users/top?limit=1')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.users).toHaveLength(1)
    })
  })
})
