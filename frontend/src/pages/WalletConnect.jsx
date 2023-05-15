import React from 'react'
import { useWeb3 } from '../contexts/Web3Context'
import { SUPPORTED_CHAINS } from '../utils/web3'
import './WalletConnect.css'

function WalletConnect() {
  const { connect, isConnected, account, chainId, switchNetwork } = useWeb3()

  const handleConnect = (connectorName) => {
    connect(connectorName)
  }

  const handleSwitchNetwork = (targetChainId) => {
    switchNetwork(targetChainId)
  }

  if (isConnected) {
    return (
      <div className="wallet-connect">
        <div className="container">
          <div className="connected-state">
            <div className="success-icon">✅</div>
            <h1>Wallet Connected Successfully!</h1>
            <div className="wallet-info">
              <div className="info-item">
                <span className="label">Address:</span>
                <span className="value">{account}</span>
              </div>
              <div className="info-item">
                <span className="label">Network:</span>
                <span className="value">
                  {SUPPORTED_CHAINS[chainId]?.name || 'Unknown Network'}
                </span>
              </div>
            </div>
            <div className="network-actions">
              <h3>Switch Network</h3>
              <div className="network-buttons">
                {Object.entries(SUPPORTED_CHAINS).map(([chainId, config]) => (
                  <button
                    key={chainId}
                    onClick={() => handleSwitchNetwork(parseInt(chainId))}
                    className={`network-btn ${chainId === chainId ? 'active' : ''}`}
                  >
                    <span className="network-name">{config.name}</span>
                    <span className="network-symbol">{config.nativeCurrency.symbol}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="wallet-connect">
      <div className="container">
        <div className="connect-state">
          <div className="connect-header">
            <h1>Connect Your Wallet</h1>
            <p>Choose a wallet to connect to BlockSocial</p>
          </div>

          <div className="wallet-options">
            <div className="wallet-option">
              <div className="wallet-icon">🦊</div>
              <h3>MetaMask</h3>
              <p>Connect using your MetaMask wallet</p>
              <button 
                onClick={() => handleConnect('injected')}
                className="btn btn-primary"
              >
                Connect MetaMask
              </button>
            </div>

            <div className="wallet-option">
              <div className="wallet-icon">📱</div>
              <h3>WalletConnect</h3>
              <p>Connect using WalletConnect protocol</p>
              <button 
                onClick={() => handleConnect('walletconnect')}
                className="btn btn-secondary"
              >
                Connect WalletConnect
              </button>
            </div>
          </div>

          <div className="supported-networks">
            <h3>Supported Networks</h3>
            <div className="networks-list">
              {Object.entries(SUPPORTED_CHAINS).map(([chainId, config]) => (
                <div key={chainId} className="network-item">
                  <span className="network-name">{config.name}</span>
                  <span className="network-symbol">{config.nativeCurrency.symbol}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="security-note">
            <h4>🔒 Security Note</h4>
            <p>
              Your wallet connection is secure and your private keys never leave your device. 
              We only request permission to read your public address and send transactions.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default WalletConnect
