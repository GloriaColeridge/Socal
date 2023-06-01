const express = require('express')
const { register, login, verifyWallet, getProfile, updateProfile } = require('../controllers/authController')
const { protect, verifyWallet: verifyWalletMiddleware } = require('../middleware/auth')

const router = express.Router()

// Public routes
router.post('/register', verifyWalletMiddleware, register)
router.post('/login', verifyWalletMiddleware, login)
router.post('/verify-wallet', verifyWallet)

// Protected routes
router.get('/profile', protect, getProfile)
router.put('/profile', protect, updateProfile)

module.exports = router
