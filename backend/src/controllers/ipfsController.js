const { create, globSource } = require('ipfs-http-client')
const sharp = require('sharp')
const path = require('path')

// Initialize IPFS client
const ipfs = create({
  host: process.env.IPFS_HOST || 'ipfs.infura.io',
  port: 5001,
  protocol: 'https',
  headers: {
    authorization: `Basic ${Buffer.from(
      `${process.env.IPFS_PROJECT_ID}:${process.env.IPFS_PROJECT_SECRET}`
    ).toString('base64')}`
  }
})

// @desc    Upload file to IPFS
// @route   POST /api/ipfs/upload
// @access  Private
const uploadToIPFS = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      })
    }

    const { originalname, mimetype, buffer } = req.file

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm']
    if (!allowedTypes.includes(mimetype)) {
      return res.status(400).json({
        success: false,
        error: 'File type not supported'
      })
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (buffer.length > maxSize) {
      return res.status(400).json({
        success: false,
        error: 'File too large (max 10MB)'
      })
    }

    let processedBuffer = buffer

    // Process images
    if (mimetype.startsWith('image/')) {
      try {
        // Resize and optimize image
        processedBuffer = await sharp(buffer)
          .resize(1200, 1200, { 
            fit: 'inside',
            withoutEnlargement: true 
          })
          .jpeg({ quality: 85 })
          .toBuffer()
      } catch (error) {
        console.error('Image processing error:', error)
        // If processing fails, use original buffer
        processedBuffer = buffer
      }
    }

    // Upload to IPFS
    const result = await ipfs.add(processedBuffer, {
      pin: true,
      cidVersion: 1
    })

    const ipfsHash = result.cid.toString()
    const ipfsUrl = `https://ipfs.io/ipfs/${ipfsHash}`

    res.json({
      success: true,
      data: {
        hash: ipfsHash,
        url: ipfsUrl,
        size: processedBuffer.length,
        type: mimetype,
        name: originalname
      }
    })
  } catch (error) {
    console.error('IPFS upload error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error uploading to IPFS'
    })
  }
}

// @desc    Get file from IPFS
// @route   GET /api/ipfs/:hash
// @access  Public
const getFromIPFS = async (req, res) => {
  try {
    const { hash } = req.params

    if (!hash || hash.length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Invalid IPFS hash'
      })
    }

    // Get file from IPFS
    const chunks = []
    for await (const chunk of ipfs.cat(hash)) {
      chunks.push(chunk)
    }

    const fileBuffer = Buffer.concat(chunks)

    // Set appropriate headers
    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Length': fileBuffer.length,
      'Cache-Control': 'public, max-age=31536000' // 1 year cache
    })

    res.send(fileBuffer)
  } catch (error) {
    console.error('IPFS get error:', error)
    res.status(404).json({
      success: false,
      error: 'File not found on IPFS'
    })
  }
}

// @desc    Pin content to IPFS
// @route   POST /api/ipfs/pin
// @access  Private
const pinToIPFS = async (req, res) => {
  try {
    const { hash } = req.body

    if (!hash) {
      return res.status(400).json({
        success: false,
        error: 'IPFS hash is required'
      })
    }

    // Pin the content
    await ipfs.pin.add(hash)

    res.json({
      success: true,
      message: 'Content pinned successfully',
      hash
    })
  } catch (error) {
    console.error('IPFS pin error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error pinning to IPFS'
    })
  }
}

// @desc    Unpin content from IPFS
// @route   DELETE /api/ipfs/pin/:hash
// @access  Private
const unpinFromIPFS = async (req, res) => {
  try {
    const { hash } = req.params

    if (!hash) {
      return res.status(400).json({
        success: false,
        error: 'IPFS hash is required'
      })
    }

    // Unpin the content
    await ipfs.pin.rm(hash)

    res.json({
      success: true,
      message: 'Content unpinned successfully',
      hash
    })
  } catch (error) {
    console.error('IPFS unpin error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error unpinning from IPFS'
    })
  }
}

// @desc    Get IPFS node info
// @route   GET /api/ipfs/info
// @access  Public
const getIPFSInfo = async (req, res) => {
  try {
    const id = await ipfs.id()
    const version = await ipfs.version()
    const stats = await ipfs.stats.repo()

    res.json({
      success: true,
      data: {
        id: id.id,
        version: version.version,
        repo: {
          size: stats.repoSize,
          objects: stats.numObjects
        }
      }
    })
  } catch (error) {
    console.error('IPFS info error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting IPFS info'
    })
  }
}

module.exports = {
  uploadToIPFS,
  getFromIPFS,
  pinToIPFS,
  unpinFromIPFS,
  getIPFSInfo
}
