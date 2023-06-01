const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  address: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  displayName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  bio: {
    type: String,
    maxlength: 500,
    default: ''
  },
  avatar: {
    type: String,
    default: ''
  },
  coverImage: {
    type: String,
    default: ''
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  followers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  following: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  posts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }],
  tokenBalance: {
    type: Number,
    default: 0
  },
  totalEarned: {
    type: Number,
    default: 0
  },
  socialScore: {
    type: Number,
    default: 0
  },
  preferences: {
    notifications: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      mentions: { type: Boolean, default: true },
      likes: { type: Boolean, default: true },
      comments: { type: Boolean, default: true }
    },
    privacy: {
      profileVisibility: { type: String, enum: ['public', 'followers', 'private'], default: 'public' },
      showEmail: { type: Boolean, default: false },
      showWallet: { type: Boolean, default: true }
    }
  },
  lastActive: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
})

// Indexes
userSchema.index({ address: 1 })
userSchema.index({ username: 1 })
userSchema.index({ socialScore: -1 })
userSchema.index({ createdAt: -1 })

// Virtual for follower count
userSchema.virtual('followerCount').get(function() {
  return this.followers.length
})

// Virtual for following count
userSchema.virtual('followingCount').get(function() {
  return this.following.length
})

// Virtual for post count
userSchema.virtual('postCount').get(function() {
  return this.posts.length
})

// Methods
userSchema.methods.follow = function(userId) {
  if (!this.following.includes(userId)) {
    this.following.push(userId)
    return this.save()
  }
  return Promise.resolve(this)
}

userSchema.methods.unfollow = function(userId) {
  this.following = this.following.filter(id => !id.equals(userId))
  return this.save()
}

userSchema.methods.addFollower = function(userId) {
  if (!this.followers.includes(userId)) {
    this.followers.push(userId)
    return this.save()
  }
  return Promise.resolve(this)
}

userSchema.methods.removeFollower = function(userId) {
  this.followers = this.followers.filter(id => !id.equals(userId))
  return this.save()
}

userSchema.methods.updateSocialScore = function() {
  // Calculate social score based on various factors
  const followerWeight = this.followers.length * 2
  const postWeight = this.posts.length * 1
  const tokenWeight = this.tokenBalance * 0.1
  
  this.socialScore = followerWeight + postWeight + tokenWeight
  return this.save()
}

// Static methods
userSchema.statics.findByAddress = function(address) {
  return this.findOne({ address: address.toLowerCase() })
}

userSchema.statics.findByUsername = function(username) {
  return this.findOne({ username: username.toLowerCase() })
}

userSchema.statics.getTopUsers = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ socialScore: -1 })
    .limit(limit)
    .select('address username displayName avatar socialScore tokenBalance')
}

module.exports = mongoose.model('User', userSchema)
