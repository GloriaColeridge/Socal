import React from 'react'
import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { Web3Provider } from './contexts/Web3Context'
import { AuthProvider } from './contexts/AuthContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Profile from './pages/Profile'
import CreatePost from './pages/CreatePost'
import PostDetail from './pages/PostDetail'
import WalletConnect from './pages/WalletConnect'
import './App.css'

function App() {
  return (
    <Web3Provider>
      <AuthProvider>
        <div className="App">
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/create" element={<CreatePost />} />
              <Route path="/post/:id" element={<PostDetail />} />
              <Route path="/connect" element={<WalletConnect />} />
            </Routes>
          </Layout>
          <Toaster position="top-right" />
        </div>
      </AuthProvider>
    </Web3Provider>
  )
}

export default App
