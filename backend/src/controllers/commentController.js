const Comment = require('../models/Comment')
const Post = require('../models/Post')
const User = require('../models/User')

// @desc    Get comments for a post
// @route   GET /api/comments/post/:postId
// @access  Public
const getComments = async (req, res) => {
  try {
    const { postId } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    // Check if post exists
    const post = await Post.findById(postId)
    if (!post || post.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      })
    }

    const comments = await Comment.findByPost(postId, limit, skip)
    const total = await Comment.countDocuments({
      post: postId,
      parentComment: null,
      isDeleted: false
    })

    res.json({
      success: true,
      data: {
        comments,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    })
  } catch (error) {
    console.error('Get comments error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting comments'
    })
  }
}

// @desc    Get single comment
// @route   GET /api/comments/:id
// @access  Public
const getCommentById = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id)
      .populate('author', 'username displayName avatar socialScore')
      .populate('post', 'content author')

    if (!comment || comment.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Comment not found'
      })
    }

    res.json({
      success: true,
      data: { comment }
    })
  } catch (error) {
    console.error('Get comment error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting comment'
    })
  }
}

// @desc    Create new comment
// @route   POST /api/comments
// @access  Private
const createComment = async (req, res) => {
  try {
    const { postId, content, parentComment } = req.body
    const authorId = req.user.id

    // Validate content
    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Comment content is required'
      })
    }

    if (content.length > 1000) {
      return res.status(400).json({
        success: false,
        error: 'Comment content too long (max 1000 characters)'
      })
    }

    // Check if post exists
    const post = await Post.findById(postId)
    if (!post || post.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      })
    }

    // Check if parent comment exists (for replies)
    if (parentComment) {
      const parent = await Comment.findById(parentComment)
      if (!parent || parent.isDeleted) {
        return res.status(404).json({
          success: false,
          error: 'Parent comment not found'
        })
      }
    }

    // Create comment
    const comment = await Comment.create({
      post: postId,
      author: authorId,
      content: content.trim(),
      parentComment: parentComment || null
    })

    // Add comment to post
    await post.addComment(comment._id)

    // Add reply to parent comment if applicable
    if (parentComment) {
      const parent = await Comment.findById(parentComment)
      await parent.addReply(comment._id)
    }

    // Populate author info
    await comment.populate('author', 'username displayName avatar socialScore')

    // Update user's comment count and social score
    await User.findByIdAndUpdate(authorId, {
      $inc: { comments: 1 },
      $push: { comments: comment._id }
    })

    // Update social scores
    const user = await User.findById(authorId)
    await user.updateSocialScore()

    const postAuthor = await User.findById(post.author)
    await postAuthor.updateSocialScore()

    res.status(201).json({
      success: true,
      data: { comment }
    })
  } catch (error) {
    console.error('Create comment error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error creating comment'
    })
  }
}

// @desc    Update comment
// @route   PUT /api/comments/:id
// @access  Private
const updateComment = async (req, res) => {
  try {
    const { content } = req.body
    const commentId = req.params.id
    const userId = req.user.id

    const comment = await Comment.findById(commentId)
    if (!comment || comment.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Comment not found'
      })
    }

    // Check if user is the author
    if (comment.author.toString() !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this comment'
      })
    }

    // Validate content
    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Comment content is required'
      })
    }

    if (content.length > 1000) {
      return res.status(400).json({
        success: false,
        error: 'Comment content too long (max 1000 characters)'
      })
    }

    // Update comment
    const updatedComment = await Comment.findByIdAndUpdate(
      commentId,
      { content: content.trim() },
      { new: true, runValidators: true }
    ).populate('author', 'username displayName avatar socialScore')

    res.json({
      success: true,
      data: { comment: updatedComment }
    })
  } catch (error) {
    console.error('Update comment error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error updating comment'
    })
  }
}

// @desc    Delete comment
// @route   DELETE /api/comments/:id
// @access  Private
const deleteComment = async (req, res) => {
  try {
    const commentId = req.params.id
    const userId = req.user.id

    const comment = await Comment.findById(commentId)
    if (!comment || comment.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Comment not found'
      })
    }

    // Check if user is the author
    if (comment.author.toString() !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this comment'
      })
    }

    // Soft delete comment
    await comment.softDelete()

    // Remove comment from post
    const post = await Post.findById(comment.post)
    if (post) {
      await post.removeComment(commentId)
    }

    // Remove reply from parent comment if applicable
    if (comment.parentComment) {
      const parent = await Comment.findById(comment.parentComment)
      if (parent) {
        parent.replies = parent.replies.filter(id => !id.equals(commentId))
        await parent.save()
      }
    }

    // Update user's comment count
    await User.findByIdAndUpdate(userId, {
      $inc: { comments: -1 },
      $pull: { comments: commentId }
    })

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    })
  } catch (error) {
    console.error('Delete comment error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error deleting comment'
    })
  }
}

// @desc    Like a comment
// @route   POST /api/comments/:id/like
// @access  Private
const likeComment = async (req, res) => {
  try {
    const commentId = req.params.id
    const userId = req.user.id

    const comment = await Comment.findById(commentId)
    if (!comment || comment.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Comment not found'
      })
    }

    await comment.addLike(userId)

    // Update social scores
    await User.findById(userId).then(user => user.updateSocialScore())
    await User.findById(comment.author).then(user => user.updateSocialScore())

    res.json({
      success: true,
      message: 'Comment liked successfully',
      likes: comment.totalLikes
    })
  } catch (error) {
    console.error('Like comment error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error liking comment'
    })
  }
}

// @desc    Unlike a comment
// @route   DELETE /api/comments/:id/like
// @access  Private
const unlikeComment = async (req, res) => {
  try {
    const commentId = req.params.id
    const userId = req.user.id

    const comment = await Comment.findById(commentId)
    if (!comment || comment.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Comment not found'
      })
    }

    await comment.removeLike(userId)

    // Update social scores
    await User.findById(userId).then(user => user.updateSocialScore())
    await User.findById(comment.author).then(user => user.updateSocialScore())

    res.json({
      success: true,
      message: 'Comment unliked successfully',
      likes: comment.totalLikes
    })
  } catch (error) {
    console.error('Unlike comment error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error unliking comment'
    })
  }
}

// @desc    Get replies to a comment
// @route   GET /api/comments/:id/replies
// @access  Public
const getReplies = async (req, res) => {
  try {
    const { id } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 10
    const skip = (page - 1) * limit

    const replies = await Comment.findReplies(id, limit, skip)
    const total = await Comment.countDocuments({
      parentComment: id,
      isDeleted: false
    })

    res.json({
      success: true,
      data: {
        replies,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    })
  } catch (error) {
    console.error('Get replies error:', error)
    res.status(500).json({
      success: false,
      error: 'Server error getting replies'
    })
  }
}

module.exports = {
  getComments,
  getCommentById,
  createComment,
  updateComment,
  deleteComment,
  likeComment,
  unlikeComment,
  getReplies
}
