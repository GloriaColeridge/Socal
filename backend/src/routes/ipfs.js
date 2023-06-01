const express = require('express')
const { uploadToIPFS, getFromIPFS } = require('../controllers/ipfsController')
const { protect } = require('../middleware/auth')
const upload = require('../middleware/upload')

const router = express.Router()

// Protected routes
router.post('/upload', protect, upload.single('file'), uploadToIPFS)
router.get('/:hash', getFromIPFS)

module.exports = router
