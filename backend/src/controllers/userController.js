const User = require('../models/User')
const Post = require('../models/Post')

// @desc    Get all users
// @route   GET /api/users
// @access  Public
const getUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    const users = await User.find({ isActive: true })
      .select('username displayName avatar socialScore tokenBalance createdAt')
      .sort({ socialScore: -1 })
      .limit(limit)
      .skip(skip)

    const total = await User.countDocuments({ isActive: true })

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    })
  } catch (error) {
    console.error('Get users error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting users'
    })
  }
}

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Public
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('followers', 'username displayName avatar socialScore')
      .populate('following', 'username displayName avatar socialScore')
      .populate('posts', 'content createdAt likes comments shares')

    if (!user || !user.isActive) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    res.json({
      success: true,
      data: { user }
    })
  } catch (error) {
    console.error('Get user error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting user'
    })
  }
}

// @desc    Follow a user
// @route   POST /api/users/:id/follow
// @access  Private
const followUser = async (req, res) => {
  try {
    const targetUserId = req.params.id
    const currentUserId = req.user.id

    if (targetUserId === currentUserId) {
      return res.status(400).json({
        success: false,
        error: 'Cannot follow yourself'
      })
    }

    const targetUser = await User.findById(targetUserId)
    if (!targetUser || !targetUser.isActive) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    const currentUser = await User.findById(currentUserId)

    // Check if already following
    if (currentUser.following.includes(targetUserId)) {
      return res.status(400).json({
        success: false,
        error: 'Already following this user'
      })
    }

    // Follow user
    await currentUser.follow(targetUserId)
    await targetUser.addFollower(currentUserId)

    // Update social scores
    await currentUser.updateSocialScore()
    await targetUser.updateSocialScore()

    res.json({
      success: true,
      message: 'User followed successfully',
      followingCount: currentUser.followingCount,
      followerCount: targetUser.followerCount
    })
  } catch (error) {
    console.error('Follow user error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error following user'
    })
  }
}

// @desc    Unfollow a user
// @route   DELETE /api/users/:id/follow
// @access  Private
const unfollowUser = async (req, res) => {
  try {
    const targetUserId = req.params.id
    const currentUserId = req.user.id

    const targetUser = await User.findById(targetUserId)
    if (!targetUser || !targetUser.isActive) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    const currentUser = await User.findById(currentUserId)

    // Check if following
    if (!currentUser.following.includes(targetUserId)) {
      return res.status(400).json({
        success: false,
        error: 'Not following this user'
      })
    }

    // Unfollow user
    await currentUser.unfollow(targetUserId)
    await targetUser.removeFollower(currentUserId)

    // Update social scores
    await currentUser.updateSocialScore()
    await targetUser.updateSocialScore()

    res.json({
      success: true,
      message: 'User unfollowed successfully',
      followingCount: currentUser.followingCount,
      followerCount: targetUser.followerCount
    })
  } catch (error) {
    console.error('Unfollow user error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error unfollowing user'
    })
  }
}

// @desc    Get user followers
// @route   GET /api/users/:id/followers
// @access  Public
const getFollowers = async (req, res) => {
  try {
    const { id } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    const user = await User.findById(id)
      .populate({
        path: 'followers',
        select: 'username displayName avatar socialScore createdAt',
        options: { sort: { socialScore: -1 }, limit, skip }
      })

    if (!user || !user.isActive) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    const total = user.followers.length

    res.json({
      success: true,
      data: {
        followers: user.followers,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    })
  } catch (error) {
    console.error('Get followers error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting followers'
    })
  }
}

// @desc    Get user following
// @route   GET /api/users/:id/following
// @access  Public
const getFollowing = async (req, res) => {
  try {
    const { id } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    const user = await User.findById(id)
      .populate({
        path: 'following',
        select: 'username displayName avatar socialScore createdAt',
        options: { sort: { socialScore: -1 }, limit, skip }
      })

    if (!user || !user.isActive) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    const total = user.following.length

    res.json({
      success: true,
      data: {
        following: user.following,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    })
  } catch (error) {
    console.error('Get following error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting following'
    })
  }
}

// @desc    Search users
// @route   GET /api/users/search
// @access  Public
const searchUsers = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      })
    }

    const skip = (page - 1) * limit
    const users = await User.find({
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { displayName: { $regex: q, $options: 'i' } }
      ],
      isActive: true
    })
      .select('username displayName avatar socialScore tokenBalance createdAt')
      .sort({ socialScore: -1 })
      .limit(limit)
      .skip(skip)

    const total = await User.countDocuments({
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { displayName: { $regex: q, $options: 'i' } }
      ],
      isActive: true
    })

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    })
  } catch (error) {
    console.error('Search users error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error searching users'
    })
  }
}

// @desc    Get top users
// @route   GET /api/users/top
// @access  Public
const getTopUsers = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10
    const users = await User.getTopUsers(limit)

    res.json({
      success: true,
      data: { users }
    })
  } catch (error) {
    console.error('Get top users error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting top users'
    })
  }
}

module.exports = {
  getUsers,
  getUserById,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  searchUsers,
  getTopUsers
}
