import axios from 'axios'
import { API_ENDPOINTS } from '../utils/constants'

// Create axios instance
const api = axios.create({
  baseURL: API_ENDPOINTS.BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('user_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('user_token')
      localStorage.removeItem('wallet_address')
      window.location.href = '/connect'
    }
    return Promise.reject(error)
  }
)

// Auth API
export const authAPI = {
  register: (userData) => api.post(API_ENDPOINTS.AUTH.REGISTER, userData),
  login: (loginData) => api.post(API_ENDPOINTS.AUTH.LOGIN, loginData),
  getProfile: () => api.get(API_ENDPOINTS.AUTH.PROFILE),
  updateProfile: (profileData) => api.put(API_ENDPOINTS.AUTH.PROFILE, profileData),
  verifyWallet: (walletData) => api.post(API_ENDPOINTS.AUTH.VERIFY_WALLET, walletData),
}

// Posts API
export const postsAPI = {
  getAll: (params = {}) => api.get(API_ENDPOINTS.POSTS.BASE, { params }),
  getById: (id) => api.get(`${API_ENDPOINTS.POSTS.BASE}/${id}`),
  create: (postData) => api.post(API_ENDPOINTS.POSTS.BASE, postData),
  update: (id, postData) => api.put(`${API_ENDPOINTS.POSTS.BASE}/${id}`, postData),
  delete: (id) => api.delete(`${API_ENDPOINTS.POSTS.BASE}/${id}`),
  like: (id) => api.post(`${API_ENDPOINTS.POSTS.BASE}/${id}/like`),
  unlike: (id) => api.delete(`${API_ENDPOINTS.POSTS.BASE}/${id}/like`),
  share: (id) => api.post(`${API_ENDPOINTS.POSTS.BASE}/${id}/share`),
  tip: (id, tipData) => api.post(`${API_ENDPOINTS.POSTS.BASE}/${id}/tip`, tipData),
  getTrending: (params = {}) => api.get(API_ENDPOINTS.POSTS.TRENDING, { params }),
  search: (params = {}) => api.get(API_ENDPOINTS.POSTS.SEARCH, { params }),
  getByHashtag: (hashtag, params = {}) => 
    api.get(`${API_ENDPOINTS.POSTS.HASHTAG}/${hashtag}`, { params }),
  getByUser: (userId, params = {}) => 
    api.get(`${API_ENDPOINTS.POSTS.USER}/${userId}`, { params }),
}

// Users API
export const usersAPI = {
  getAll: (params = {}) => api.get(API_ENDPOINTS.USERS.BASE, { params }),
  getById: (id) => api.get(`${API_ENDPOINTS.USERS.BASE}/${id}`),
  follow: (id) => api.post(`${API_ENDPOINTS.USERS.BASE}/${id}/follow`),
  unfollow: (id) => api.delete(`${API_ENDPOINTS.USERS.BASE}/${id}/follow`),
  getFollowers: (id, params = {}) => 
    api.get(`${API_ENDPOINTS.USERS.BASE}/${id}/followers`, { params }),
  getFollowing: (id, params = {}) => 
    api.get(`${API_ENDPOINTS.USERS.BASE}/${id}/following`, { params }),
  search: (params = {}) => api.get(API_ENDPOINTS.USERS.SEARCH, { params }),
  getTop: (params = {}) => api.get(API_ENDPOINTS.USERS.TOP, { params }),
}

// Comments API
export const commentsAPI = {
  getByPost: (postId, params = {}) => 
    api.get(`${API_ENDPOINTS.COMMENTS.POST}/${postId}`, { params }),
  getById: (id) => api.get(`${API_ENDPOINTS.COMMENTS.BASE}/${id}`),
  create: (commentData) => api.post(API_ENDPOINTS.COMMENTS.BASE, commentData),
  update: (id, commentData) => api.put(`${API_ENDPOINTS.COMMENTS.BASE}/${id}`, commentData),
  delete: (id) => api.delete(`${API_ENDPOINTS.COMMENTS.BASE}/${id}`),
  like: (id) => api.post(`${API_ENDPOINTS.COMMENTS.BASE}/${id}/like`),
  unlike: (id) => api.delete(`${API_ENDPOINTS.COMMENTS.BASE}/${id}/like`),
  getReplies: (id, params = {}) => 
    api.get(`${API_ENDPOINTS.COMMENTS.REPLIES.replace(':id', id)}`, { params }),
}

// Tokens API
export const tokensAPI = {
  getBalance: () => api.get(API_ENDPOINTS.TOKENS.BALANCE),
  getTransactions: (params = {}) => api.get(API_ENDPOINTS.TOKENS.TRANSACTIONS, { params }),
  transfer: (transferData) => api.post(API_ENDPOINTS.TOKENS.TRANSFER, transferData),
  getStats: () => api.get(API_ENDPOINTS.TOKENS.STATS),
  getRewards: (params = {}) => api.get(API_ENDPOINTS.TOKENS.REWARDS, { params }),
}

// IPFS API
export const ipfsAPI = {
  upload: (file, onProgress) => {
    const formData = new FormData()
    formData.append('file', file)
    
    return api.post(API_ENDPOINTS.IPFS.UPLOAD, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          )
          onProgress(percentCompleted)
        }
      },
    })
  },
  get: (hash) => api.get(API_ENDPOINTS.IPFS.GET.replace(':hash', hash)),
  pin: (hash) => api.post(API_ENDPOINTS.IPFS.PIN, { hash }),
  unpin: (hash) => api.delete(API_ENDPOINTS.IPFS.UNPIN.replace(':hash', hash)),
  getInfo: () => api.get(API_ENDPOINTS.IPFS.INFO),
}

// Utility functions
export const apiUtils = {
  // Handle API errors
  handleError: (error) => {
    if (error.response) {
      // Server responded with error status
      const message = error.response.data?.error || error.response.data?.message || 'An error occurred'
      return { message, status: error.response.status }
    } else if (error.request) {
      // Request was made but no response received
      return { message: 'Network error. Please check your connection.', status: 0 }
    } else {
      // Something else happened
      return { message: error.message || 'An unexpected error occurred', status: 0 }
    }
  },

  // Format error message for display
  formatError: (error) => {
    const { message, status } = apiUtils.handleError(error)
    
    if (status === 401) {
      return 'Please log in to continue'
    } else if (status === 403) {
      return 'You do not have permission to perform this action'
    } else if (status === 404) {
      return 'The requested resource was not found'
    } else if (status === 429) {
      return 'Too many requests. Please try again later'
    } else if (status >= 500) {
      return 'Server error. Please try again later'
    } else {
      return message
    }
  },

  // Check if error is network related
  isNetworkError: (error) => {
    return !error.response && error.request
  },

  // Check if error is authentication related
  isAuthError: (error) => {
    return error.response?.status === 401 || error.response?.status === 403
  },

  // Retry request with exponential backoff
  retryRequest: async (requestFn, maxRetries = 3, baseDelay = 1000) => {
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await requestFn()
      } catch (error) {
        if (i === maxRetries - 1 || !apiUtils.isNetworkError(error)) {
          throw error
        }
        
        const delay = baseDelay * Math.pow(2, i)
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  },

  // Cancel request
  createCancelToken: () => {
    return axios.CancelToken.source()
  },

  // Check if request was cancelled
  isCancelled: (error) => {
    return axios.isCancel(error)
  }
}

// Export default api instance
export default api
