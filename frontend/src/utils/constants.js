// Application constants
export const APP_CONFIG = {
  NAME: 'BlockSocial',
  VERSION: '1.0.0',
  DESCRIPTION: 'Decentralized Social Platform',
  AUTHOR: 'BlockSocial Team'
}

// API endpoints
export const API_ENDPOINTS = {
  BASE_URL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    PROFILE: '/auth/profile',
    VERIFY_WALLET: '/auth/verify-wallet'
  },
  POSTS: {
    BASE: '/posts',
    TRENDING: '/posts/trending',
    SEARCH: '/posts/search',
    HASHTAG: '/posts/hashtag',
    USER: '/posts/user'
  },
  USERS: {
    BASE: '/users',
    SEARCH: '/users/search',
    TOP: '/users/top',
    FOLLOW: '/users/:id/follow',
    FOLLOWERS: '/users/:id/followers',
    FOLLOWING: '/users/:id/following'
  },
  COMMENTS: {
    BASE: '/comments',
    POST: '/comments/post',
    REPLIES: '/comments/:id/replies'
  },
  TOKENS: {
    BALANCE: '/tokens/balance',
    TRANSACTIONS: '/tokens/transactions',
    TRANSFER: '/tokens/transfer',
    STATS: '/tokens/stats',
    REWARDS: '/tokens/rewards'
  },
  IPFS: {
    UPLOAD: '/ipfs/upload',
    GET: '/ipfs/:hash',
    PIN: '/ipfs/pin',
    INFO: '/ipfs/info'
  }
}

// Blockchain configuration
export const BLOCKCHAIN_CONFIG = {
  SUPPORTED_CHAINS: {
    1: {
      name: 'Ethereum Mainnet',
      rpcUrl: 'https://mainnet.infura.io/v3/YOUR_PROJECT_ID',
      blockExplorer: 'https://etherscan.io',
      nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }
    },
    137: {
      name: 'Polygon',
      rpcUrl: 'https://polygon-rpc.com',
      blockExplorer: 'https://polygonscan.com',
      nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 }
    },
    5: {
      name: 'Goerli Testnet',
      rpcUrl: 'https://goerli.infura.io/v3/YOUR_PROJECT_ID',
      blockExplorer: 'https://goerli.etherscan.io',
      nativeCurrency: { name: 'Goerli Ether', symbol: 'ETH', decimals: 18 }
    }
  },
  CONTRACT_ADDRESSES: {
    1: {
      socialToken: '0x...', // To be deployed
      socialPlatform: '0x...', // To be deployed
      governance: '0x...' // To be deployed
    },
    137: {
      socialToken: '0x...', // To be deployed
      socialPlatform: '0x...', // To be deployed
      governance: '0x...' // To be deployed
    },
    5: {
      socialToken: '0x...', // To be deployed
      socialPlatform: '0x...', // To be deployed
      governance: '0x...' // To be deployed
    }
  }
}

// UI constants
export const UI_CONFIG = {
  THEME: {
    COLORS: {
      primary: '#667eea',
      secondary: '#764ba2',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      background: '#0a0a0a',
      surface: 'rgba(255, 255, 255, 0.05)',
      text: '#ffffff',
      textSecondary: 'rgba(255, 255, 255, 0.7)'
    },
    BREAKPOINTS: {
      mobile: '768px',
      tablet: '1024px',
      desktop: '1280px'
    }
  },
  ANIMATIONS: {
    DURATION: {
      fast: '0.15s',
      normal: '0.3s',
      slow: '0.5s'
    },
    EASING: {
      easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
      easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
      easeIn: 'cubic-bezier(0.4, 0, 1, 1)'
    }
  }
}

// Post configuration
export const POST_CONFIG = {
  MAX_LENGTH: 2000,
  MIN_LENGTH: 1,
  MAX_IMAGES: 10,
  MAX_VIDEO_SIZE: 50 * 1024 * 1024, // 50MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  ALLOWED_VIDEO_TYPES: ['video/mp4', 'video/webm']
}

// Comment configuration
export const COMMENT_CONFIG = {
  MAX_LENGTH: 1000,
  MIN_LENGTH: 1,
  MAX_REPLIES_DEPTH: 3
}

// Token configuration
export const TOKEN_CONFIG = {
  DECIMALS: 18,
  SYMBOL: 'SOCIAL',
  NAME: 'BlockSocial Token',
  REWARDS: {
    POST_CREATION: 5,
    COMMENT_CREATION: 2,
    POST_LIKE: 1,
    COMMENT_LIKE: 1,
    POST_SHARE: 3,
    COMMENT_SHARE: 2
  }
}

// IPFS configuration
export const IPFS_CONFIG = {
  GATEWAY_URL: 'https://ipfs.io/ipfs/',
  PINATA_URL: 'https://api.pinata.cloud',
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_TYPES: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'video/mp4',
    'video/webm'
  ]
}

// Error messages
export const ERROR_MESSAGES = {
  NETWORK: 'Network error. Please check your connection.',
  WALLET_NOT_CONNECTED: 'Please connect your wallet to continue.',
  INSUFFICIENT_BALANCE: 'Insufficient token balance.',
  TRANSACTION_FAILED: 'Transaction failed. Please try again.',
  FILE_TOO_LARGE: 'File size exceeds maximum limit.',
  INVALID_FILE_TYPE: 'Invalid file type.',
  POST_TOO_LONG: 'Post content is too long.',
  POST_TOO_SHORT: 'Post content is too short.',
  COMMENT_TOO_LONG: 'Comment content is too long.',
  USER_NOT_FOUND: 'User not found.',
  POST_NOT_FOUND: 'Post not found.',
  COMMENT_NOT_FOUND: 'Comment not found.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  RATE_LIMITED: 'Too many requests. Please try again later.'
}

// Success messages
export const SUCCESS_MESSAGES = {
  WALLET_CONNECTED: 'Wallet connected successfully!',
  POST_CREATED: 'Post created successfully!',
  POST_LIKED: 'Post liked successfully!',
  POST_SHARED: 'Post shared successfully!',
  COMMENT_CREATED: 'Comment created successfully!',
  COMMENT_LIKED: 'Comment liked successfully!',
  USER_FOLLOWED: 'User followed successfully!',
  USER_UNFOLLOWED: 'User unfollowed successfully!',
  PROFILE_UPDATED: 'Profile updated successfully!',
  TOKENS_TRANSFERRED: 'Tokens transferred successfully!',
  FILE_UPLOADED: 'File uploaded successfully!'
}

// Local storage keys
export const STORAGE_KEYS = {
  WALLET_ADDRESS: 'wallet_address',
  USER_TOKEN: 'user_token',
  USER_PREFERENCES: 'user_preferences',
  THEME: 'theme',
  LANGUAGE: 'language'
}

// Pagination
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100
}

// Rate limiting
export const RATE_LIMITS = {
  POSTS_PER_HOUR: 10,
  COMMENTS_PER_HOUR: 50,
  LIKES_PER_HOUR: 100,
  FOLLOWS_PER_HOUR: 20
}

// Feature flags
export const FEATURES = {
  ENABLE_VIDEOS: true,
  ENABLE_NFTS: true,
  ENABLE_TIPPING: true,
  ENABLE_GOVERNANCE: true,
  ENABLE_NOTIFICATIONS: true,
  ENABLE_DARK_MODE: true,
  ENABLE_MULTI_LANGUAGE: false
}
