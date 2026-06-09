# Mods Directory

This directory contains Fabric-compatible optimization mods that can be loaded into the WASM Minecraft client.

## Folder Structure

```
mods/
├── fabric-api-0.100.0+1.21.1.jar
├── sodium-0.5.11.jar
├── lithium-0.13.2.jar
├── phosphor-0.2.0.jar
└── ferritecore-6.0.0.jar
```

## How to Add Mods

### Step 1: Obtain the Mod JAR

Download from:
- [Modrinth](https://modrinth.com)
- [CurseForge](https://www.curseforge.com/minecraft/mods)

### Step 2: Verify Compatibility

- ✅ Fabric mod (not Forge)
- ✅ Minecraft 1.21.11 compatible
- ✅ Contains `fabric.mod.json`
- ✅ No malicious code

### Step 3: Add to Mods Folder

```bash
cp your-optimization-mod-1.0.0.jar mods/
```

### Step 4: Register in API

Update `/src/pages/api/mods/list.ts`:

```typescript
const curateMods: ModInfo[] = [
  // ... existing mods ...
  {
    modId: 'your-mod',
    name: 'Your Optimization Mod',
    version: '1.0.0',
    authors: ['Your Name'],
    description: 'Description of what your mod does',
    category: 'Optimization',
    minecraftVersion: '1.21.11',
    fabricVersion: '0.100.0+1.21.1',
    downloadUrl: '/mods/your-optimization-mod-1.0.0.jar',
    verified: true, // Set to false for untested mods
  },
];
```

### Step 5: Restart Game

The mod will be available on the next game start.

## Recommended Mod Combinations

### Lightweight Setup (Best for Performance)
1. Fabric API
2. Sodium
3. Lithium

**Expected**: 40-50% FPS improvement, 10% memory reduction

### Balanced Setup (Performance + Features)
1. Fabric API
2. Sodium
3. Lithium
4. Phosphor

**Expected**: 45-55% FPS improvement, 5% memory reduction

### Maximum Optimization
1. Fabric API
2. Sodium
3. Lithium
4. Phosphor
5. FerriteCore

**Expected**: 50-60% FPS improvement, 25-35% memory reduction

## Creating Custom Mods

See [MOD-SYSTEM.md](../docs/MOD-SYSTEM.md) for comprehensive guide on creating Fabric-compatible mods.

## Troubleshooting

### Mod won't load
- Check browser console (F12)
- Verify `fabric.mod.json` is in JAR
- Ensure Minecraft version matches

### Game crashes after adding mod
- Remove the mod
- Check mod dependencies are installed
- Verify mod compatibility

### Performance degradation
- Try removing mods one by one
- Check mod conflicts
- Monitor memory usage in debug panel

## Mod Testing

Before distributing mods, test them with:

```bash
npm run dev
# Load mod in browser
# Check console for errors
# Monitor FPS and memory
```

## Security

⚠️ **Only load mods from trusted sources**

- CurseForge verified creators
- Modrinth trusted author badge
- Open-source projects you can review
- Community-reviewed mods

---

For more info, see the [Mod System Documentation](../docs/MOD-SYSTEM.md)
