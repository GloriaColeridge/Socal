import React, { createContext, useContext, useState, useEffect } from 'react'
import { useWeb3React } from '@web3-react/core'
import { InjectedConnector } from '@web3-react/injected-connector'
import { WalletConnectConnector } from '@web3-react/walletconnect-connector'
import { SUPPORTED_CHAINS } from '../utils/web3'
import toast from 'react-hot-toast'

const Web3Context = createContext()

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

export function Web3Provider({ children }) {
  const { activate, deactivate, account, chainId, library } = useWeb3React()
  const [isConnecting, setIsConnecting] = useState(false)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (account && chainId) {
      setIsConnected(true)
      const isSupportedChain = Object.keys(SUPPORTED_CHAINS).includes(chainId.toString())
      if (!isSupportedChain) {
        toast.error('Please switch to a supported network')
      }
    } else {
      setIsConnected(false)
    }
  }, [account, chainId])

  const connect = async (connectorName = 'injected') => {
    try {
      setIsConnecting(true)
      const connector = connectors[connectorName]
      await activate(connector, undefined, true)
      toast.success('Wallet connected successfully!')
    } catch (error) {
      console.error('Failed to connect wallet:', error)
      toast.error('Failed to connect wallet')
    } finally {
      setIsConnecting(false)
    }
  }

  const disconnect = () => {
    deactivate()
    setIsConnected(false)
    toast.success('Wallet disconnected')
  }

  const switchNetwork = async (targetChainId) => {
    if (!library) return

    try {
      await library.provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetChainId.toString(16)}` }],
      })
    } catch (error) {
      if (error.code === 4902) {
        // Chain not added to wallet
        const chainConfig = SUPPORTED_CHAINS[targetChainId]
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
      } else {
        throw error
      }
    }
  }

  const value = {
    connect,
    disconnect,
    switchNetwork,
    isConnecting,
    isConnected,
    account,
    chainId,
    library,
  }

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>
}

export function useWeb3() {
  const context = useContext(Web3Context)
  if (!context) {
    throw new Error('useWeb3 must be used within a Web3Provider')
  }
  return context
}
