const rateLimit = require('express-rate-limit')
const { createClient } = require('redis')

// Redis client for distributed rate limiting
let redisClient = null

// Initialize Redis client
const initRedis = async () => {
  if (process.env.REDIS_URL && !redisClient) {
    try {
      redisClient = createClient({
        url: process.env.REDIS_URL
      })
      
      redisClient.on('error', (err) => {
        console.error('Redis Client Error:', err)
      })
      
      await redisClient.connect()
      console.log('Redis connected for rate limiting')
    } catch (error) {
      console.error('Failed to connect to Redis for rate limiting:', error)
    }
  }
}

// Custom Redis store for rate limiting
const createRedisStore = () => {
  return {
    async increment(key, windowMs) {
      if (!redisClient) {
        return { totalHits: 1, resetTime: new Date(Date.now() + windowMs) }
      }

      try {
        const pipeline = redisClient.multi()
        const now = Date.now()
        const window = Math.floor(now / windowMs)
        const redisKey = `rate_limit:${key}:${window}`
        
        pipeline.incr(redisKey)
        pipeline.expire(redisKey, Math.ceil(windowMs / 1000))
        
        const results = await pipeline.exec()
        const totalHits = results[0][1] || 1
        const resetTime = new Date((window + 1) * windowMs)
        
        return { totalHits, resetTime }
      } catch (error) {
        console.error('Redis rate limit error:', error)
        return { totalHits: 1, resetTime: new Date(Date.now() + windowMs) }
      }
    }
  }
}

// Initialize Redis on startup
initRedis()

// General rate limiter
const generalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // 100 requests per window
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    // Use IP address as key
    return req.ip || req.connection.remoteAddress
  },
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path === '/health'
  }
})

// Strict rate limiter for sensitive operations
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  message: {
    success: false,
    error: 'Too many sensitive requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress
  }
})

// Auth rate limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 login attempts per window
  message: {
    success: false,
    error: 'Too many authentication attempts, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    return `auth:${req.ip || req.connection.remoteAddress}`
  },
  skipSuccessfulRequests: true
})

// Post creation rate limiter
const postLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 posts per hour
  message: {
    success: false,
    error: 'Too many posts created, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    return `posts:${req.user?.id || req.ip}`
  }
})

// Comment rate limiter
const commentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // 50 comments per hour
  message: {
    success: false,
    error: 'Too many comments created, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    return `comments:${req.user?.id || req.ip}`
  }
})

// Like rate limiter
const likeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 100, // 100 likes per hour
  message: {
    success: false,
    error: 'Too many likes, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    return `likes:${req.user?.id || req.ip}`
  }
})

// Follow rate limiter
const followLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 follows per hour
  message: {
    success: false,
    error: 'Too many follow actions, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    return `follows:${req.user?.id || req.ip}`
  }
})

// IPFS upload rate limiter
const ipfsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 uploads per hour
  message: {
    success: false,
    error: 'Too many file uploads, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    return `ipfs:${req.user?.id || req.ip}`
  }
})

// Token transfer rate limiter
const tokenLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 transfers per hour
  message: {
    success: false,
    error: 'Too many token transfers, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    return `tokens:${req.user?.id || req.ip}`
  }
})

// Search rate limiter
const searchLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 searches per minute
  message: {
    success: false,
    error: 'Too many search requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    return `search:${req.ip || req.connection.remoteAddress}`
  }
})

// API key rate limiter (for external API access)
const apiKeyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 1000, // 1000 requests per hour per API key
  message: {
    success: false,
    error: 'API key rate limit exceeded, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    const apiKey = req.headers['x-api-key'] || req.query.api_key
    return `api_key:${apiKey || req.ip}`
  },
  skip: (req) => {
    // Skip if no API key provided
    return !req.headers['x-api-key'] && !req.query.api_key
  }
})

// Dynamic rate limiter based on user tier
const createDynamicLimiter = (baseLimits) => {
  return (req, res, next) => {
    const user = req.user
    
    if (!user) {
      // Use base limits for unauthenticated users
      return generalLimiter(req, res, next)
    }

    // Adjust limits based on user tier or social score
    const socialScore = user.socialScore || 0
    let multiplier = 1

    if (socialScore > 10000) {
      multiplier = 3 // VIP users get 3x limits
    } else if (socialScore > 1000) {
      multiplier = 2 // Premium users get 2x limits
    }

    const dynamicLimiter = rateLimit({
      ...baseLimits,
      max: Math.floor(baseLimits.max * multiplier),
      keyGenerator: (req) => {
        return `${baseLimits.keyGenerator(req)}:${user.id}`
      }
    })

    return dynamicLimiter(req, res, next)
  }
}

// Rate limiter for different user tiers
const tierLimiter = createDynamicLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Base limit
  message: {
    success: false,
    error: 'Rate limit exceeded for your user tier.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore(),
  keyGenerator: (req) => {
    return `tier:${req.ip}`
  }
})

// Cleanup expired rate limit entries
const cleanupRateLimits = async () => {
  if (!redisClient) return

  try {
    const keys = await redisClient.keys('rate_limit:*')
    const now = Date.now()
    
    for (const key of keys) {
      const ttl = await redisClient.ttl(key)
      if (ttl === -1) {
        // Key exists but has no expiration, set one
        await redisClient.expire(key, 3600) // 1 hour
      }
    }
  } catch (error) {
    console.error('Failed to cleanup rate limits:', error)
  }
}

// Run cleanup every hour
setInterval(cleanupRateLimits, 60 * 60 * 1000)

// Get rate limit info for a key
const getRateLimitInfo = async (key) => {
  if (!redisClient) return null

  try {
    const windowMs = 15 * 60 * 1000 // 15 minutes
    const now = Date.now()
    const window = Math.floor(now / windowMs)
    const redisKey = `rate_limit:${key}:${window}`
    
    const hits = await redisClient.get(redisKey)
    const ttl = await redisClient.ttl(redisKey)
    
    return {
      hits: parseInt(hits) || 0,
      remaining: Math.max(0, 100 - (parseInt(hits) || 0)),
      resetTime: new Date(now + (ttl * 1000))
    }
  } catch (error) {
    console.error('Failed to get rate limit info:', error)
    return null
  }
}

module.exports = {
  generalLimiter,
  strictLimiter,
  authLimiter,
  postLimiter,
  commentLimiter,
  likeLimiter,
  followLimiter,
  ipfsLimiter,
  tokenLimiter,
  searchLimiter,
  apiKeyLimiter,
  tierLimiter,
  getRateLimitInfo,
  cleanupRateLimits
}
