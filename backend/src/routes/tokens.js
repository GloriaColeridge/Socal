const express = require('express')
const { 
  getTokenBalance, 
  getTokenTransactions, 
  transferTokens, 
  getTokenStats,
  getRewardHistory
} = require('../controllers/tokenController')
const { protect } = require('../middleware/auth')

const router = express.Router()

// Protected routes
router.get('/balance', protect, getTokenBalance)
router.get('/transactions', protect, getTokenTransactions)
router.get('/stats', getTokenStats)
router.get('/rewards', protect, getRewardHistory)
router.post('/transfer', protect, transferTokens)

module.exports = router
