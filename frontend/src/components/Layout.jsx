import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useWeb3 } from '../contexts/Web3Context'
import { useAuth } from '../contexts/AuthContext'
import { formatAddress } from '../utils/web3'
import './Layout.css'

function Layout({ children }) {
  const { connect, disconnect, isConnected, account } = useWeb3()
  const { user } = useAuth()
  const location = useLocation()

  const isActive = (path) => location.pathname === path

  return (
    <div className="layout">
      <header className="header">
        <div className="container">
          <div className="header-content">
            <Link to="/" className="logo">
              <span className="logo-icon">🔗</span>
              <span className="logo-text">BlockSocial</span>
            </Link>

            <nav className="nav">
              <Link 
                to="/" 
                className={`nav-link ${isActive('/') ? 'active' : ''}`}
              >
                Home
              </Link>
              <Link 
                to="/profile" 
                className={`nav-link ${isActive('/profile') ? 'active' : ''}`}
              >
                Profile
              </Link>
              <Link 
                to="/create" 
                className={`nav-link ${isActive('/create') ? 'active' : ''}`}
              >
                Create
              </Link>
            </nav>

            <div className="wallet-section">
              {isConnected ? (
                <div className="wallet-connected">
                  <div className="user-info">
                    {user?.avatar && (
                      <img 
                        src={user.avatar} 
                        alt="Avatar" 
                        className="user-avatar"
                      />
                    )}
                    <span className="user-address">
                      {formatAddress(account)}
                    </span>
                  </div>
                  <button 
                    onClick={disconnect}
                    className="btn btn-secondary btn-sm"
                  >
                    Disconnect
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => connect()}
                  className="btn btn-primary"
                >
                  Connect Wallet
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="main">
        {children}
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <p>&copy; 2023 BlockSocial. Built on blockchain technology.</p>
            <div className="footer-links">
              <a href="#" className="footer-link">Privacy</a>
              <a href="#" className="footer-link">Terms</a>
              <a href="#" className="footer-link">Docs</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Layout
