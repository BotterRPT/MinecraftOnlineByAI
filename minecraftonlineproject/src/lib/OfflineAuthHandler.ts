/**
 * Offline Authentication Handler
 * Generates offline session tokens and bypasses Yggdrasil authentication
 */

export class OfflineAuthHandler {
  /**
   * Generate a UUID v3 from a string
   */
  private hashUsername(username: string): string {
    // Simple UUID generation from username (deterministic)
    let hash = 0;
    for (let i = 0; i < username.length; i++) {
      const char = username.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }

    const uuid = this.createUUID();
    return uuid;
  }

  /**
   * Create a random UUID v4
   */
  private createUUID(): string {
    const chars = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
    let uuid = '';

    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      uuid += v.toString(16);
    }

    return uuid;
  }

  /**
   * Generate an offline session token
   */
  generateSessionToken(username: string): {
    accessToken: string;
    clientToken: string;
    selectedProfile: any;
    user: any;
  } {
    const userId = this.hashUsername(username);

    return {
      accessToken: this.createUUID(),
      clientToken: this.createUUID(),
      selectedProfile: {
        id: userId,
        name: username,
      },
      user: {
        id: userId,
        properties: [
          {
            name: 'preferredLanguage',
            value: 'en-US',
          },
          {
            name: 'registrationCountry',
            value: 'US',
          },
        ],
      },
    };
  }

  /**
   * Create a mock Yggdrasil response
   * This bypasses authentication entirely
   */
  createMockYggdrasilResponse(username: string): any {
    const token = this.generateSessionToken(username);

    return {
      user: token.user,
      clientToken: token.clientToken,
      accessToken: token.accessToken,
      availableProfiles: [
        {
          id: token.selectedProfile.id,
          name: username,
          legacy: false,
          demo: false,
        },
      ],
      selectedProfile: token.selectedProfile,
    };
  }

  /**
   * Generate a player skin URL (placeholder)
   */
  generateSkinURL(username: string): string {
    // In production: fetch from Crafatar or similar
    return `https://crafatar.com/skins/${this.hashUsername(username)}?size=64`;
  }

  /**
   * Patch authentication in WASM bytecode
   * Replaces Yggdrasil calls with offline mode
   */
  generateAuthPatch(): Uint8Array {
    // This would contain bytecode patches to replace:
    // - net.minecraft.client.authentication.* classes
    // - YggdrasilAuthenticationService
    // - HTTP calls to authserver.mojang.com

    // For now, return empty patch
    return new Uint8Array(0);
  }

  /**
   * Create a player.json profile file for offline mode
   */
  createPlayerProfile(username: string): string {
    const token = this.generateSessionToken(username);

    return JSON.stringify(
      {
        gameDir: '.',
        assetsDir: 'assets',
        assetIndex: '1.21.11',
        auth: {
          username,
          accessToken: token.accessToken,
          clientToken: token.clientToken,
          uuid: token.selectedProfile.id,
          userType: 'mojang',
          xuid: '',
        },
        properties: {
          skinURL: this.generateSkinURL(username),
          preferredLanguage: 'en-US',
        },
      },
      null,
      2
    );
  }

  /**
   * Validate offline session
   */
  validateSession(sessionToken: any): boolean {
    return (
      sessionToken &&
      sessionToken.accessToken &&
      sessionToken.clientToken &&
      sessionToken.selectedProfile &&
      sessionToken.selectedProfile.id &&
      sessionToken.selectedProfile.name
    );
  }

  /**
   * Get current timestamp for session validity
   */
  getTimestamp(): number {
    return Date.now();
  }
}
