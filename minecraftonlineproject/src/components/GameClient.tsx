'use client';

import React, { useEffect, useRef, useState } from 'react';
import { WasmRuntime } from '@lib/WasmRuntime';
import { RenderEngine } from '@lib/RenderEngine';
import { VirtualFilesystem } from '@lib/VirtualFilesystem';
import { OfflineAuthHandler } from '@lib/OfflineAuthHandler';
import styles from '@styles/GameClient.module.css';

const GameClient: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [gameStarted, setGameStarted] = useState(false);
  const [fps, setFps] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    const initializeGame = async () => {
      try {
        if (!canvasRef.current) throw new Error('Canvas not found');

        // Get settings from session storage
        const username = sessionStorage.getItem('mc-username') || 'Player';
        const renderEngine = sessionStorage.getItem('mc-render-engine') || 'webgpu';

        // Initialize core systems
        const vfs = new VirtualFilesystem();
        const authHandler = new OfflineAuthHandler();
        const wasmRuntime = new WasmRuntime(vfs);
        const renderEngine_ = new RenderEngine(canvasRef.current, renderEngine as 'webgl2' | 'webgpu');

        // Load initial assets
        await vfs.initializeDefaultAssets();

        // Generate offline authentication token
        const sessionToken = authHandler.generateSessionToken(username);

        // Initialize WASM runtime with auth
        await wasmRuntime.initialize({
          username,
          sessionToken,
          renderEngine: renderEngine as 'webgl2' | 'webgpu',
        });

        // Initialize render engine
        await renderEngine_.initialize();

        // Start game loop
        startGameLoop(wasmRuntime, renderEngine_);

        setIsLoading(false);
        setGameStarted(true);
      } catch (err) {
        console.error('Game initialization error:', err);
        setError((err as Error).message || 'Failed to initialize game');
        setIsLoading(false);
      }
    };

    initializeGame();
  }, []);

  const startGameLoop = (wasmRuntime: WasmRuntime, renderEngine: RenderEngine) => {
    let frameCount = 0;
    let lastFpsUpdate = performance.now();

    const gameLoop = async () => {
      const frameStart = performance.now();

      try {
        // Update WASM runtime
        await wasmRuntime.update(frameStart);

        // Render frame
        await renderEngine.render();

        // Update FPS counter
        frameCount++;
        const now = performance.now();
        if (now - lastFpsUpdate >= 1000) {
          setFps(frameCount);
          frameCount = 0;
          lastFpsUpdate = now;
        }
      } catch (err) {
        console.error('Game loop error:', err);
      }

      requestAnimationFrame(gameLoop);
    };

    gameLoop();
  };

  const handleBackToMenu = () => {
    // Clear session and return to menu
    sessionStorage.clear();
    window.location.href = '/';
  };

  if (error) {
    return (
      <div className={styles.errorScreen}>
        <h1>⚠️ Game Error</h1>
        <p>{error}</p>
        <button onClick={handleBackToMenu}>Back to Menu</button>
      </div>
    );
  }

  return (
    <div className={styles.gameContainer}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        style={{ display: isLoading ? 'none' : 'block' }}
      />

      {isLoading && (
        <div className={styles.loadingScreen}>
          <div className={styles.loadingSpinner} />
          <h2>Initializing Game...</h2>
          <p>Compiling WASM • Loading Assets • Initializing Renderer</p>
        </div>
      )}

      {gameStarted && (
        <>
          {/* HUD */}
          <div className={styles.hud}>
            <div className={styles.hudLeft}>
              <div className={styles.hudItem}>
                <span className={styles.label}>FPS:</span>
                <span className={styles.value}>{fps}</span>
              </div>
              <div className={styles.hudItem}>
                <span className={styles.label}>Memory:</span>
                <span className={styles.value}>--MB</span>
              </div>
            </div>

            <div className={styles.hudCenter}>
              <div className={styles.crosshair} />
            </div>

            <div className={styles.hudRight}>
              <button
                className={styles.debugToggle}
                onClick={() => setShowDebug(!showDebug)}
              >
                🐛 {showDebug ? 'Hide' : 'Show'} Debug
              </button>
              <button
                className={styles.menuButton}
                onClick={handleBackToMenu}
              >
                ⎋ ESC
              </button>
            </div>
          </div>

          {/* Debug panel */}
          {showDebug && (
            <div className={styles.debugPanel}>
              <h3>Debug Information</h3>
              <p>Render Engine: {sessionStorage.getItem('mc-render-engine')}</p>
              <p>Username: {sessionStorage.getItem('mc-username')}</p>
              <p>Viewport: {canvasRef.current?.width || 'N/A'} x {canvasRef.current?.height || 'N/A'}</p>
              <p>WebAssembly: Loaded</p>
              <p>WASM Memory: {(performance as any).memory?.usedJSHeapSize || 'N/A'}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default GameClient;
