const mongoose = require('mongoose')

const commentSchema = new mongoose.Schema({
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 1000
  },
  parentComment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null
  },
  replies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment'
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
  totalLikes: {
    type: Number,
    default: 0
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
    gasUsed: Number
  }
}, {
  timestamps: true
})

// Indexes
commentSchema.index({ post: 1, createdAt: -1 })
commentSchema.index({ author: 1 })
commentSchema.index({ parentComment: 1 })
commentSchema.index({ isDeleted: 1 })

// Virtual for like count
commentSchema.virtual('likeCount').get(function() {
  return this.likes.length
})

// Virtual for reply count
commentSchema.virtual('replyCount').get(function() {
  return this.replies.length
})

// Methods
commentSchema.methods.addLike = function(userId) {
  const existingLike = this.likes.find(like => like.user.equals(userId))
  if (!existingLike) {
    this.likes.push({ user: userId })
    this.totalLikes = this.likes.length
    return this.save()
  }
  return Promise.resolve(this)
}

commentSchema.methods.removeLike = function(userId) {
  this.likes = this.likes.filter(like => !like.user.equals(userId))
  this.totalLikes = this.likes.length
  return this.save()
}

commentSchema.methods.addReply = function(replyId) {
  if (!this.replies.includes(replyId)) {
    this.replies.push(replyId)
    return this.save()
  }
  return Promise.resolve(this)
}

commentSchema.methods.softDelete = function() {
  this.isDeleted = true
  this.deletedAt = new Date()
  return this.save()
}

// Static methods
commentSchema.statics.findByPost = function(postId, limit = 20, skip = 0) {
  return this.find({ 
    post: postId, 
    parentComment: null, 
    isDeleted: false 
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .populate('author', 'username displayName avatar')
    .populate({
      path: 'replies',
      match: { isDeleted: false },
      options: { sort: { createdAt: 1 } },
      populate: {
        path: 'author',
        select: 'username displayName avatar'
      }
    })
}

commentSchema.statics.findReplies = function(parentCommentId, limit = 10, skip = 0) {
  return this.find({ 
    parentComment: parentCommentId, 
    isDeleted: false 
  })
    .sort({ createdAt: 1 })
    .limit(limit)
    .skip(skip)
    .populate('author', 'username displayName avatar')
}

module.exports = mongoose.model('Comment', commentSchema)
