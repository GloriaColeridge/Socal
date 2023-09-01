# BlockSocial API Documentation

## Overview

The BlockSocial API provides endpoints for managing users, posts, comments, and blockchain interactions in a decentralized social platform.

## Base URL

```
http://localhost:5000/api
```

## Authentication

Most endpoints require authentication using JWT tokens. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Endpoints

### Authentication

#### Register User
```http
POST /auth/register
```

**Request Body:**
```json
{
  "address": "0x1234567890123456789012345678901234567890",
  "username": "testuser",
  "displayName": "Test User",
  "bio": "Test bio",
  "avatar": "https://example.com/avatar.jpg"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "64a1b2c3d4e5f6789012345",
      "address": "0x1234567890123456789012345678901234567890",
      "username": "testuser",
      "displayName": "Test User",
      "bio": "Test bio",
      "avatar": "https://example.com/avatar.jpg",
      "tokenBalance": 0,
      "socialScore": 0
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Login User
```http
POST /auth/login
```

**Request Body:**
```json
{
  "address": "0x1234567890123456789012345678901234567890"
}
```

#### Get Profile
```http
GET /auth/profile
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Update Profile
```http
PUT /auth/profile
```

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "username": "newusername",
  "displayName": "New Display Name",
  "bio": "Updated bio",
  "preferences": {
    "notifications": {
      "email": true,
      "push": false
    }
  }
}
```

### Posts

#### Get All Posts
```http
GET /posts?page=1&limit=20
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Posts per page (default: 20)

#### Get Single Post
```http
GET /posts/:id
```

#### Create Post
```http
POST /posts
```

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "content": "This is my post content",
  "images": ["QmHash1", "QmHash2"],
  "video": "QmVideoHash",
  "hashtags": ["blockchain", "web3"],
  "mentions": ["64a1b2c3d4e5f6789012345"],
  "visibility": "public"
}
```

#### Update Post
```http
PUT /posts/:id
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Delete Post
```http
DELETE /posts/:id
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Like Post
```http
POST /posts/:id/like
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Unlike Post
```http
DELETE /posts/:id/like
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Share Post
```http
POST /posts/:id/share
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Tip Post
```http
POST /posts/:id/tip
```

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "amount": 10.5,
  "token": "SOCIAL"
}
```

#### Get Trending Posts
```http
GET /posts/trending?limit=20
```

#### Search Posts
```http
GET /posts/search?q=blockchain&page=1&limit=20
```

#### Get Posts by Hashtag
```http
GET /posts/hashtag/:hashtag?page=1&limit=20
```

#### Get Posts by User
```http
GET /posts/user/:userId?page=1&limit=20
```

### Comments

#### Get Comments for Post
```http
GET /comments/post/:postId?page=1&limit=20
```

#### Get Single Comment
```http
GET /comments/:id
```

#### Create Comment
```http
POST /comments
```

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "postId": "64a1b2c3d4e5f6789012345",
  "content": "This is a comment",
  "parentComment": "64a1b2c3d4e5f6789012346"
}
```

#### Update Comment
```http
PUT /comments/:id
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Delete Comment
```http
DELETE /comments/:id
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Like Comment
```http
POST /comments/:id/like
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Unlike Comment
```http
DELETE /comments/:id/like
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Get Comment Replies
```http
GET /comments/:id/replies?page=1&limit=10
```

### Users

#### Get All Users
```http
GET /users?page=1&limit=20
```

#### Get Single User
```http
GET /users/:id
```

#### Follow User
```http
POST /users/:id/follow
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Unfollow User
```http
DELETE /users/:id/follow
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Get User Followers
```http
GET /users/:id/followers?page=1&limit=20
```

#### Get User Following
```http
GET /users/:id/following?page=1&limit=20
```

#### Search Users
```http
GET /users/search?q=username&page=1&limit=20
```

#### Get Top Users
```http
GET /users/top?limit=10
```

### Tokens

#### Get Token Balance
```http
GET /tokens/balance
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Get Token Transactions
```http
GET /tokens/transactions?page=1&limit=20
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Transfer Tokens
```http
POST /tokens/transfer
```

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "to": "0x0987654321098765432109876543210987654321",
  "amount": 100.5,
  "token": "SOCIAL"
}
```

#### Get Token Statistics
```http
GET /tokens/stats
```

#### Get Reward History
```http
GET /tokens/rewards?page=1&limit=20
```

**Headers:**
```
Authorization: Bearer <token>
```

### IPFS

#### Upload File
```http
POST /ipfs/upload
```

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Request Body:**
```
file: <binary file data>
```

#### Get File
```http
GET /ipfs/:hash
```

#### Pin Content
```http
POST /ipfs/pin
```

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "hash": "QmHash..."
}
```

#### Unpin Content
```http
DELETE /ipfs/pin/:hash
```

**Headers:**
```
Authorization: Bearer <token>
```

#### Get IPFS Info
```http
GET /ipfs/info
```

## Error Responses

All endpoints may return error responses in the following format:

```json
{
  "success": false,
  "error": "Error message description"
}
```

### Common HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## Rate Limiting

API requests are rate limited to 100 requests per 15 minutes per IP address.

## Pagination

Most list endpoints support pagination with the following query parameters:

- `page` - Page number (starts from 1)
- `limit` - Number of items per page (max 100)

Response includes pagination metadata:

```json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "current": 1,
      "pages": 10,
      "total": 100
    }
  }
}
```

## WebSocket Events

The API also supports WebSocket connections for real-time updates:

### Connection
```javascript
const ws = new WebSocket('ws://localhost:5000/ws');
```

### Events
- `post_created` - New post created
- `post_liked` - Post liked
- `comment_created` - New comment created
- `user_followed` - User followed
- `token_transfer` - Token transfer completed

## SDK Examples

### JavaScript/TypeScript
```javascript
import { BlockSocialAPI } from '@blocksocial/sdk';

const api = new BlockSocialAPI({
  baseURL: 'http://localhost:5000/api',
  token: 'your-jwt-token'
});

// Create a post
const post = await api.posts.create({
  content: 'Hello BlockSocial!',
  hashtags: ['web3', 'blockchain']
});

// Like a post
await api.posts.like(post.id);
```

### Python
```python
from blocksocial import BlockSocialAPI

api = BlockSocialAPI(
    base_url='http://localhost:5000/api',
    token='your-jwt-token'
)

# Create a post
post = api.posts.create(
    content='Hello BlockSocial!',
    hashtags=['web3', 'blockchain']
)

# Like a post
api.posts.like(post['id'])
```
