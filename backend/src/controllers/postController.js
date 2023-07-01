const Post = require('../models/Post')
const User = require('../models/User')
const Comment = require('../models/Comment')

// @desc    Get all posts
// @route   GET /api/posts
// @access  Public
const getPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    const posts = await Post.find({ isDeleted: false })
      .populate('author', 'username displayName avatar socialScore')
      .populate('comments', 'content author createdAt')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)

    const total = await Post.countDocuments({ isDeleted: false })

    res.json({
      success: true,
      data: {
        posts,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    })
  } catch (error) {
    console.error('Get posts error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting posts'
    })
  }
}

// @desc    Get single post
// @route   GET /api/posts/:id
// @access  Public
const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username displayName avatar socialScore')
      .populate({
        path: 'comments',
        populate: {
          path: 'author',
          select: 'username displayName avatar'
        }
      })

    if (!post || post.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      })
    }

    res.json({
      success: true,
      data: { post }
    })
  } catch (error) {
    console.error('Get post error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting post'
    })
  }
}

// @desc    Create new post
// @route   POST /api/posts
// @access  Private
const createPost = async (req, res) => {
  try {
    const { content, images, video, hashtags, mentions, visibility } = req.body
    const authorId = req.user.id

    // Validate content
    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Post content is required'
      })
    }

    if (content.length > 2000) {
      return res.status(400).json({
        success: false,
        error: 'Post content too long (max 2000 characters)'
      })
    }

    // Create post
    const post = await Post.create({
      author: authorId,
      content: content.trim(),
      images: images || [],
      video: video || '',
      hashtags: hashtags || [],
      mentions: mentions || [],
      visibility: visibility || 'public'
    })

    // Populate author info
    await post.populate('author', 'username displayName avatar socialScore')

    // Update user's post count and social score
    await User.findByIdAndUpdate(authorId, {
      $inc: { posts: 1 },
      $push: { posts: post._id }
    })

    // Update social score
    const user = await User.findById(authorId)
    await user.updateSocialScore()

    res.status(201).json({
      success: true,
      data: { post }
    })
  } catch (error) {
    console.error('Create post error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error creating post'
    })
  }
}

// @desc    Update post
// @route   PUT /api/posts/:id
// @access  Private
const updatePost = async (req, res) => {
  try {
    const { content, images, video, hashtags, visibility } = req.body
    const postId = req.params.id
    const userId = req.user.id

    const post = await Post.findById(postId)
    if (!post || post.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      })
    }

    // Check if user is the author
    if (post.author.toString() !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this post'
      })
    }

    // Update post
    const updateData = {}
    if (content !== undefined) updateData.content = content.trim()
    if (images !== undefined) updateData.images = images
    if (video !== undefined) updateData.video = video
    if (hashtags !== undefined) updateData.hashtags = hashtags
    if (visibility !== undefined) updateData.visibility = visibility

    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      updateData,
      { new: true, runValidators: true }
    ).populate('author', 'username displayName avatar socialScore')

    res.json({
      success: true,
      data: { post: updatedPost }
    })
  } catch (error) {
    console.error('Update post error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error updating post'
    })
  }
}

// @desc    Delete post
// @route   DELETE /api/posts/:id
// @access  Private
const deletePost = async (req, res) => {
  try {
    const postId = req.params.id
    const userId = req.user.id

    const post = await Post.findById(postId)
    if (!post || post.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      })
    }

    // Check if user is the author
    if (post.author.toString() !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this post'
      })
    }

    // Soft delete post
    await post.softDelete()

    // Update user's post count
    await User.findByIdAndUpdate(userId, {
      $inc: { posts: -1 },
      $pull: { posts: postId }
    })

    res.json({
      success: true,
      message: 'Post deleted successfully'
    })
  } catch (error) {
    console.error('Delete post error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error deleting post'
    })
  }
}

// @desc    Like a post
// @route   POST /api/posts/:id/like
// @access  Private
const likePost = async (req, res) => {
  try {
    const postId = req.params.id
    const userId = req.user.id

    const post = await Post.findById(postId)
    if (!post || post.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      })
    }

    await post.addLike(userId)

    // Update social scores
    await User.findById(userId).then(user => user.updateSocialScore())
    await User.findById(post.author).then(user => user.updateSocialScore())

    res.json({
      success: true,
      message: 'Post liked successfully',
      likes: post.totalLikes
    })
  } catch (error) {
    console.error('Like post error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error liking post'
    })
  }
}

// @desc    Unlike a post
// @route   DELETE /api/posts/:id/like
// @access  Private
const unlikePost = async (req, res) => {
  try {
    const postId = req.params.id
    const userId = req.user.id

    const post = await Post.findById(postId)
    if (!post || post.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      })
    }

    await post.removeLike(userId)

    // Update social scores
    await User.findById(userId).then(user => user.updateSocialScore())
    await User.findById(post.author).then(user => user.updateSocialScore())

    res.json({
      success: true,
      message: 'Post unliked successfully',
      likes: post.totalLikes
    })
  } catch (error) {
    console.error('Unlike post error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error unliking post'
    })
  }
}

// @desc    Share a post
// @route   POST /api/posts/:id/share
// @access  Private
const sharePost = async (req, res) => {
  try {
    const postId = req.params.id
    const userId = req.user.id

    const post = await Post.findById(postId)
    if (!post || post.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      })
    }

    await post.addShare(userId)

    // Update social scores
    await User.findById(userId).then(user => user.updateSocialScore())
    await User.findById(post.author).then(user => user.updateSocialScore())

    res.json({
      success: true,
      message: 'Post shared successfully',
      shares: post.totalShares
    })
  } catch (error) {
    console.error('Share post error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error sharing post'
    })
  }
}

// @desc    Tip a post
// @route   POST /api/posts/:id/tip
// @access  Private
const tipPost = async (req, res) => {
  try {
    const postId = req.params.id
    const { amount, token } = req.body
    const userId = req.user.id

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid tip amount'
      })
    }

    const post = await Post.findById(postId)
    if (!post || post.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      })
    }

    if (post.author.toString() === userId) {
      return res.status(400).json({
        success: false,
        error: 'Cannot tip your own post'
      })
    }

    // In a real implementation, this would interact with smart contracts
    await post.addTip(userId, amount, token || 'SOCIAL')

    // Update social scores
    await User.findById(userId).then(user => user.updateSocialScore())
    await User.findById(post.author).then(user => user.updateSocialScore())

    res.json({
      success: true,
      message: 'Post tipped successfully',
      totalTips: post.totalTips
    })
  } catch (error) {
    console.error('Tip post error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error tipping post'
    })
  }
}

// @desc    Get trending posts
// @route   GET /api/posts/trending
// @access  Public
const getTrendingPosts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20
    const posts = await Post.getTrending(limit)

    res.json({
      success: true,
      data: { posts }
    })
  } catch (error) {
    console.error('Get trending posts error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting trending posts'
    })
  }
}

// @desc    Search posts
// @route   GET /api/posts/search
// @access  Public
const searchPosts = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      })
    }

    const skip = (page - 1) * limit
    const posts = await Post.search(q, limit, skip)
    const total = await Post.countDocuments({
      $or: [
        { content: { $regex: q, $options: 'i' } },
        { hashtags: { $in: [q.toLowerCase()] } }
      ],
      isDeleted: false
    })

    res.json({
      success: true,
      data: {
        posts,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    })
  } catch (error) {
    console.error('Search posts error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error searching posts'
    })
  }
}

// @desc    Get posts by hashtag
// @route   GET /api/posts/hashtag/:hashtag
// @access  Public
const getPostsByHashtag = async (req, res) => {
  try {
    const { hashtag } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    const posts = await Post.findByHashtag(hashtag, limit, skip)
    const total = await Post.countDocuments({
      hashtags: hashtag.toLowerCase(),
      isDeleted: false
    })

    res.json({
      success: true,
      data: {
        posts,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    })
  } catch (error) {
    console.error('Get posts by hashtag error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting posts by hashtag'
    })
  }
}

// @desc    Get posts by user
// @route   GET /api/posts/user/:userId
// @access  Public
const getPostsByUser = async (req, res) => {
  try {
    const { userId } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    const posts = await Post.findByAuthor(userId, limit, skip)
    const total = await Post.countDocuments({
      author: userId,
      isDeleted: false
    })

    res.json({
      success: true,
      data: {
        posts,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    })
  } catch (error) {
    console.error('Get posts by user error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting posts by user'
    })
  }
}

module.exports = {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  sharePost,
  tipPost,
  getTrendingPosts,
  searchPosts,
  getPostsByHashtag,
  getPostsByUser
}
