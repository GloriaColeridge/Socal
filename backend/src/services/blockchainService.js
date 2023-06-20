const { ethers } = require('ethers')
const SocialToken = require('../contracts/SocialToken.json')
const SocialPlatform = require('../contracts/SocialPlatform.json')
const Governance = require('../contracts/Governance.json')

class BlockchainService {
  constructor() {
    this.provider = null
    this.socialToken = null
    this.socialPlatform = null
    this.governance = null
    this.wallet = null
  }

  // Initialize blockchain connection
  async initialize() {
    try {
      // Initialize provider
      this.provider = new ethers.providers.JsonRpcProvider(
        process.env.RPC_URL || 'http://localhost:8545'
      )

      // Initialize wallet
      this.wallet = new ethers.Wallet(
        process.env.PRIVATE_KEY,
        this.provider
      )

      // Initialize contracts
      await this.initializeContracts()

      console.log('Blockchain service initialized successfully')
    } catch (error) {
      console.error('Failed to initialize blockchain service:', error)
      throw error
    }
  }

  // Initialize smart contracts
  async initializeContracts() {
    try {
      const socialTokenAddress = process.env.SOCIAL_TOKEN_ADDRESS
      const socialPlatformAddress = process.env.SOCIAL_PLATFORM_ADDRESS
      const governanceAddress = process.env.GOVERNANCE_ADDRESS

      if (socialTokenAddress) {
        this.socialToken = new ethers.Contract(
          socialTokenAddress,
          SocialToken.abi,
          this.wallet
        )
      }

      if (socialPlatformAddress) {
        this.socialPlatform = new ethers.Contract(
          socialPlatformAddress,
          SocialPlatform.abi,
          this.wallet
        )
      }

      if (governanceAddress) {
        this.governance = new ethers.Contract(
          governanceAddress,
          Governance.abi,
          this.wallet
        )
      }
    } catch (error) {
      console.error('Failed to initialize contracts:', error)
      throw error
    }
  }

  // Get user token balance
  async getTokenBalance(address) {
    try {
      if (!this.socialToken) {
        throw new Error('Social token contract not initialized')
      }

      const balance = await this.socialToken.balanceOf(address)
      return ethers.utils.formatEther(balance)
    } catch (error) {
      console.error('Failed to get token balance:', error)
      throw error
    }
  }

  // Transfer tokens
  async transferTokens(fromAddress, toAddress, amount) {
    try {
      if (!this.socialToken) {
        throw new Error('Social token contract not initialized')
      }

      const amountWei = ethers.utils.parseEther(amount.toString())
      
      const tx = await this.socialToken.transfer(toAddress, amountWei)
      const receipt = await tx.wait()

      return {
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      }
    } catch (error) {
      console.error('Failed to transfer tokens:', error)
      throw error
    }
  }

  // Mint tokens (only for authorized addresses)
  async mintTokens(toAddress, amount, reason) {
    try {
      if (!this.socialToken) {
        throw new Error('Social token contract not initialized')
      }

      const amountWei = ethers.utils.parseEther(amount.toString())
      
      const tx = await this.socialToken.mint(toAddress, amountWei, reason)
      const receipt = await tx.wait()

      return {
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      }
    } catch (error) {
      console.error('Failed to mint tokens:', error)
      throw error
    }
  }

  // Create post on blockchain
  async createPost(authorAddress, content, ipfsHash) {
    try {
      if (!this.socialPlatform) {
        throw new Error('Social platform contract not initialized')
      }

      const tx = await this.socialPlatform.createPost(content, ipfsHash)
      const receipt = await tx.wait()

      // Get post ID from event
      const event = receipt.events.find(e => e.event === 'PostCreated')
      const postId = event ? event.args.id.toString() : null

      return {
        postId,
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      }
    } catch (error) {
      console.error('Failed to create post on blockchain:', error)
      throw error
    }
  }

  // Like post on blockchain
  async likePost(postId, userAddress) {
    try {
      if (!this.socialPlatform) {
        throw new Error('Social platform contract not initialized')
      }

      const tx = await this.socialPlatform.likePost(postId)
      const receipt = await tx.wait()

      return {
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      }
    } catch (error) {
      console.error('Failed to like post on blockchain:', error)
      throw error
    }
  }

  // Comment on post
  async createComment(postId, authorAddress, content) {
    try {
      if (!this.socialPlatform) {
        throw new Error('Social platform contract not initialized')
      }

      const tx = await this.socialPlatform.createComment(postId, content)
      const receipt = await tx.wait()

      // Get comment ID from event
      const event = receipt.events.find(e => e.event === 'CommentCreated')
      const commentId = event ? event.args.id.toString() : null

      return {
        commentId,
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      }
    } catch (error) {
      console.error('Failed to create comment on blockchain:', error)
      throw error
    }
  }

  // Tip post
  async tipPost(postId, fromAddress, amount) {
    try {
      if (!this.socialPlatform) {
        throw new Error('Social platform contract not initialized')
      }

      const amountWei = ethers.utils.parseEther(amount.toString())
      
      const tx = await this.socialPlatform.tipPost(postId, amountWei)
      const receipt = await tx.wait()

      return {
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      }
    } catch (error) {
      console.error('Failed to tip post on blockchain:', error)
      throw error
    }
  }

  // Get post data from blockchain
  async getPost(postId) {
    try {
      if (!this.socialPlatform) {
        throw new Error('Social platform contract not initialized')
      }

      const post = await this.socialPlatform.getPost(postId)
      
      return {
        id: post.id.toString(),
        author: post.author,
        content: post.content,
        ipfsHash: post.ipfsHash,
        timestamp: new Date(parseInt(post.timestamp) * 1000),
        likes: post.likes.toString(),
        comments: post.comments.toString(),
        shares: post.shares.toString(),
        tips: ethers.utils.formatEther(post.tips),
        isDeleted: post.isDeleted
      }
    } catch (error) {
      console.error('Failed to get post from blockchain:', error)
      throw error
    }
  }

  // Get comment data from blockchain
  async getComment(commentId) {
    try {
      if (!this.socialPlatform) {
        throw new Error('Social platform contract not initialized')
      }

      const comment = await this.socialPlatform.getComment(commentId)
      
      return {
        id: comment.id.toString(),
        postId: comment.postId.toString(),
        author: comment.author,
        content: comment.content,
        timestamp: new Date(parseInt(comment.timestamp) * 1000),
        likes: comment.likes.toString(),
        isDeleted: comment.isDeleted
      }
    } catch (error) {
      console.error('Failed to get comment from blockchain:', error)
      throw error
    }
  }

  // Get user's posts from blockchain
  async getUserPosts(userAddress, offset = 0, limit = 20) {
    try {
      if (!this.socialPlatform) {
        throw new Error('Social platform contract not initialized')
      }

      const postIds = await this.socialPlatform.getUserPosts(userAddress, offset, limit)
      return postIds.map(id => id.toString())
    } catch (error) {
      console.error('Failed to get user posts from blockchain:', error)
      throw error
    }
  }

  // Get total posts count
  async getTotalPosts() {
    try {
      if (!this.socialPlatform) {
        throw new Error('Social platform contract not initialized')
      }

      const total = await this.socialPlatform.getTotalPosts()
      return total.toString()
    } catch (error) {
      console.error('Failed to get total posts from blockchain:', error)
      throw error
    }
  }

  // Verify wallet signature
  async verifySignature(address, message, signature) {
    try {
      const recoveredAddress = ethers.utils.verifyMessage(message, signature)
      return recoveredAddress.toLowerCase() === address.toLowerCase()
    } catch (error) {
      console.error('Failed to verify signature:', error)
      return false
    }
  }

  // Get current block number
  async getCurrentBlockNumber() {
    try {
      return await this.provider.getBlockNumber()
    } catch (error) {
      console.error('Failed to get current block number:', error)
      throw error
    }
  }

  // Get gas price
  async getGasPrice() {
    try {
      const gasPrice = await this.provider.getGasPrice()
      return ethers.utils.formatUnits(gasPrice, 'gwei')
    } catch (error) {
      console.error('Failed to get gas price:', error)
      throw error
    }
  }

  // Estimate gas for transaction
  async estimateGas(transaction) {
    try {
      const gasEstimate = await this.provider.estimateGas(transaction)
      return gasEstimate.toString()
    } catch (error) {
      console.error('Failed to estimate gas:', error)
      throw error
    }
  }

  // Get transaction receipt
  async getTransactionReceipt(txHash) {
    try {
      return await this.provider.getTransactionReceipt(txHash)
    } catch (error) {
      console.error('Failed to get transaction receipt:', error)
      throw error
    }
  }

  // Wait for transaction confirmation
  async waitForTransaction(txHash, confirmations = 1) {
    try {
      return await this.provider.waitForTransaction(txHash, confirmations)
    } catch (error) {
      console.error('Failed to wait for transaction:', error)
      throw error
    }
  }

  // Get contract events
  async getContractEvents(contractName, eventName, fromBlock = 0, toBlock = 'latest') {
    try {
      let contract
      switch (contractName) {
        case 'SocialToken':
          contract = this.socialToken
          break
        case 'SocialPlatform':
          contract = this.socialPlatform
          break
        case 'Governance':
          contract = this.governance
          break
        default:
          throw new Error('Unknown contract name')
      }

      if (!contract) {
        throw new Error(`${contractName} contract not initialized`)
      }

      const filter = contract.filters[eventName]()
      const events = await contract.queryFilter(filter, fromBlock, toBlock)
      
      return events.map(event => ({
        transactionHash: event.transactionHash,
        blockNumber: event.blockNumber,
        args: event.args
      }))
    } catch (error) {
      console.error(`Failed to get ${eventName} events:`, error)
      throw error
    }
  }
}

module.exports = new BlockchainService()
