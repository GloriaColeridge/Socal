import { ethers } from 'ethers'

export function getLibrary(provider) {
  return new ethers.providers.Web3Provider(provider)
}

export const CHAIN_CONFIG = {
  chainId: '0x1', // Ethereum mainnet
  chainName: 'Ethereum Mainnet',
  rpcUrls: ['https://mainnet.infura.io/v3/YOUR_PROJECT_ID'],
  blockExplorerUrls: ['https://etherscan.io'],
  nativeCurrency: {
    name: 'Ether',
    symbol: 'ETH',
    decimals: 18,
  },
}

export const SUPPORTED_CHAINS = {
  1: {
    name: 'Ethereum Mainnet',
    rpcUrl: 'https://mainnet.infura.io/v3/YOUR_PROJECT_ID',
    blockExplorer: 'https://etherscan.io',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  },
  137: {
    name: 'Polygon',
    rpcUrl: 'https://polygon-rpc.com',
    blockExplorer: 'https://polygonscan.com',
    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
  },
}

export const CONTRACT_ADDRESSES = {
  1: {
    socialToken: '0x...', // To be deployed
    socialPlatform: '0x...', // To be deployed
  },
  137: {
    socialToken: '0x...', // To be deployed
    socialPlatform: '0x...', // To be deployed
  },
}

export const formatAddress = (address) => {
  if (!address) return ''
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

export const formatBalance = (balance, decimals = 18) => {
  if (!balance) return '0'
  return parseFloat(ethers.utils.formatUnits(balance, decimals)).toFixed(4)
}
