# Deployment Guide: Minecraft Online on Vercel

## Prerequisites

- GitHub account with repository
- Vercel account
- Node.js 20+ installed locally
- 10 GB free disk space

## Step-by-Step Deployment

### Phase 1: Local Setup

#### 1.1 Prepare Repository

```bash
# Initialize git if not already done
git init
git add .
git commit -m "Initial commit: Minecraft Online WASM client"

# Create GitHub repository
# Go to github.com/new and create 'minecraft-online' repo
```

#### 1.2 Push to GitHub

```bash
git remote add origin https://github.com/YOUR_USERNAME/minecraft-online.git
git branch -M main
git push -u origin main
```

#### 1.3 Local Testing

```bash
npm install
npm run dev
# Visit http://localhost:3000
# Test landing page and game startup
```

### Phase 2: Vercel Configuration

#### 2.1 Connect Repository to Vercel

```bash
npm install -g vercel

vercel login
# Log in with GitHub credentials
```

#### 2.2 Initial Deployment

```bash
vercel
# Follow prompts:
# - Link to existing project? No
# - Project name: minecraft-online
# - Root directory: ./
# - Build command: npm run build (auto-detected)
# - Output directory: .next (auto-detected)
# - Install command: npm install (auto-detected)
```

#### 2.3 Production Deployment

```bash
vercel --prod
# Now live at https://minecraft-online.vercel.app
```

### Phase 3: Environment Variables

#### 3.1 Set Production Variables

```bash
vercel env add NEXT_PUBLIC_MINECRAFT_VERSION "1.21.11"
vercel env add NEXT_PUBLIC_FABRIC_VERSION "0.100.0+1.21.1"
vercel env pull .env.production.local
```

#### 3.2 Verify Variables

Check [Vercel Dashboard](https://vercel.com/dashboard):
- Settings → Environment Variables
- Confirm all vars are set

### Phase 4: Custom Domain (Optional)

#### 4.1 Add Custom Domain

```bash
vercel domains add minecraft-online.com
```

#### 4.2 Configure DNS

In your domain registrar (GoDaddy, Namecheap, etc.):

```
A Record:     76.76.19.132      (Vercel IP)
CNAME Record: *.minecraft-online.com → cname.vercel-dns.com
```

#### 4.3 Verify Domain

```bash
vercel domains verify minecraft-online.com
```

### Phase 5: Performance Optimization

#### 5.1 Enable Compression

```bash
# Vercel automatically enables gzip/brotli
# Verify in response headers:
# Content-Encoding: gzip or br
```

#### 5.2 CDN Configuration

```json
// vercel.json
{
  "headers": [
    {
      "source": "/wasm/:path*",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        },
        {
          "key": "Content-Type",
          "value": "application/wasm"
        }
      ]
    }
  ]
}
```

#### 5.3 Monitor Performance

1. Go to **Vercel Dashboard**
2. Select project → **Analytics**
3. Check:
   - Average response time
   - P95 latency
   - Bandwidth usage

### Phase 6: SSL/HTTPS Setup

#### 6.1 Automatic (Recommended)

Vercel automatically provisions Let's Encrypt SSL:
- HTTPS enabled by default
- Auto-renewal
- No configuration needed

#### 6.2 Verify HTTPS

```bash
# Check certificate
curl -I https://minecraft-online.vercel.app

# Look for:
# HTTP/2 200
# Strict-Transport-Security header
```

### Phase 7: Asset Deployment

#### 7.1 Upload Assets

```bash
# Copy assets to public folder
mkdir -p public/assets/minecraft/{textures,models,sounds}

# WASM files
mkdir -p public/wasm/chunks
npm run wasm:compile

# Deploy
git add public/
git commit -m "Add game assets and WASM files"
git push origin main
```

#### 7.2 Verify Assets

```bash
curl https://minecraft-online.vercel.app/wasm/metadata.json
curl https://minecraft-online.vercel.app/mods/sodium-0.5.11.jar
```

### Phase 8: Testing Deployment

#### 8.1 Smoke Tests

```bash
#!/bin/bash
BASE_URL="https://minecraft-online.vercel.app"

# Test landing page
curl -s $BASE_URL | grep "Minecraft Online" > /dev/null && echo "✓ Landing page loads"

# Test API endpoints
curl -s $BASE_URL/api/assets/manifest | grep "1.21.11" > /dev/null && echo "✓ Asset manifest works"
curl -s $BASE_URL/api/mods/list | grep "sodium" > /dev/null && echo "✓ Mods API works"

# Test WASM files
curl -s -I $BASE_URL/wasm/minecraft-client.wasm | grep "200" > /dev/null && echo "✓ WASM loads"
```

#### 8.2 Browser Testing

1. **Chrome DevTools (F12)**:
   - Network tab: Check all assets load
   - Performance: Record game startup
   - Console: No errors

2. **Test Features**:
   - Load landing page
   - Click "Show Settings"
   - Change username, theme, render engine
   - Click "PLAY"
   - Verify loading screen
   - Check FPS counter

### Phase 9: Monitoring & Logging

#### 9.1 View Logs

```bash
# Real-time logs
vercel logs minecraft-online

# Filter errors
vercel logs minecraft-online --direction backwards --limit 100
```

#### 9.2 Set Up Alerting

In Vercel Dashboard:
- Settings → **Notifications**
- Enable build failure alerts
- Enable deployment alerts

### Phase 10: Continuous Deployment

#### 10.1 Auto-Deploy on Push

1. Vercel automatically deploys on `git push`
2. Preview URLs for branches
3. GitHub status checks

#### 10.2 Disable Auto-Deploy (Optional)

```bash
vercel env add SKIP_ENV_VALIDATION true
# Then use manual deployments
vercel --prod
```

## Troubleshooting Deployment

### Issue: Build Fails

```bash
# Check build logs
vercel logs minecraft-online --follow

# Common issues:
# - Node version mismatch
# - Missing environment variables
# - TypeScript errors

# Fix and redeploy
git push origin main
```

### Issue: Assets Return 404

```bash
# Verify file exists
vercel files ls /public/wasm/

# Check public folder is included in build
# Verify vercel.json headers match actual paths
```

### Issue: Slow Initial Load

```bash
# Check bundle size
npm run build
# Review .next/static/chunks sizes

# Optimize:
# - Remove unused dependencies
# - Code splitting
# - Lazy load non-critical components
```

### Issue: WASM Module Fails to Load

```javascript
// Check in browser console
if (!window.WebAssembly) {
  console.error('WebAssembly not supported');
}

// Verify Content-Type
// Should be: application/wasm
```

## Production Checklist

- [ ] Repository pushed to GitHub
- [ ] Vercel project linked
- [ ] Build and deploy successful
- [ ] HTTPS enabled
- [ ] Environment variables set
- [ ] Custom domain configured (optional)
- [ ] Assets deployed
- [ ] Monitoring enabled
- [ ] Smoke tests passed
- [ ] Performance benchmarked
- [ ] Error tracking configured
- [ ] Backup plan documented

## Performance Benchmarks (After Deployment)

```
Landing Page Load:     < 2s
API Response Time:     < 100ms
WASM Download:         < 3s (gzipped)
Game Startup:          < 5s
First Frame Render:    < 8s total
FPS (WebGPU):          45-60 FPS
FPS (WebGL2):          25-40 FPS
```

## Scaling Considerations

### Current Limits (Free Tier)
- **Bandwidth**: 100GB/month
- **Deployments**: Unlimited
- **Functions**: 100 concurrent
- **Storage**: Limited to repo size

### When to Upgrade to Pro

- Approaching 100GB/month bandwidth
- Need custom domains
- Need environment-specific configs
- High concurrent function calls

## Disaster Recovery

### Rollback

```bash
# Revert to previous deployment
vercel rollback

# Or manually
git revert <commit-hash>
git push origin main
```

### Backup Assets

```bash
# Save WASM and mods
tar -czf minecraft-online-backup.tar.gz public/wasm public/mods

# Upload to cloud storage
```

## Security Best Practices

1. **Keep dependencies updated**:
```bash
npm audit
npm update
```

2. **Environment variables**:
- Never commit `.env.local`
- Use Vercel environment secrets
- Rotate secrets regularly

3. **CORS headers**:
```json
// Only allow trusted origins
{
  "headers": [{
    "source": "/api/:path*",
    "headers": [{
      "key": "Access-Control-Allow-Origin",
      "value": "https://minecraft-online.vercel.app"
    }]
  }]
}
```

## Support & Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Vercel Support](https://vercel.com/support)
- [Community Forums](https://github.com/vercel/next.js/discussions)

---

**Deployment Status**: Production Ready  
**Last Updated**: June 2024
