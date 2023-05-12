import { useState, useEffect, useCallback } from 'react'
import { useWeb3React } from '@web3-react/core'
import { InjectedConnector } from '@web3-react/injected-connector'
import { WalletConnectConnector } from '@web3-react/walletconnect-connector'
import { SUPPORTED_CHAINS } from '../utils/web3'
import toast from 'react-hot-toast'

const injected = new InjectedConnector({
  supportedChainIds: Object.keys(SUPPORTED_CHAINS).map(Number),
})

const walletconnect = new WalletConnectConnector({
  rpc: Object.fromEntries(
    Object.entries(SUPPORTED_CHAINS).map(([chainId, config]) => [chainId, config.rpcUrl])
  ),
  bridge: 'https://bridge.walletconnect.org',
  qrcode: true,
})

export const connectors = {
  injected,
  walletconnect,
}

export function useWeb3() {
  const { activate, deactivate, account, chainId, library } = useWeb3React()
  const [isConnecting, setIsConnecting] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [balance, setBalance] = useState('0')
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(false)

  useEffect(() => {
    if (account && chainId) {
      setIsConnected(true)
      const isSupportedChain = Object.keys(SUPPORTED_CHAINS).includes(chainId.toString())
      setIsCorrectNetwork(isSupportedChain)
      
      if (!isSupportedChain) {
        toast.error('Please switch to a supported network')
      }
    } else {
      setIsConnected(false)
      setIsCorrectNetwork(false)
    }
  }, [account, chainId])

  useEffect(() => {
    if (library && account) {
      getBalance()
    }
  }, [library, account])

  const getBalance = useCallback(async () => {
    if (!library || !account) return

    try {
      const balance = await library.getBalance(account)
      const formattedBalance = library.utils.formatEther(balance)
      setBalance(parseFloat(formattedBalance).toFixed(4))
    } catch (error) {
      console.error('Error fetching balance:', error)
    }
  }, [library, account])

  const connect = useCallback(async (connectorName = 'injected') => {
    try {
      setIsConnecting(true)
      const connector = connectors[connectorName]
      await activate(connector, undefined, true)
      toast.success('Wallet connected successfully!')
    } catch (error) {
      console.error('Failed to connect wallet:', error)
      if (error.name === 'UnsupportedChainIdError') {
        toast.error('Please switch to a supported network')
      } else if (error.name === 'UserRejectedRequestError') {
        toast.error('Connection rejected by user')
      } else {
        toast.error('Failed to connect wallet')
      }
    } finally {
      setIsConnecting(false)
    }
  }, [activate])

  const disconnect = useCallback(() => {
    deactivate()
    setIsConnected(false)
    setBalance('0')
    toast.success('Wallet disconnected')
  }, [deactivate])

  const switchNetwork = useCallback(async (targetChainId) => {
    if (!library) return

    try {
      await library.provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetChainId.toString(16)}` }],
      })
      toast.success('Network switched successfully!')
    } catch (error) {
      if (error.code === 4902) {
        // Chain not added to wallet
        const chainConfig = SUPPORTED_CHAINS[targetChainId]
        if (chainConfig) {
          try {
            await library.provider.request({
              method: 'wallet_addEthereumChain',
              params: [
                {
                  chainId: `0x${targetChainId.toString(16)}`,
                  chainName: chainConfig.name,
                  rpcUrls: [chainConfig.rpcUrl],
                  blockExplorerUrls: [chainConfig.blockExplorer],
                  nativeCurrency: chainConfig.nativeCurrency,
                },
              ],
            })
            toast.success('Network added and switched successfully!')
          } catch (addError) {
            console.error('Failed to add network:', addError)
            toast.error('Failed to add network')
          }
        }
      } else {
        console.error('Failed to switch network:', error)
        toast.error('Failed to switch network')
      }
    }
  }, [library])

  const signMessage = useCallback(async (message) => {
    if (!library || !account) {
      throw new Error('Wallet not connected')
    }

    try {
      const signature = await library.getSigner().signMessage(message)
      return signature
    } catch (error) {
      console.error('Failed to sign message:', error)
      throw error
    }
  }, [library, account])

  const sendTransaction = useCallback(async (transaction) => {
    if (!library || !account) {
      throw new Error('Wallet not connected')
    }

    try {
      const tx = await library.getSigner().sendTransaction(transaction)
      return tx
    } catch (error) {
      console.error('Failed to send transaction:', error)
      throw error
    }
  }, [library, account])

  const getTransactionReceipt = useCallback(async (txHash) => {
    if (!library) {
      throw new Error('Library not available')
    }

    try {
      const receipt = await library.getTransactionReceipt(txHash)
      return receipt
    } catch (error) {
      console.error('Failed to get transaction receipt:', error)
      throw error
    }
  }, [library])

  const waitForTransaction = useCallback(async (txHash, confirmations = 1) => {
    if (!library) {
      throw new Error('Library not available')
    }

    try {
      const receipt = await library.waitForTransaction(txHash, confirmations)
      return receipt
    } catch (error) {
      console.error('Failed to wait for transaction:', error)
      throw error
    }
  }, [library])

  const getCurrentBlock = useCallback(async () => {
    if (!library) {
      throw new Error('Library not available')
    }

    try {
      const blockNumber = await library.getBlockNumber()
      return blockNumber
    } catch (error) {
      console.error('Failed to get current block:', error)
      throw error
    }
  }, [library])

  const getGasPrice = useCallback(async () => {
    if (!library) {
      throw new Error('Library not available')
    }

    try {
      const gasPrice = await library.getGasPrice()
      return gasPrice
    } catch (error) {
      console.error('Failed to get gas price:', error)
      throw error
    }
  }, [library])

  const estimateGas = useCallback(async (transaction) => {
    if (!library) {
      throw new Error('Library not available')
    }

    try {
      const gasEstimate = await library.estimateGas(transaction)
      return gasEstimate
    } catch (error) {
      console.error('Failed to estimate gas:', error)
      throw error
    }
  }, [library])

  return {
    // Connection state
    isConnected,
    isConnecting,
    isCorrectNetwork,
    account,
    chainId,
    library,
    balance,
    
    // Connection methods
    connect,
    disconnect,
    switchNetwork,
    
    // Blockchain methods
    signMessage,
    sendTransaction,
    getTransactionReceipt,
    waitForTransaction,
    getCurrentBlock,
    getGasPrice,
    estimateGas,
    getBalance,
    
    // Available connectors
    connectors
  }
}
