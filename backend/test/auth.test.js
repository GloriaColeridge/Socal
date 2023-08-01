const request = require('supertest')
const app = require('../src/index')
const User = require('../src/models/User')

describe('Auth Routes', () => {
  beforeEach(async () => {
    // Clean up database before each test
    await User.deleteMany({})
  })

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        address: '0x1234567890123456789012345678901234567890',
        username: 'testuser',
        displayName: 'Test User',
        bio: 'Test bio',
        avatar: 'https://example.com/avatar.jpg'
      }

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201)

      expect(response.body.success).toBe(true)
      expect(response.body.data.user.address).toBe(userData.address)
      expect(response.body.data.user.username).toBe(userData.username)
      expect(response.body.data.token).toBeDefined()
    })

    it('should not register user with existing address', async () => {
      const userData = {
        address: '0x1234567890123456789012345678901234567890',
        username: 'testuser',
        displayName: 'Test User'
      }

      // Register first user
      await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201)

      // Try to register with same address
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('User already exists with this wallet address')
    })

    it('should not register user with existing username', async () => {
      const userData1 = {
        address: '0x1234567890123456789012345678901234567890',
        username: 'testuser',
        displayName: 'Test User 1'
      }

      const userData2 = {
        address: '0x0987654321098765432109876543210987654321',
        username: 'testuser',
        displayName: 'Test User 2'
      }

      // Register first user
      await request(app)
        .post('/api/auth/register')
        .send(userData1)
        .expect(201)

      // Try to register with same username
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData2)
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Username already taken')
    })
  })

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create a test user
      const userData = {
        address: '0x1234567890123456789012345678901234567890',
        username: 'testuser',
        displayName: 'Test User',
        bio: 'Test bio'
      }

      await request(app)
        .post('/api/auth/register')
        .send(userData)
    })

    it('should login existing user successfully', async () => {
      const loginData = {
        address: '0x1234567890123456789012345678901234567890'
      }

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.user.address).toBe(loginData.address)
      expect(response.body.data.token).toBeDefined()
    })

    it('should not login non-existent user', async () => {
      const loginData = {
        address: '0x0987654321098765432109876543210987654321'
      }

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Invalid wallet address')
    })
  })

  describe('GET /api/auth/profile', () => {
    let token
    let userId

    beforeEach(async () => {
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

    it('should get user profile with valid token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.user._id).toBe(userId)
    })

    it('should not get profile without token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .expect(401)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Not authorized, no token')
    })

    it('should not get profile with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Not authorized, token failed')
    })
  })

  describe('PUT /api/auth/profile', () => {
    let token
    let userId

    beforeEach(async () => {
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

    it('should update user profile successfully', async () => {
      const updateData = {
        displayName: 'Updated Test User',
        bio: 'Updated bio',
        username: 'updateduser'
      }

      const response = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .send(updateData)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data.user.displayName).toBe(updateData.displayName)
      expect(response.body.data.user.bio).toBe(updateData.bio)
      expect(response.body.data.user.username).toBe(updateData.username)
    })

    it('should not update to existing username', async () => {
      // Create another user
      const anotherUser = {
        address: '0x0987654321098765432109876543210987654321',
        username: 'anotheruser',
        displayName: 'Another User'
      }

      await request(app)
        .post('/api/auth/register')
        .send(anotherUser)

      // Try to update to existing username
      const updateData = {
        username: 'anotheruser'
      }

      const response = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .send(updateData)
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Username already taken')
    })
  })
})
