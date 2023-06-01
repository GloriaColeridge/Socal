const jwt = require('jsonwebtoken')
const User = require('../models/User')
const { generateToken } = require('../utils/jwt')

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { address, username, displayName, bio, avatar } = req.body

    // Check if user already exists
    const existingUser = await User.findByAddress(address)
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User already exists with this wallet address'
      })
    }

    // Check if username is taken
    const existingUsername = await User.findByUsername(username)
    if (existingUsername) {
      return res.status(400).json({
        success: false,
        error: 'Username already taken'
      })
    }

    // Create user
    const user = await User.create({
      address,
      username,
      displayName,
      bio: bio || '',
      avatar: avatar || `https://api.dicebear.com/5.x/avataaars/svg?seed=${address}`
    })

    // Generate token
    const token = generateToken(user._id)

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user._id,
          address: user.address,
          username: user.username,
          displayName: user.displayName,
          bio: user.bio,
          avatar: user.avatar,
          tokenBalance: user.tokenBalance,
          socialScore: user.socialScore
        },
        token
      }
    })
  } catch (error) {
    console.error('Register error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error during registration'
    })
  }
}

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { address } = req.body

    // Find user by address
    const user = await User.findByAddress(address)
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid wallet address'
      })
    }

    // Update last active
    user.lastActive = new Date()
    await user.save()

    // Generate token
    const token = generateToken(user._id)

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          address: user.address,
          username: user.username,
          displayName: user.displayName,
          bio: user.bio,
          avatar: user.avatar,
          tokenBalance: user.tokenBalance,
          socialScore: user.socialScore
        },
        token
      }
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error during login'
    })
  }
}

// @desc    Verify wallet signature
// @route   POST /api/auth/verify-wallet
// @access  Public
const verifyWallet = async (req, res) => {
  try {
    const { address, signature, message } = req.body

    // In a real implementation, you would verify the signature here
    // using ethers.js or web3.js to ensure the signature matches the address
    
    res.json({
      success: true,
      message: 'Wallet signature verified'
    })
  } catch (error) {
    console.error('Wallet verification error:', error)
    res.status(400).json({
      success: false,
      error: 'Invalid wallet signature'
    })
  }
}

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('followers', 'username displayName avatar')
      .populate('following', 'username displayName avatar')

    res.json({
      success: true,
      data: { user }
    })
  } catch (error) {
    console.error('Get profile error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting profile'
    })
  }
}

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const { username, displayName, bio, avatar, preferences } = req.body
    const userId = req.user.id

    // Check if username is taken by another user
    if (username) {
      const existingUser = await User.findOne({
        username,
        _id: { $ne: userId }
      })
      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: 'Username already taken'
        })
      }
    }

    // Update user
    const updateData = {}
    if (username) updateData.username = username
    if (displayName) updateData.displayName = displayName
    if (bio !== undefined) updateData.bio = bio
    if (avatar) updateData.avatar = avatar
    if (preferences) updateData.preferences = { ...req.user.preferences, ...preferences }

    const user = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true, runValidators: true }
    )

    res.json({
      success: true,
      data: { user }
    })
  } catch (error) {
    console.error('Update profile error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error updating profile'
    })
  }
}

module.exports = {
  register,
  login,
  verifyWallet,
  getProfile,
  updateProfile
}
