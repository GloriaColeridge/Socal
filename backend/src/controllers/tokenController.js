const User = require('../models/User')

// @desc    Get user token balance
// @route   GET /api/tokens/balance
// @access  Private
const getTokenBalance = async (req, res) => {
  try {
    const userId = req.user.id
    const user = await User.findById(userId)

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    res.json({
      success: true,
      data: {
        balance: user.tokenBalance,
        totalEarned: user.totalEarned,
        socialScore: user.socialScore
      }
    })
  } catch (error) {
    console.error('Get token balance error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting token balance'
    })
  }
}

// @desc    Get token transactions
// @route   GET /api/tokens/transactions
// @access  Private
const getTokenTransactions = async (req, res) => {
  try {
    const userId = req.user.id
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    // In a real implementation, this would fetch from blockchain events
    // For now, return mock data
    const mockTransactions = [
      {
        id: '1',
        type: 'reward',
        amount: '5.0',
        token: 'SOCIAL',
        reason: 'Post creation',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        status: 'completed'
      },
      {
        id: '2',
        type: 'reward',
        amount: '2.0',
        token: 'SOCIAL',
        reason: 'Comment creation',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        status: 'completed'
      },
      {
        id: '3',
        type: 'tip',
        amount: '10.0',
        token: 'SOCIAL',
        reason: 'Post tip received',
        timestamp: new Date(Date.now() - 10800000).toISOString(),
        status: 'completed'
      }
    ]

    res.json({
      success: true,
      data: {
        transactions: mockTransactions,
        pagination: {
          current: page,
          pages: 1,
          total: mockTransactions.length
        }
      }
    })
  } catch (error) {
    console.error('Get token transactions error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting token transactions'
    })
  }
}

// @desc    Transfer tokens
// @route   POST /api/tokens/transfer
// @access  Private
const transferTokens = async (req, res) => {
  try {
    const { to, amount, token } = req.body
    const fromUserId = req.user.id

    if (!to || !amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid transfer parameters'
      })
    }

    const fromUser = await User.findById(fromUserId)
    const toUser = await User.findByAddress(to)

    if (!fromUser) {
      return res.status(404).json({
        success: false,
        error: 'Sender not found'
      })
    }

    if (!toUser) {
      return res.status(404).json({
        success: false,
        error: 'Recipient not found'
      })
    }

    if (fromUser.tokenBalance < amount) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient token balance'
      })
    }

    // In a real implementation, this would interact with smart contracts
    // For now, update database
    fromUser.tokenBalance -= amount
    toUser.tokenBalance += amount

    await fromUser.save()
    await toUser.save()

    res.json({
      success: true,
      message: 'Tokens transferred successfully',
      data: {
        from: fromUser.address,
        to: toUser.address,
        amount,
        token: token || 'SOCIAL'
      }
    })
  } catch (error) {
    console.error('Transfer tokens error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error transferring tokens'
    })
  }
}

// @desc    Get token statistics
// @route   GET /api/tokens/stats
// @access  Public
const getTokenStats = async (req, res) => {
  try {
    // Get total users
    const totalUsers = await User.countDocuments({ isActive: true })

    // Get total token supply (mock data)
    const totalSupply = 1000000000 // 1 billion tokens
    const circulatingSupply = 100000000 // 100 million tokens

    // Get top token holders
    const topHolders = await User.find({ isActive: true })
      .select('username displayName tokenBalance')
      .sort({ tokenBalance: -1 })
      .limit(10)

    // Get token distribution
    const distribution = {
      totalSupply,
      circulatingSupply,
      communityRewards: 400000000, // 40%
      teamAllocation: 150000000, // 15%
      treasury: 200000000, // 20%
      liquidity: 100000000, // 10%
      ecosystem: 150000000 // 15%
    }

    res.json({
      success: true,
      data: {
        totalUsers,
        distribution,
        topHolders
      }
    })
  } catch (error) {
    console.error('Get token stats error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting token stats'
    })
  }
}

// @desc    Get user reward history
// @route   GET /api/tokens/rewards
// @access  Private
const getRewardHistory = async (req, res) => {
  try {
    const userId = req.user.id
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    // In a real implementation, this would fetch from blockchain events
    // For now, return mock data
    const mockRewards = [
      {
        id: '1',
        type: 'post_creation',
        amount: '5.0',
        token: 'SOCIAL',
        postId: '64a1b2c3d4e5f6789012345',
        timestamp: new Date(Date.now() - 3600000).toISOString()
      },
      {
        id: '2',
        type: 'comment_creation',
        amount: '2.0',
        token: 'SOCIAL',
        commentId: '64a1b2c3d4e5f6789012346',
        timestamp: new Date(Date.now() - 7200000).toISOString()
      },
      {
        id: '3',
        type: 'post_liked',
        amount: '1.0',
        token: 'SOCIAL',
        postId: '64a1b2c3d4e5f6789012347',
        timestamp: new Date(Date.now() - 10800000).toISOString()
      }
    ]

    res.json({
      success: true,
      data: {
        rewards: mockRewards,
        pagination: {
          current: page,
          pages: 1,
          total: mockRewards.length
        }
      }
    })
  } catch (error) {
    console.error('Get reward history error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting reward history'
    })
  }
}

module.exports = {
  getTokenBalance,
  getTokenTransactions,
  transferTokens,
  getTokenStats,
  getRewardHistory
}
