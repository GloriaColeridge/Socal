const mongoose = require('mongoose')

const postSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 2000
  },
  images: [{
    type: String, // IPFS hash
    required: false
  }],
  video: {
    type: String, // IPFS hash
    required: false
  },
  nft: {
    contractAddress: String,
    tokenId: String,
    metadata: {
      name: String,
      description: String,
      image: String
    }
  },
  hashtags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  mentions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  likes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  comments: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment'
  }],
  shares: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  tips: [{
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    amount: {
      type: Number,
      required: true
    },
    token: {
      type: String,
      default: 'SOCIAL'
    },
    transactionHash: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  totalTips: {
    type: Number,
    default: 0
  },
  totalLikes: {
    type: Number,
    default: 0
  },
  totalComments: {
    type: Number,
    default: 0
  },
  totalShares: {
    type: Number,
    default: 0
  },
  engagementScore: {
    type: Number,
    default: 0
  },
  isNsfw: {
    type: Boolean,
    default: false
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  },
  blockchainData: {
    transactionHash: String,
    blockNumber: Number,
    gasUsed: Number,
    ipfsHash: String
  },
  visibility: {
    type: String,
    enum: ['public', 'followers', 'private'],
    default: 'public'
  }
}, {
  timestamps: true
})

// Indexes
postSchema.index({ author: 1, createdAt: -1 })
postSchema.index({ hashtags: 1 })
postSchema.index({ mentions: 1 })
postSchema.index({ engagementScore: -1 })
postSchema.index({ createdAt: -1 })
postSchema.index({ isDeleted: 1, visibility: 1 })

// Virtual for like count
postSchema.virtual('likeCount').get(function() {
  return this.likes.length
})

// Virtual for comment count
postSchema.virtual('commentCount').get(function() {
  return this.comments.length
})

// Virtual for share count
postSchema.virtual('shareCount').get(function() {
  return this.shares.length
})

// Methods
postSchema.methods.addLike = function(userId) {
  const existingLike = this.likes.find(like => like.user.equals(userId))
  if (!existingLike) {
    this.likes.push({ user: userId })
    this.totalLikes = this.likes.length
    this.updateEngagementScore()
    return this.save()
  }
  return Promise.resolve(this)
}

postSchema.methods.removeLike = function(userId) {
  this.likes = this.likes.filter(like => !like.user.equals(userId))
  this.totalLikes = this.likes.length
  this.updateEngagementScore()
  return this.save()
}

postSchema.methods.addShare = function(userId) {
  const existingShare = this.shares.find(share => share.user.equals(userId))
  if (!existingShare) {
    this.shares.push({ user: userId })
    this.totalShares = this.shares.length
    this.updateEngagementScore()
    return this.save()
  }
  return Promise.resolve(this)
}

postSchema.methods.addTip = function(fromUserId, amount, token = 'SOCIAL', transactionHash) {
  this.tips.push({
    from: fromUserId,
    amount,
    token,
    transactionHash
  })
  this.totalTips += amount
  this.updateEngagementScore()
  return this.save()
}

postSchema.methods.updateEngagementScore = function() {
  // Calculate engagement score based on various factors
  const likeWeight = this.totalLikes * 1
  const commentWeight = this.totalComments * 3
  const shareWeight = this.totalShares * 5
  const tipWeight = this.totalTips * 0.1
  
  this.engagementScore = likeWeight + commentWeight + shareWeight + tipWeight
  return this.save()
}

postSchema.methods.addComment = function(commentId) {
  if (!this.comments.includes(commentId)) {
    this.comments.push(commentId)
    this.totalComments = this.comments.length
    this.updateEngagementScore()
    return this.save()
  }
  return Promise.resolve(this)
}

postSchema.methods.removeComment = function(commentId) {
  this.comments = this.comments.filter(id => !id.equals(commentId))
  this.totalComments = this.comments.length
  this.updateEngagementScore()
  return this.save()
}

postSchema.methods.softDelete = function() {
  this.isDeleted = true
  this.deletedAt = new Date()
  return this.save()
}

// Static methods
postSchema.statics.findByAuthor = function(authorId, limit = 20, skip = 0) {
  return this.find({ author: authorId, isDeleted: false })
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .populate('author', 'username displayName avatar')
    .populate('comments', 'content author createdAt')
}

postSchema.statics.findByHashtag = function(hashtag, limit = 20, skip = 0) {
  return this.find({ 
    hashtags: hashtag.toLowerCase(), 
    isDeleted: false 
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .populate('author', 'username displayName avatar')
}

postSchema.statics.getTrending = function(limit = 20) {
  return this.find({ isDeleted: false })
    .sort({ engagementScore: -1, createdAt: -1 })
    .limit(limit)
    .populate('author', 'username displayName avatar')
}

postSchema.statics.search = function(query, limit = 20, skip = 0) {
  return this.find({
    $or: [
      { content: { $regex: query, $options: 'i' } },
      { hashtags: { $in: [query.toLowerCase()] } }
    ],
    isDeleted: false
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .populate('author', 'username displayName avatar')
}

module.exports = mongoose.model('Post', postSchema)
