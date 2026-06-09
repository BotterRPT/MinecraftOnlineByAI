/**
 * Mod Loader
 * Manages Fabric mod loading, validation, and injection
 */

export interface ModMetadata {
  modId: string;
  version: string;
  name: string;
  description: string;
  authors: string[];
  loadOrder?: number;
  dependencies?: Record<string, string>;
  fabricVersion?: string;
  minecraftVersion?: string;
}

export interface LoadedMod {
  modId: string;
  metadata: ModMetadata;
  jarData: ArrayBuffer;
  status: 'loading' | 'loaded' | 'error';
  error?: string;
}

export class ModLoader {
  private loadedMods: Map<string, LoadedMod> = new Map();
  private vfs: any; // VirtualFilesystem reference
  private modOrder: string[] = [];

  constructor(vfs: any) {
    this.vfs = vfs;
  }

  /**
   * Load a mod from a JAR file
   */
  async loadMod(jarFile: File): Promise<LoadedMod> {
    console.log(`[ModLoader] Loading mod: ${jarFile.name}`);

    try {
      const jarData = await jarFile.arrayBuffer();
      const metadata = await this.extractModMetadata(jarData);

      if (!metadata) {
        throw new Error('No fabric.mod.json found in JAR');
      }

      const mod: LoadedMod = {
        modId: metadata.modId,
        metadata,
        jarData,
        status: 'loaded',
      };

      this.loadedMods.set(metadata.modId, mod);
      await this.updateModOrder();

      console.log(`[ModLoader] Mod loaded: ${metadata.modId} v${metadata.version}`);
      return mod;
    } catch (error) {
      const mod: LoadedMod = {
        modId: jarFile.name,
        metadata: { modId: jarFile.name, version: '1.0.0', name: jarFile.name, description: '', authors: [] },
        jarData: new ArrayBuffer(0),
        status: 'error',
        error: (error as Error).message,
      };

      console.error(`[ModLoader] Failed to load mod ${jarFile.name}:`, error);
      return mod;
    }
  }

  /**
   * Extract fabric.mod.json metadata from JAR
   */
  private async extractModMetadata(jarData: ArrayBuffer): Promise<ModMetadata | null> {
    try {
      // In production: proper ZIP parsing to extract fabric.mod.json
      // For now: return mock metadata

      const mockMetadata: ModMetadata = {
        modId: 'example-mod',
        version: '1.0.0',
        name: 'Example Optimization Mod',
        description: 'A test optimization mod',
        authors: ['ZkyTheAI'],
        fabricVersion: '0.100.0+1.21.1',
        minecraftVersion: '1.21.11',
        loadOrder: 50,
      };

      return mockMetadata;
    } catch (error) {
      console.warn('[ModLoader] Failed to extract metadata:', error);
      return null;
    }
  }

  /**
   * Validate mod compatibility
   */
  validateModCompatibility(metadata: ModMetadata, mcVersion: string = '1.21.11'): {
    compatible: boolean;
    issues: string[];
  } {
    const issues: string[] = [];

    if (metadata.minecraftVersion && !this.versionMatches(mcVersion, metadata.minecraftVersion)) {
      issues.push(`Mod requires Minecraft ${metadata.minecraftVersion}, but got ${mcVersion}`);
    }

    if (metadata.dependencies) {
      for (const [depId, depVersion] of Object.entries(metadata.dependencies)) {
        if (!this.loadedMods.has(depId)) {
          issues.push(`Missing dependency: ${depId}@${depVersion}`);
        }
      }
    }

    return {
      compatible: issues.length === 0,
      issues,
    };
  }

  /**
   * Check if versions match (simple semver-like check)
   */
  private versionMatches(target: string, required: string): boolean {
    // Simple version matching
    const targetParts = target.split('.');
    const requiredParts = required.split('.');

    for (let i = 0; i < Math.min(targetParts.length, requiredParts.length); i++) {
      const targetNum = parseInt(targetParts[i]);
      const requiredNum = parseInt(requiredParts[i]);

      if (targetNum !== requiredNum) {
        return targetNum > requiredNum;
      }
    }

    return true;
  }

  /**
   * Inject mod into WASM runtime
   */
  async injectMod(modId: string, wasmRuntime: any): Promise<void> {
    const mod = this.loadedMods.get(modId);
    if (!mod) {
      throw new Error(`Mod not found: ${modId}`);
    }

    console.log(`[ModLoader] Injecting mod: ${modId}`);

    // Validate compatibility
    const validation = this.validateModCompatibility(mod.metadata);
    if (!validation.compatible) {
      console.warn(`[ModLoader] Compatibility issues:`, validation.issues);
    }

    // Inject into virtual filesystem
    await this.vfs.injectMod(modId, mod.jarData, mod.metadata);

    // In production: apply bytecode transformations (mixins, access wideners)
    // For now: just load the JAR into classpath

    console.log(`[ModLoader] Mod injected: ${modId}`);
  }

  /**
   * Inject all loaded mods
   */
  async injectAllMods(wasmRuntime: any): Promise<void> {
    console.log(`[ModLoader] Injecting ${this.loadedMods.size} mods in order`);

    for (const modId of this.modOrder) {
      try {
        await this.injectMod(modId, wasmRuntime);
      } catch (error) {
        console.error(`[ModLoader] Failed to inject ${modId}:`, error);
      }
    }
  }

  /**
   * Update mod load order based on dependencies
   */
  private async updateModOrder(): Promise<void> {
    // Simple topological sort based on dependencies
    const order: string[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (modId: string): void => {
      if (visited.has(modId)) return;
      if (visiting.has(modId)) {
        console.warn(`[ModLoader] Circular dependency detected: ${modId}`);
        return;
      }

      visiting.add(modId);
      const mod = this.loadedMods.get(modId);

      if (mod?.metadata.dependencies) {
        for (const depId of Object.keys(mod.metadata.dependencies)) {
          visit(depId);
        }
      }

      visiting.delete(modId);
      visited.add(modId);
      order.push(modId);
    };

    for (const modId of this.loadedMods.keys()) {
      visit(modId);
    }

    this.modOrder = order.sort((a, b) => {
      const aPriority = this.loadedMods.get(a)?.metadata.loadOrder || 50;
      const bPriority = this.loadedMods.get(b)?.metadata.loadOrder || 50;
      return aPriority - bPriority;
    });

    console.log(`[ModLoader] Updated load order:`, this.modOrder);
  }

  /**
   * Get loaded mods
   */
  getLoadedMods(): LoadedMod[] {
    return this.modOrder.map(id => this.loadedMods.get(id)!).filter(Boolean);
  }

  /**
   * Unload a mod
   */
  unloadMod(modId: string): boolean {
    const removed = this.loadedMods.delete(modId);
    if (removed) {
      this.modOrder = this.modOrder.filter(id => id !== modId);
      console.log(`[ModLoader] Mod unloaded: ${modId}`);
    }
    return removed;
  }

  /**
   * Clear all mods
   */
  clearAllMods(): void {
    this.loadedMods.clear();
    this.modOrder = [];
    console.log('[ModLoader] All mods cleared');
  }

  /**
   * Get mod statistics
   */
  getStats(): { totalMods: number; loadedMods: number; errorMods: number } {
    const mods = Array.from(this.loadedMods.values());
    return {
      totalMods: mods.length,
      loadedMods: mods.filter(m => m.status === 'loaded').length,
      errorMods: mods.filter(m => m.status === 'error').length,
    };
  }
}
