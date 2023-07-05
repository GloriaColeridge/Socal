const nodemailer = require('nodemailer')
const { createClient } = require('redis')
const User = require('../models/User')

class NotificationService {
  constructor() {
    this.emailTransporter = null
    this.redisClient = null
    this.isInitialized = false
  }

  // Initialize notification service
  async initialize() {
    try {
      // Initialize email transporter
      if (process.env.SMTP_HOST) {
        this.emailTransporter = nodemailer.createTransporter({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT) || 587,
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        })
      }

      // Initialize Redis client for real-time notifications
      if (process.env.REDIS_URL) {
        this.redisClient = createClient({
          url: process.env.REDIS_URL
        })
        
        this.redisClient.on('error', (err) => {
          console.error('Redis Client Error:', err)
        })
        
        await this.redisClient.connect()
      }

      this.isInitialized = true
      console.log('Notification service initialized successfully')
    } catch (error) {
      console.error('Failed to initialize notification service:', error)
      throw error
    }
  }

  // Send email notification
  async sendEmail(to, subject, html, text = null) {
    try {
      if (!this.emailTransporter) {
        console.warn('Email transporter not configured')
        return false
      }

      const mailOptions = {
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to,
        subject,
        html,
        text: text || html.replace(/<[^>]*>/g, '') // Strip HTML for text version
      }

      const result = await this.emailTransporter.sendMail(mailOptions)
      console.log('Email sent successfully:', result.messageId)
      return true
    } catch (error) {
      console.error('Failed to send email:', error)
      return false
    }
  }

  // Send real-time notification via Redis
  async sendRealtimeNotification(userId, type, data) {
    try {
      if (!this.redisClient) {
        console.warn('Redis client not configured')
        return false
      }

      const notification = {
        type,
        data,
        timestamp: new Date().toISOString(),
        read: false
      }

      // Store notification in user's notification list
      await this.redisClient.lPush(`notifications:${userId}`, JSON.stringify(notification))
      
      // Set expiration (30 days)
      await this.redisClient.expire(`notifications:${userId}`, 30 * 24 * 60 * 60)
      
      // Publish to user's notification channel
      await this.redisClient.publish(`user:${userId}:notifications`, JSON.stringify(notification))
      
      return true
    } catch (error) {
      console.error('Failed to send real-time notification:', error)
      return false
    }
  }

  // Get user notifications
  async getUserNotifications(userId, limit = 50, offset = 0) {
    try {
      if (!this.redisClient) {
        return []
      }

      const notifications = await this.redisClient.lRange(
        `notifications:${userId}`,
        offset,
        offset + limit - 1
      )

      return notifications.map(notification => JSON.parse(notification))
    } catch (error) {
      console.error('Failed to get user notifications:', error)
      return []
    }
  }

  // Mark notification as read
  async markNotificationAsRead(userId, notificationId) {
    try {
      if (!this.redisClient) {
        return false
      }

      const notifications = await this.redisClient.lRange(`notifications:${userId}`, 0, -1)
      
      for (let i = 0; i < notifications.length; i++) {
        const notification = JSON.parse(notifications[i])
        if (notification.id === notificationId) {
          notification.read = true
          await this.redisClient.lSet(`notifications:${userId}`, i, JSON.stringify(notification))
          return true
        }
      }

      return false
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
      return false
    }
  }

  // Mark all notifications as read
  async markAllNotificationsAsRead(userId) {
    try {
      if (!this.redisClient) {
        return false
      }

      const notifications = await this.redisClient.lRange(`notifications:${userId}`, 0, -1)
      
      for (let i = 0; i < notifications.length; i++) {
        const notification = JSON.parse(notifications[i])
        notification.read = true
        await this.redisClient.lSet(`notifications:${userId}`, i, JSON.stringify(notification))
      }

      return true
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error)
      return false
    }
  }

  // Get unread notification count
  async getUnreadCount(userId) {
    try {
      if (!this.redisClient) {
        return 0
      }

      const notifications = await this.redisClient.lRange(`notifications:${userId}`, 0, -1)
      const unreadCount = notifications.filter(notification => {
        const parsed = JSON.parse(notification)
        return !parsed.read
      }).length

      return unreadCount
    } catch (error) {
      console.error('Failed to get unread count:', error)
      return 0
    }
  }

  // Post-related notifications
  async notifyPostLiked(postId, postAuthorId, likerId) {
    try {
      const liker = await User.findById(likerId).select('username displayName')
      const postAuthor = await User.findById(postAuthorId).select('preferences')

      if (!liker || !postAuthor) return false

      // Check if user wants like notifications
      if (postAuthor.preferences?.notifications?.likes === false) {
        return false
      }

      const data = {
        postId,
        liker: {
          id: liker._id,
          username: liker.username,
          displayName: liker.displayName
        }
      }

      await this.sendRealtimeNotification(postAuthorId, 'post_liked', data)

      // Send email if enabled
      if (postAuthor.preferences?.notifications?.email === true) {
        const subject = `${liker.displayName} liked your post`
        const html = `
          <h2>Your post was liked!</h2>
          <p><strong>${liker.displayName}</strong> (@${liker.username}) liked your post.</p>
          <p><a href="${process.env.FRONTEND_URL}/post/${postId}">View post</a></p>
        `
        
        await this.sendEmail(postAuthor.email, subject, html)
      }

      return true
    } catch (error) {
      console.error('Failed to notify post liked:', error)
      return false
    }
  }

  async notifyPostCommented(postId, postAuthorId, commenterId, commentId) {
    try {
      const commenter = await User.findById(commenterId).select('username displayName')
      const postAuthor = await User.findById(postAuthorId).select('preferences')

      if (!commenter || !postAuthor) return false

      // Check if user wants comment notifications
      if (postAuthor.preferences?.notifications?.comments === false) {
        return false
      }

      const data = {
        postId,
        commentId,
        commenter: {
          id: commenter._id,
          username: commenter.username,
          displayName: commenter.displayName
        }
      }

      await this.sendRealtimeNotification(postAuthorId, 'post_commented', data)

      // Send email if enabled
      if (postAuthor.preferences?.notifications?.email === true) {
        const subject = `${commenter.displayName} commented on your post`
        const html = `
          <h2>Your post was commented on!</h2>
          <p><strong>${commenter.displayName}</strong> (@${commenter.username}) commented on your post.</p>
          <p><a href="${process.env.FRONTEND_URL}/post/${postId}">View post</a></p>
        `
        
        await this.sendEmail(postAuthor.email, subject, html)
      }

      return true
    } catch (error) {
      console.error('Failed to notify post commented:', error)
      return false
    }
  }

  async notifyPostShared(postId, postAuthorId, sharerId) {
    try {
      const sharer = await User.findById(sharerId).select('username displayName')
      const postAuthor = await User.findById(postAuthorId).select('preferences')

      if (!sharer || !postAuthor) return false

      const data = {
        postId,
        sharer: {
          id: sharer._id,
          username: sharer.username,
          displayName: sharer.displayName
        }
      }

      await this.sendRealtimeNotification(postAuthorId, 'post_shared', data)
      return true
    } catch (error) {
      console.error('Failed to notify post shared:', error)
      return false
    }
  }

  async notifyPostTipped(postId, postAuthorId, tipperId, amount) {
    try {
      const tipper = await User.findById(tipperId).select('username displayName')
      const postAuthor = await User.findById(postAuthorId).select('preferences')

      if (!tipper || !postAuthor) return false

      const data = {
        postId,
        amount,
        tipper: {
          id: tipper._id,
          username: tipper.username,
          displayName: tipper.displayName
        }
      }

      await this.sendRealtimeNotification(postAuthorId, 'post_tipped', data)

      // Send email if enabled
      if (postAuthor.preferences?.notifications?.email === true) {
        const subject = `You received a tip from ${tipper.displayName}`
        const html = `
          <h2>You received a tip!</h2>
          <p><strong>${tipper.displayName}</strong> (@${tipper.username}) tipped you ${amount} SOCIAL tokens.</p>
          <p><a href="${process.env.FRONTEND_URL}/post/${postId}">View post</a></p>
        `
        
        await this.sendEmail(postAuthor.email, subject, html)
      }

      return true
    } catch (error) {
      console.error('Failed to notify post tipped:', error)
      return false
    }
  }

  // User-related notifications
  async notifyUserFollowed(followedUserId, followerId) {
    try {
      const follower = await User.findById(followerId).select('username displayName')
      const followedUser = await User.findById(followedUserId).select('preferences')

      if (!follower || !followedUser) return false

      const data = {
        follower: {
          id: follower._id,
          username: follower.username,
          displayName: follower.displayName
        }
      }

      await this.sendRealtimeNotification(followedUserId, 'user_followed', data)

      // Send email if enabled
      if (followedUser.preferences?.notifications?.email === true) {
        const subject = `${follower.displayName} started following you`
        const html = `
          <h2>New follower!</h2>
          <p><strong>${follower.displayName}</strong> (@${follower.username}) started following you.</p>
          <p><a href="${process.env.FRONTEND_URL}/profile/${follower._id}">View profile</a></p>
        `
        
        await this.sendEmail(followedUser.email, subject, html)
      }

      return true
    } catch (error) {
      console.error('Failed to notify user followed:', error)
      return false
    }
  }

  // Token-related notifications
  async notifyTokenReceived(userId, amount, reason, fromUser = null) {
    try {
      const user = await User.findById(userId).select('preferences')

      if (!user) return false

      const data = {
        amount,
        reason,
        fromUser
      }

      await this.sendRealtimeNotification(userId, 'token_received', data)

      // Send email if enabled
      if (user.preferences?.notifications?.email === true) {
        const subject = `You received ${amount} SOCIAL tokens`
        const html = `
          <h2>Token reward received!</h2>
          <p>You received <strong>${amount} SOCIAL tokens</strong> for: ${reason}</p>
          <p><a href="${process.env.FRONTEND_URL}/profile">View your profile</a></p>
        `
        
        await this.sendEmail(user.email, subject, html)
      }

      return true
    } catch (error) {
      console.error('Failed to notify token received:', error)
      return false
    }
  }

  // System notifications
  async notifySystemMessage(userId, title, message, type = 'info') {
    try {
      const data = {
        title,
        message,
        type
      }

      await this.sendRealtimeNotification(userId, 'system_message', data)
      return true
    } catch (error) {
      console.error('Failed to notify system message:', error)
      return false
    }
  }

  // Cleanup old notifications
  async cleanupOldNotifications(olderThanDays = 30) {
    try {
      if (!this.redisClient) {
        return false
      }

      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays)

      // Get all notification keys
      const keys = await this.redisClient.keys('notifications:*')
      
      for (const key of keys) {
        const notifications = await this.redisClient.lRange(key, 0, -1)
        const filteredNotifications = []

        for (const notification of notifications) {
          const parsed = JSON.parse(notification)
          const notificationDate = new Date(parsed.timestamp)
          
          if (notificationDate > cutoffDate) {
            filteredNotifications.push(notification)
          }
        }

        // Replace the list with filtered notifications
        if (filteredNotifications.length !== notifications.length) {
          await this.redisClient.del(key)
          if (filteredNotifications.length > 0) {
            await this.redisClient.lPush(key, ...filteredNotifications)
          }
        }
      }

      return true
    } catch (error) {
      console.error('Failed to cleanup old notifications:', error)
      return false
    }
  }
}

module.exports = new NotificationService()
