const jwt = require('jsonwebtoken')
const User = require('../models/User')

const protect = async (req, res, next) => {
  let token

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1]

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET)

      // Get user from the token
      req.user = await User.findById(decoded.id).select('-password')

      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Not authorized, user not found'
        })
      }

      next()
    } catch (error) {
      console.error('Auth middleware error:', error)
      return res.status(401).json({
        success: false,
        error: 'Not authorized, token failed'
      })
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Not authorized, no token'
    })
  }
}

const verifyWallet = async (req, res, next) => {
  try {
    const { address, signature, message } = req.body

    if (!address || !signature || !message) {
      return res.status(400).json({
        success: false,
        error: 'Missing wallet verification data'
      })
    }

    // In a real implementation, you would verify the signature here
    // using ethers.js or web3.js to ensure the signature matches the address
    
    req.walletAddress = address
    next()
  } catch (error) {
    console.error('Wallet verification error:', error)
    return res.status(400).json({
      success: false,
      error: 'Invalid wallet signature'
    })
  }
}

module.exports = { protect, verifyWallet }
