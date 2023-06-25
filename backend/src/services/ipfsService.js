const { create, globSource } = require('ipfs-http-client')
const sharp = require('sharp')
const path = require('path')
const fs = require('fs').promises

class IPFSService {
  constructor() {
    this.ipfs = null
    this.isInitialized = false
  }

  // Initialize IPFS connection
  async initialize() {
    try {
      this.ipfs = create({
        host: process.env.IPFS_HOST || 'ipfs.infura.io',
        port: parseInt(process.env.IPFS_PORT) || 5001,
        protocol: process.env.IPFS_PROTOCOL || 'https',
        headers: {
          authorization: `Basic ${Buffer.from(
            `${process.env.IPFS_PROJECT_ID}:${process.env.IPFS_PROJECT_SECRET}`
          ).toString('base64')}`
        }
      })

      // Test connection
      const id = await this.ipfs.id()
      console.log('IPFS connected:', id.id)
      
      this.isInitialized = true
    } catch (error) {
      console.error('Failed to initialize IPFS:', error)
      throw error
    }
  }

  // Upload file to IPFS
  async uploadFile(fileBuffer, options = {}) {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const {
        pin = true,
        cidVersion = 1,
        wrapWithDirectory = false
      } = options

      const result = await this.ipfs.add(fileBuffer, {
        pin,
        cidVersion,
        wrapWithDirectory
      })

      return {
        hash: result.cid.toString(),
        size: result.size,
        path: result.path
      }
    } catch (error) {
      console.error('Failed to upload file to IPFS:', error)
      throw error
    }
  }

  // Upload file from path
  async uploadFileFromPath(filePath, options = {}) {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const fileBuffer = await fs.readFile(filePath)
      return await this.uploadFile(fileBuffer, options)
    } catch (error) {
      console.error('Failed to upload file from path:', error)
      throw error
    }
  }

  // Upload multiple files
  async uploadFiles(files, options = {}) {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const results = []
      for (const file of files) {
        const result = await this.uploadFile(file.buffer, options)
        results.push({
          ...result,
          originalName: file.originalname,
          mimetype: file.mimetype
        })
      }

      return results
    } catch (error) {
      console.error('Failed to upload files to IPFS:', error)
      throw error
    }
  }

  // Get file from IPFS
  async getFile(hash) {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const chunks = []
      for await (const chunk of this.ipfs.cat(hash)) {
        chunks.push(chunk)
      }

      return Buffer.concat(chunks)
    } catch (error) {
      console.error('Failed to get file from IPFS:', error)
      throw error
    }
    }

  // Get file info
  async getFileInfo(hash) {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const stats = await this.ipfs.files.stat(`/ipfs/${hash}`)
      return {
        hash,
        size: stats.cumulativeSize,
        type: stats.type,
        blocks: stats.blocks
      }
    } catch (error) {
      console.error('Failed to get file info from IPFS:', error)
      throw error
    }
  }

  // Pin content
  async pinContent(hash) {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      await this.ipfs.pin.add(hash)
      return { hash, pinned: true }
    } catch (error) {
      console.error('Failed to pin content:', error)
      throw error
    }
  }

  // Unpin content
  async unpinContent(hash) {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      await this.ipfs.pin.rm(hash)
      return { hash, pinned: false }
    } catch (error) {
      console.error('Failed to unpin content:', error)
      throw error
    }
  }

  // Get pinned content
  async getPinnedContent() {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const pins = []
      for await (const pin of this.ipfs.pin.ls()) {
        pins.push({
          hash: pin.cid.toString(),
          type: pin.type
        })
      }

      return pins
    } catch (error) {
      console.error('Failed to get pinned content:', error)
      throw error
    }
  }

  // Process and optimize image
  async processImage(fileBuffer, options = {}) {
    try {
      const {
        maxWidth = 1200,
        maxHeight = 1200,
        quality = 85,
        format = 'jpeg'
      } = options

      let processedBuffer = fileBuffer

      // Get image metadata
      const metadata = await sharp(fileBuffer).metadata()
      
      // Only process if image is larger than max dimensions
      if (metadata.width > maxWidth || metadata.height > maxHeight) {
        processedBuffer = await sharp(fileBuffer)
          .resize(maxWidth, maxHeight, {
            fit: 'inside',
            withoutEnlargement: true
          })
          .jpeg({ quality })
          .toBuffer()
      }

      return processedBuffer
    } catch (error) {
      console.error('Failed to process image:', error)
      // Return original buffer if processing fails
      return fileBuffer
    }
  }

  // Upload and process image
  async uploadImage(fileBuffer, options = {}) {
    try {
      const processedBuffer = await this.processImage(fileBuffer, options)
      return await this.uploadFile(processedBuffer, options)
    } catch (error) {
      console.error('Failed to upload and process image:', error)
      throw error
    }
  }

  // Upload JSON data
  async uploadJSON(data, options = {}) {
    try {
      const jsonString = JSON.stringify(data, null, 2)
      const jsonBuffer = Buffer.from(jsonString, 'utf8')
      return await this.uploadFile(jsonBuffer, options)
    } catch (error) {
      console.error('Failed to upload JSON to IPFS:', error)
      throw error
    }
  }

  // Get JSON data
  async getJSON(hash) {
    try {
      const fileBuffer = await this.getFile(hash)
      const jsonString = fileBuffer.toString('utf8')
      return JSON.parse(jsonString)
    } catch (error) {
      console.error('Failed to get JSON from IPFS:', error)
      throw error
    }
  }

  // Upload post metadata
  async uploadPostMetadata(postData) {
    try {
      const metadata = {
        version: '1.0.0',
        type: 'post',
        timestamp: new Date().toISOString(),
        data: postData
      }

      return await this.uploadJSON(metadata)
    } catch (error) {
      console.error('Failed to upload post metadata:', error)
      throw error
    }
  }

  // Upload user profile metadata
  async uploadUserProfile(profileData) {
    try {
      const metadata = {
        version: '1.0.0',
        type: 'profile',
        timestamp: new Date().toISOString(),
        data: profileData
      }

      return await this.uploadJSON(metadata)
    } catch (error) {
      console.error('Failed to upload user profile:', error)
      throw error
    }
  }

  // Get IPFS node info
  async getNodeInfo() {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const id = await this.ipfs.id()
      const version = await this.ipfs.version()
      const stats = await this.ipfs.stats.repo()

      return {
        id: id.id,
        version: version.version,
        repo: {
          size: stats.repoSize,
          objects: stats.numObjects
        }
      }
    } catch (error) {
      console.error('Failed to get IPFS node info:', error)
      throw error
    }
  }

  // Check if content exists
  async contentExists(hash) {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const stats = await this.ipfs.files.stat(`/ipfs/${hash}`)
      return stats !== null
    } catch (error) {
      return false
    }
  }

  // Get content size
  async getContentSize(hash) {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const stats = await this.ipfs.files.stat(`/ipfs/${hash}`)
      return stats.cumulativeSize
    } catch (error) {
      console.error('Failed to get content size:', error)
      throw error
    }
  }

  // Generate IPFS URL
  generateURL(hash, gateway = null) {
    const gatewayUrl = gateway || process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs/'
    return `${gatewayUrl}${hash}`
  }

  // Validate IPFS hash
  isValidHash(hash) {
    try {
      // Basic validation for IPFS hash format
      return /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/.test(hash) || 
             /^bafybei[a-z2-7]{52}$/.test(hash)
    } catch (error) {
      return false
    }
  }

  // Cleanup old content (unpin)
  async cleanupOldContent(olderThanDays = 30) {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays)

      const pins = await this.getPinnedContent()
      const toUnpin = []

      for (const pin of pins) {
        try {
          const info = await this.getFileInfo(pin.hash)
          // Note: IPFS doesn't provide creation date, so this is a simplified approach
          // In a real implementation, you'd need to track creation dates separately
        } catch (error) {
          // If we can't get info, assume it's old and should be unpinned
          toUnpin.push(pin.hash)
        }
      }

      const results = []
      for (const hash of toUnpin) {
        try {
          await this.unpinContent(hash)
          results.push({ hash, action: 'unpinned' })
        } catch (error) {
          results.push({ hash, action: 'failed', error: error.message })
        }
      }

      return results
    } catch (error) {
      console.error('Failed to cleanup old content:', error)
      throw error
    }
  }
}

module.exports = new IPFSService()
