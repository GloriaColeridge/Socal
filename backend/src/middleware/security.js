const helmet = require('helmet')
const cors = require('cors')
const { createClient } = require('redis')

// Redis client for security features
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
      console.log('Redis connected for security features')
    } catch (error) {
      console.error('Failed to connect to Redis for security:', error)
    }
  }
}

// Initialize Redis on startup
initRedis()

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true)
    
    const allowedOrigins = [
      process.env.FRONTEND_URL,
      'http://localhost:3000',
      'http://localhost:3001',
      'https://blocksocial.com',
      'https://www.blocksocial.com',
      'https://app.blocksocial.com'
    ].filter(Boolean)
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'X-Requested-With']
}

// Helmet configuration
const helmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "https://api.infura.io", "https://ipfs.io"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: []
    }
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}

// IP whitelist middleware
const ipWhitelist = (req, res, next) => {
  const allowedIPs = process.env.ALLOWED_IPS?.split(',') || []
  
  if (allowedIPs.length === 0) {
    return next() // No whitelist configured
  }
  
  const clientIP = req.ip || req.connection.remoteAddress
  
  if (allowedIPs.includes(clientIP)) {
    next()
  } else {
    res.status(403).json({
      success: false,
      error: 'Access denied from this IP address'
    })
  }
}

// Request size limiter
const requestSizeLimiter = (req, res, next) => {
  const maxSize = parseInt(process.env.MAX_REQUEST_SIZE) || 10 * 1024 * 1024 // 10MB
  
  if (req.headers['content-length'] && parseInt(req.headers['content-length']) > maxSize) {
    return res.status(413).json({
      success: false,
      error: 'Request entity too large'
    })
  }
  
  next()
}

// SQL injection protection
const sqlInjectionProtection = (req, res, next) => {
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
    /(\b(OR|AND)\s+\d+\s*=\s*\d+)/i,
    /(\b(OR|AND)\s+['"]\s*=\s*['"])/i,
    /(\b(OR|AND)\s+['"]\s*LIKE\s*['"])/i,
    /(\b(OR|AND)\s+['"]\s*IN\s*\(/i,
    /(\b(OR|AND)\s+['"]\s*BETWEEN\s+)/i,
    /(\b(OR|AND)\s+['"]\s*EXISTS\s*\(/i,
    /(\b(OR|AND)\s+['"]\s*NOT\s+EXISTS\s*\(/i,
    /(\b(OR|AND)\s+['"]\s*IS\s+NULL)/i,
    /(\b(OR|AND)\s+['"]\s*IS\s+NOT\s+NULL)/i
  ]
  
  const checkForSQLInjection = (obj) => {
    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        for (const pattern of sqlPatterns) {
          if (pattern.test(obj[key])) {
            return true
          }
        }
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        if (checkForSQLInjection(obj[key])) {
          return true
        }
      }
    }
    return false
  }
  
  if (checkForSQLInjection(req.body) || checkForSQLInjection(req.query) || checkForSQLInjection(req.params)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid request data detected'
    })
  }
  
  next()
}

// XSS protection
const xssProtection = (req, res, next) => {
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
    /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi,
    /<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi,
    /<link\b[^<]*(?:(?!<\/link>)<[^<]*)*<\/link>/gi,
    /<meta\b[^<]*(?:(?!<\/meta>)<[^<]*)*<\/meta>/gi,
    /javascript:/gi,
    /vbscript:/gi,
    /onload\s*=/gi,
    /onerror\s*=/gi,
    /onclick\s*=/gi,
    /onmouseover\s*=/gi
  ]
  
  const sanitizeInput = (input) => {
    if (typeof input === 'string') {
      return input.replace(/[<>]/g, (match) => {
        return match === '<' ? '&lt;' : '&gt;'
      })
    }
    return input
  }
  
  const sanitizeObject = (obj) => {
    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        for (const pattern of xssPatterns) {
          if (pattern.test(obj[key])) {
            return false
          }
        }
        obj[key] = sanitizeInput(obj[key])
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        if (!sanitizeObject(obj[key])) {
          return false
        }
      }
    }
    return true
  }
  
  if (!sanitizeObject(req.body) || !sanitizeObject(req.query) || !sanitizeObject(req.params)) {
    return res.status(400).json({
      success: false,
      error: 'Potentially malicious content detected'
    })
  }
  
  next()
}

// Brute force protection
const bruteForceProtection = async (req, res, next) => {
  if (!redisClient) {
    return next()
  }
  
  const key = `brute_force:${req.ip}`
  const maxAttempts = 5
  const windowMs = 15 * 60 * 1000 // 15 minutes
  
  try {
    const attempts = await redisClient.get(key)
    const attemptCount = attempts ? parseInt(attempts) : 0
    
    if (attemptCount >= maxAttempts) {
      return res.status(429).json({
        success: false,
        error: 'Too many failed attempts. Please try again later.',
        retryAfter: Math.ceil(windowMs / 1000)
      })
    }
    
    // Increment attempt count
    await redisClient.incr(key)
    await redisClient.expire(key, Math.ceil(windowMs / 1000))
    
    next()
  } catch (error) {
    console.error('Brute force protection error:', error)
    next()
  }
}

// Reset brute force counter on successful request
const resetBruteForceCounter = async (req, res, next) => {
  if (!redisClient) {
    return next()
  }
  
  const key = `brute_force:${req.ip}`
  
  try {
    await redisClient.del(key)
  } catch (error) {
    console.error('Failed to reset brute force counter:', error)
  }
  
  next()
}

// API key validation
const validateApiKey = async (req, res, next) => {
  const apiKey = req.headers['x-api-key'] || req.query.api_key
  
  if (!apiKey) {
    return next() // No API key required
  }
  
  if (!redisClient) {
    return next()
  }
  
  try {
    const isValid = await redisClient.get(`api_key:${apiKey}`)
    
    if (!isValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid API key'
      })
    }
    
    // Log API key usage
    await redisClient.incr(`api_usage:${apiKey}`)
    await redisClient.expire(`api_usage:${apiKey}`, 86400) // 24 hours
    
    next()
  } catch (error) {
    console.error('API key validation error:', error)
    next()
  }
}

// Request logging for security monitoring
const securityLogger = (req, res, next) => {
  const startTime = Date.now()
  
  res.on('finish', () => {
    const duration = Date.now() - startTime
    const logData = {
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.url,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      statusCode: res.statusCode,
      duration: duration,
      contentLength: res.get('Content-Length') || 0
    }
    
    // Log suspicious activities
    if (res.statusCode >= 400) {
      console.warn('Security Event:', logData)
    }
    
    // Log to Redis for analysis
    if (redisClient) {
      redisClient.lPush('security_logs', JSON.stringify(logData))
      redisClient.lTrim('security_logs', 0, 9999) // Keep last 10000 logs
    }
  })
  
  next()
}

// Block suspicious IPs
const blockSuspiciousIPs = async (req, res, next) => {
  if (!redisClient) {
    return next()
  }
  
  const ip = req.ip
  const key = `blocked_ip:${ip}`
  
  try {
    const isBlocked = await redisClient.get(key)
    
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      })
    }
    
    next()
  } catch (error) {
    console.error('IP blocking check error:', error)
    next()
  }
}

// Add IP to block list
const blockIP = async (ip, reason, duration = 3600) => {
  if (!redisClient) {
    return false
  }
  
  try {
    const key = `blocked_ip:${ip}`
    await redisClient.setex(key, duration, JSON.stringify({
      reason,
      blockedAt: new Date().toISOString(),
      duration
    }))
    
    console.log(`IP ${ip} blocked: ${reason}`)
    return true
  } catch (error) {
    console.error('Failed to block IP:', error)
    return false
  }
}

// Remove IP from block list
const unblockIP = async (ip) => {
  if (!redisClient) {
    return false
  }
  
  try {
    const key = `blocked_ip:${ip}`
    await redisClient.del(key)
    
    console.log(`IP ${ip} unblocked`)
    return true
  } catch (error) {
    console.error('Failed to unblock IP:', error)
    return false
  }
}

// Get blocked IPs
const getBlockedIPs = async () => {
  if (!redisClient) {
    return []
  }
  
  try {
    const keys = await redisClient.keys('blocked_ip:*')
    const blockedIPs = []
    
    for (const key of keys) {
      const data = await redisClient.get(key)
      if (data) {
        const ip = key.replace('blocked_ip:', '')
        blockedIPs.push({
          ip,
          ...JSON.parse(data)
        })
      }
    }
    
    return blockedIPs
  } catch (error) {
    console.error('Failed to get blocked IPs:', error)
    return []
  }
}

// Security headers middleware
const securityHeaders = (req, res, next) => {
  // Remove X-Powered-By header
  res.removeHeader('X-Powered-By')
  
  // Add security headers
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('X-XSS-Protection', '1; mode=block')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()')
  
  next()
}

// Input validation middleware
const inputValidation = (req, res, next) => {
  // Check for null bytes
  const checkForNullBytes = (obj) => {
    for (const key in obj) {
      if (typeof obj[key] === 'string' && obj[key].includes('\0')) {
        return true
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        if (checkForNullBytes(obj[key])) {
          return true
        }
      }
    }
    return false
  }
  
  if (checkForNullBytes(req.body) || checkForNullBytes(req.query) || checkForNullBytes(req.params)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid input data'
    })
  }
  
  next()
}

module.exports = {
  corsOptions,
  helmetOptions,
  ipWhitelist,
  requestSizeLimiter,
  sqlInjectionProtection,
  xssProtection,
  bruteForceProtection,
  resetBruteForceCounter,
  validateApiKey,
  securityLogger,
  blockSuspiciousIPs,
  blockIP,
  unblockIP,
  getBlockedIPs,
  securityHeaders,
  inputValidation
}
