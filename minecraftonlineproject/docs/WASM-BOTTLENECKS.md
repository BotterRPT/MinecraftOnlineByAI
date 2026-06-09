# WASM Compilation & Bottlenecks Guide

## Overview

Compiling Minecraft 1.21.11 to WebAssembly is a complex task. This document outlines the primary bottlenecks and solutions.

## 1. JVM-to-WASM Compilation Tools

### CheerpJ (Recommended)

**Pros**:
- ✅ Full Java standard library support (~85%)
- ✅ Excellent reflection capabilities
- ✅ Dynamic class loading support
- ✅ Native WASM memory management
- ✅ Garbage collector optimization

**Cons**:
- ❌ Large output size (10-50MB)
- ❌ Commercial licensing required
- ❌ Startup overhead (200-400ms)

**Pricing**: ~$5000/year

### TeaVM

**Pros**:
- ✅ Open-source (Apache 2.0)
- ✅ Smaller output (2-8MB)
- ✅ Fast startup (50-100ms)
- ✅ No licensing costs

**Cons**:
- ❌ Limited reflection (~60% stdlib)
- ❌ Compile-time type analysis required
- ❌ Slower runtime performance
- ❌ Limited mod support

### GraalVM Native Image

**Pros**:
- ✅ Best performance (native code)
- ✅ Small footprint
- ✅ Mature technology

**Cons**:
- ❌ Difficult Java→WASM conversion
- ❌ Limited to AOT compilation
- ❌ No dynamic loading

## 2. Primary Bottlenecks

### 2.1 Reflection & Mod System

**Problem**: Fabric mods heavily use Java reflection
```java
// Typical mod code
Class<?> clazz = Class.forName("net.minecraft.world.World");
Method method = clazz.getMethod("getBlockState", BlockPos.class);
Object result = method.invoke(worldInstance, pos);
```

**Impact**: 
- Requires metadata for 500K+ class members
- Runtime lookup overhead: 0.5-1ms per call
- Memory overhead: 50-100MB

**Solutions**:
1. **Pre-compute metadata** (CheerpJ approach):
```typescript
// Metadata sidecar file
const classMetadata = {
  "net.minecraft.world.World": {
    methods: {
      "getBlockState": {
        descriptor: "(Lnet/minecraft/util/math/BlockPos;)Lnet/minecraft/block/BlockState;",
        isNative: false,
        isPublic: true
      }
    },
    fields: {
      "blockEntities": {
        descriptor: "Ljava/util/Map;",
        isPublic: false
      }
    }
  }
};
```

2. **Whitelist approach** (restrict to known mods):
```java
// Only allow reflection on whitelisted classes
class ReflectionFilter {
  private static final Set<String> ALLOWED = Set.of(
    "net.minecraft.world.World",
    "net.minecraft.block.BlockState",
    "net.minecraft.entity.Entity"
  );
  
  public static <T> T invoke(Object obj, String method) throws Exception {
    String className = obj.getClass().getName();
    if (!ALLOWED.contains(className)) {
      throw new SecurityException("Class not allowed");
    }
    // ... perform reflection
  }
}
```

3. **AOT mod compilation** (pre-compile mods):
- Compile mods to WASM at build time
- Cache pre-compiled bytecode
- Load as binary modules
- Trade-off: Limits mod ecosystem

### 2.2 Memory Footprint

**Current sizes**:
- Minecraft 1.21.11 base: ~200MB
- Fabric: ~10MB
- Typical 5 mods: ~50MB
- **Total**: ~260MB

**Browser limit**: 2GB linear memory, but practical browser limit is ~1GB

**Solutions**:

1. **Aggressive dead-code elimination**:
```typescript
// Remove unused classes at compile time
cheerpj compile --strip-unused minecraft-client.jar
```

2. **Class bytecode compression**:
- Store classes as compressed blobs
- Decompress on-demand to memory
- Saves ~40% space

3. **Shared memory between game instances**:
- Store read-only assets in IndexedDB
- Use ArrayBuffer pooling
- Reference counting for deduplication

### 2.3 Rendering Pipeline Serialization

**Problem**: Java→WebGL interop has high overhead

```
Java: drawCall() → WASM Boundary → WebGL.drawElements()
      ~1-2ms per call × 5000 calls = 5-10ms overhead per frame
```

**Impact**: 
- 33% of frame time for rendering
- Worse on older GPUs
- WebGL2 vs WebGPU difference: 2-5x

**Solutions**:

1. **Command buffer batching** (recommended):
```typescript
class RenderBatch {
  drawCalls: DrawCall[] = [];
  
  flush() {
    // Single WebGPU.drawIndirect() for entire batch
    const buffer = this.createIndirectBuffer(this.drawCalls);
    pass.drawIndirect(buffer, 0);
  }
}

// Reduces 5000 calls to 1 call
```

2. **Vertex buffer pooling**:
```glsl
// Reuse vertex buffers instead of creating new ones
const vbCache = new Map<string, WebGLBuffer>();

function getVertexBuffer(key: string): WebGLBuffer {
  if (!vbCache.has(key)) {
    vbCache.set(key, gl.createBuffer());
  }
  return vbCache.get(key);
}
```

3. **Async rendering pipeline**:
```typescript
// Decouple game logic from rendering
class AsyncRenderer {
  private commandQueue: RenderCommand[] = [];
  
  async render(commands: RenderCommand[]) {
    // Queue commands from game thread
    this.commandQueue.push(...commands);
    
    // Process asynchronously
    await this.processQueue();
  }
}
```

### 2.4 Classpath Resolution at Runtime

**Problem**: Dynamic JAR parsing is expensive

```
User adds mod → Extract ZIP → Parse classes → Load bytecode
                50-100ms      100-200ms       50-100ms
                ────────────────────────────────────────
                Total: 200-400ms per mod
```

**Impact**:
- Blocks game thread
- Poor UX for mod installation
- ZIP decompression is CPU-intensive

**Solutions**:

1. **Pre-compile mods to WASM** (best):
```bash
# Build time
for mod in $(ls mods/); do
  cheerpj compile $mod
  wasm-opt -O4 -o mods/compiled/$mod.wasm $mod.wasm
done

# Runtime: just load binary
const mod = await fetch('/mods/compiled/sodium.wasm').then(r => r.arrayBuffer());
```

2. **Lazy class loading**:
```typescript
class LazyClassLoader {
  private loadedClasses = new Map();
  private jarData: ArrayBuffer;
  
  async getClass(className: string): Promise<Uint8Array> {
    if (this.loadedClasses.has(className)) {
      return this.loadedClasses.get(className);
    }
    
    // Only decompress when needed
    const classBytes = await this.extractFromJar(className);
    this.loadedClasses.set(className, classBytes);
    return classBytes;
  }
}
```

3. **Indexed JAR format**:
```
Archive structure:
[ZIP header]
[File entries]
[INDEX SECTION] ← Pre-computed file offsets
[Central directory]

Fast lookup: O(log n) instead of O(n)
```

### 2.5 Garbage Collection Pauses

**Problem**: GC can cause frame stuttering

```
Frame timeline:
0ms: Game update
15ms: Physics simulation
20ms: Prepare render data
25ms: ⚠️ GC PAUSE (mark-sweep)
200ms: Back to rendering
FPS drop: 60fps → 5fps
```

**Impact**:
- CheerpJ GC: 200-500ms pauses possible
- TeaVM GC: unpredictable
- Noticed by players as stuttering

**Solutions**:

1. **Incremental GC** with `asyncify`:
```typescript
// Yield every 16ms to maintain 60fps
class IncrementalGC {
  private gcStart = Date.now();
  
  tick() {
    if (Date.now() - this.gcStart > 16) {
      // Yield to browser
      setTimeout(() => this.continueMark(), 0);
      return;
    }
    // Continue marking phase
  }
}
```

2. **Pre-allocate memory pools**:
```java
// Avoid allocations during gameplay
class MemoryPool {
  private List<Object> pool = new ArrayList<>();
  
  static {
    // Pre-allocate at startup
    for (int i = 0; i < 10000; i++) {
      pool.add(new Object());
    }
  }
}
```

3. **Region-based allocation**:
```typescript
// Isolate generational objects
const youngGeneration = new ArrayBuffer(50 * 1024 * 1024); // 50MB
const oldGeneration = new ArrayBuffer(100 * 1024 * 1024);  // 100MB

// GC young gen frequently, old gen rarely
```

## 3. Compilation Pipeline

### End-to-End Build Process

```mermaid
graph LR
    A["Minecraft 1.21.11<br/>Client JAR"] -->|Extract| B["Decompile<br/>CFR/Procyon"]
    B -->|Transform| C["Apply Patches<br/>Remove auth"]
    C -->|Transpile| D["CheerpJ<br/>J2W Compiler"]
    D -->|Optimize| E["wasm-opt<br/>-O4"]
    E -->|Split| F["Chunks<br/>50MB each"]
    F -->|Compress| G["Brotli<br/>90% ratio"]
    G -->|Upload| H["CDN<br/>Vercel/CloudFlare"]
    
    I["Fabric Mods"] -->|Pre-compile| J["Mod WASM"]
    J -->|Cache| H
    
    style A fill:#ff6b6b
    style D fill:#4ecdc4
    style E fill:#45b7d1
    style F fill:#96ceb4
    style H fill:#dfe6e9
```

### Estimated Build Metrics

| Step | Time | Output Size |
|------|------|-------------|
| Decompile | 2-5 min | 500MB |
| Transform | 1-2 min | 480MB |
| CheerpJ compile | 15-30 min | 45MB |
| wasm-opt | 5-10 min | 18MB |
| Compression | 2-5 min | 8MB |
| **Total** | **25-50 min** | **8MB (gzipped)** |

## 4. Runtime Performance Targets

### Realistic Benchmarks

| Configuration | FPS | Memory | Load Time |
|---------------|-----|--------|-----------|
| Vanilla | 30-40 | 300MB | 5s |
| +Sodium | 45-60 | 290MB | 5.5s |
| +Lithium | 30-35 | 250MB | 6s |
| +Both | 55-70 | 240MB | 6.5s |
| +5 Mods | 20-40 | 180MB | 8-10s |

### Optimization ROI

1. **CheerpJ compilation**: 2x speedup overall
2. **WebGPU rendering**: 3-5x rendering improvement
3. **Sodium mod**: 30-40% FPS improvement
4. **Memory pooling**: 20-30% less pauses
5. **Pre-compiled mods**: 10x faster mod loading

## 5. Implementation Checklist

- [ ] Extract and decompile Minecraft client
- [ ] Remove Yggdrasil authentication code
- [ ] Apply access modifiers patches
- [ ] Set up CheerpJ compiler pipeline
- [ ] Configure wasm-opt flags
- [ ] Implement chunking strategy
- [ ] Set up CDN distribution
- [ ] Implement lazy loading system
- [ ] Add mod pre-compilation
- [ ] Create metadata indexing
- [ ] Benchmark performance
- [ ] Optimize hot paths
- [ ] Deploy to Vercel
- [ ] Monitor in production

## 6. Advanced: Custom Optimizations

### Minecraft-Specific Optimizations

1. **Chunk rendering optimization**:
```java
// Cache render data per chunk
ChunkRenderCache cache = new ChunkRenderCache(1000); // 1000 chunks

void renderChunk(Chunk chunk) {
  CachedRender render = cache.getOrCompute(chunk, () -> {
    return compileChunkGeometry(chunk);
  });
  drawBatched(render);
}
```

2. **Entity AI optimization**:
```java
// Path finding cache
PathfindingCache pathCache = new PathfindingCache();

Path findPath(Entity from, Entity to) {
  String key = from.getId() + "-" + to.getId();
  if (pathCache.contains(key) && !hasMoved()) {
    return pathCache.get(key);
  }
  Path path = computePath(from, to);
  pathCache.cache(key, path);
  return path;
}
```

3. **Light calculation batching**:
```glsl
// Compute lighting for multiple blocks in one pass
#version 450
layout(std430, binding = 0) buffer BlockData {
  vec4 blocks[];
};

void main() {
  uint idx = gl_GlobalInvocationID.x;
  vec3 lightLevel = computeLighting(blocks[idx]);
  blocks[idx].w = packLight(lightLevel);
}
```

## Resources

- [CheerpJ Documentation](https://www.cheerpj.com/docs)
- [TeaVM GitHub](https://github.com/konsoletyper/teavm)
- [WebAssembly Spec](https://webassembly.org/spec)
- [WebGPU Spec](https://gpuweb.github.io/gpuweb)
- [Fabric Mod Loader](https://fabricmc.net)

---

**Last Updated**: June 2024  
**Status**: In Development
