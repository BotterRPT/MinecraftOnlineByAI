'use client';

import React, { useState, useEffect } from 'react';
import styles from '@styles/LandingPage.module.css';

interface GameState {
  username: string;
  theme: 'dark' | 'light';
  renderEngine: 'webgl2' | 'webgpu';
}

const LandingPage: React.FC = () => {
  const [gameState, setGameState] = useState<Partial<GameState>>({
    username: 'Player',
    theme: 'dark',
    renderEngine: 'webgpu',
  });

  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(false);

  const handlePlayClick = async () => {
    setLoading(true);
    try {
      // Validate WASM support
      if (!window.WebAssembly) {
        alert('WebAssembly is not supported in your browser. Please update to a modern browser.');
        setLoading(false);
        return;
      }

      // Validate WebGPU or WebGL2 support
      const canvas = document.createElement('canvas');
      const webgpu = navigator.gpu;
      const webgl2 = canvas.getContext('webgl2');

      if (!webgpu && !webgl2) {
        alert('Neither WebGPU nor WebGL2 is available. Please use a modern browser.');
        setLoading(false);
        return;
      }

      // Save session state to sessionStorage (lost on refresh)
      sessionStorage.setItem('mc-username', gameState.username || 'Player');
      sessionStorage.setItem('mc-theme', gameState.theme || 'dark');
      sessionStorage.setItem('mc-render-engine', gameState.renderEngine || 'webgpu');

      // Redirect to game
      window.location.href = '/game';
    } catch (error) {
      console.error('Failed to start game:', error);
      alert('Failed to initialize game. Check console for details.');
      setLoading(false);
    }
  };

  const handleSettingChange = (key: keyof GameState, value: any) => {
    setGameState(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  return (
    <div className={`${styles.container} ${gameState.theme === 'dark' ? styles.dark : styles.light}`}>
      {/* Background animation */}
      <div className={styles.backgroundParticles}>
        {[...Array(20)].map((_, i) => (
          <div key={i} className={styles.particle} style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
          }} />
        ))}
      </div>

      {/* Header */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <h1 className={styles.title}>Minecraft Online</h1>
          <p className={styles.subtitle}>By ZkyTheAI</p>
        </div>
      </header>

      {/* Main content */}
      <main className={styles.main}>
        <div className={styles.card}>
          <div className={styles.gameInfo}>
            <h2>Play Minecraft in Your Browser</h2>
            <p>Powered by WASM technology • Rendered with WebGPU/WebGL2</p>
            <p className={styles.disclaimer}>⚠️ Data is cleared on each session restart</p>
          </div>

          {/* Settings section */}
          <div className={styles.settingsSection}>
            <button
              className={styles.settingsToggle}
              onClick={() => setShowSettings(!showSettings)}
            >
              ⚙️ {showSettings ? 'Hide Settings' : 'Show Settings'}
            </button>

            {showSettings && (
              <div className={styles.settingsPanel}>
                <div className={styles.settingRow}>
                  <label>Username:</label>
                  <input
                    type="text"
                    value={gameState.username || 'Player'}
                    onChange={(e) => handleSettingChange('username', e.target.value)}
                    placeholder="Enter username"
                    maxLength={16}
                  />
                </div>

                <div className={styles.settingRow}>
                  <label>Theme:</label>
                  <select
                    value={gameState.theme || 'dark'}
                    onChange={(e) => handleSettingChange('theme', e.target.value as 'dark' | 'light')}
                  >
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                  </select>
                </div>

                <div className={styles.settingRow}>
                  <label>Render Engine:</label>
                  <select
                    value={gameState.renderEngine || 'webgpu'}
                    onChange={(e) => handleSettingChange('renderEngine', e.target.value as 'webgl2' | 'webgpu')}
                  >
                    <option value="webgpu">WebGPU (Recommended)</option>
                    <option value="webgl2">WebGL2 (Fallback)</option>
                  </select>
                </div>

                <div className={styles.settingRow}>
                  <label>Render Distance:</label>
                  <input
                    type="range"
                    min="2"
                    max="32"
                    defaultValue="12"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Play button */}
          <button
            className={`${styles.playButton} ${loading ? styles.loading : ''}`}
            onClick={handlePlayClick}
            disabled={loading}
          >
            {loading ? 'Initializing...' : '▶ PLAY'}
          </button>
        </div>

        {/* Feature cards */}
        <div className={styles.features}>
          <div className={styles.featureCard}>
            <h3>🔧 Mod Support</h3>
            <p>Load Fabric-compatible optimization mods</p>
          </div>
          <div className={styles.featureCard}>
            <h3>📦 Asset Streaming</h3>
            <p>Dynamic asset loading with CDN optimization</p>
          </div>
          <div className={styles.featureCard}>
            <h3>⚡ Performance</h3>
            <p>WebGPU rendering for 30-60 FPS gameplay</p>
          </div>
          <div className={styles.featureCard}>
            <h3>🔐 Offline Mode</h3>
            <p>Play without authentication - cracked mode support</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className={styles.footer}>
        <p>Minecraft Online v1.0.0 • WASM-based Client • Session Data Cleared on Refresh</p>
        <p style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>
          This is a fan project. Minecraft is property of Mojang/Microsoft.
        </p>
      </footer>
    </div>
  );
};

export default LandingPage;
