import React, { createContext, useContext, useState, useEffect } from 'react'
import { useWeb3 } from './Web3Context'
import { formatAddress } from '../utils/web3'
import toast from 'react-hot-toast'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const { account, isConnected } = useWeb3()
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (isConnected && account) {
      loadUserProfile(account)
    } else {
      setUser(null)
    }
  }, [isConnected, account])

  const loadUserProfile = async (address) => {
    try {
      setIsLoading(true)
      // In a real app, this would fetch from your backend/blockchain
      const userProfile = {
        address,
        displayName: formatAddress(address),
        username: `user_${address.slice(2, 8)}`,
        bio: '',
        avatar: `https://api.dicebear.com/5.x/avataaars/svg?seed=${address}`,
        joinDate: new Date().toISOString(),
        followers: 0,
        following: 0,
        posts: 0,
        tokens: '0',
        verified: false,
      }
      setUser(userProfile)
    } catch (error) {
      console.error('Failed to load user profile:', error)
      toast.error('Failed to load user profile')
    } finally {
      setIsLoading(false)
    }
  }

  const updateProfile = async (profileData) => {
    if (!user) return

    try {
      setIsLoading(true)
      // In a real app, this would update the blockchain/backend
      const updatedUser = {
        ...user,
        ...profileData,
      }
      setUser(updatedUser)
      toast.success('Profile updated successfully!')
    } catch (error) {
      console.error('Failed to update profile:', error)
      toast.error('Failed to update profile')
    } finally {
      setIsLoading(false)
    }
  }

  const followUser = async (targetAddress) => {
    if (!user) return

    try {
      // In a real app, this would interact with smart contracts
      toast.success('User followed successfully!')
    } catch (error) {
      console.error('Failed to follow user:', error)
      toast.error('Failed to follow user')
    }
  }

  const unfollowUser = async (targetAddress) => {
    if (!user) return

    try {
      // In a real app, this would interact with smart contracts
      toast.success('User unfollowed successfully!')
    } catch (error) {
      console.error('Failed to unfollow user:', error)
      toast.error('Failed to unfollow user')
    }
  }

  const value = {
    user,
    isLoading,
    updateProfile,
    followUser,
    unfollowUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
