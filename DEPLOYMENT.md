# AlertFlow Deployment Guide for Databricks

## 🚀 Quick Deployment Steps

### 1. Build the Application
```bash
# Run the build script to prepare for deployment
./build.sh
```

### 2. What Gets Deployed vs Excluded

#### ✅ **DEPLOYED** (Essential files only):
- `backend/` - Python FastAPI server
- `backend/static/` - Built frontend assets (HTML, CSS, JS)
- `requirements.txt` - Python dependencies
- `app.yaml` - Databricks app configuration
- `config.py` - Application configuration

#### ❌ **EXCLUDED** (Development files):
- `node_modules/` - 100MB+ of Node.js dependencies
- `frontend/src/` - React source code (not needed after build)
- `frontend/public/` - Development assets
- All TypeScript/Vite config files
- Development logs and cache files

### 3. Deployment Size Comparison
- **Without exclusions**: ~150MB+ (includes node_modules)
- **With proper exclusions**: ~5-10MB (built assets only)
- **Speed improvement**: 10-20x faster deployment

## 🔧 How It Works

### Build Process:
1. **Install dependencies** - Downloads node_modules temporarily
2. **Build frontend** - Compiles React/TypeScript to static files
3. **Copy to backend** - Moves built files to `backend/static/`
4. **Cleanup** - Removes node_modules and build artifacts

### Databricks Deployment:
- Only the essential files are uploaded
- FastAPI serves the static files from `backend/static/`
- No Node.js runtime needed in production

## 📁 File Structure After Build
```
alertflow-nextjs/
├── backend/
│   ├── static/          # ← Built frontend files (deployed)
│   │   ├── index.html
│   │   ├── assets/
│   │   │   ├── index-[hash].js
│   │   │   └── index-[hash].css
│   │   └── favicon.svg
│   ├── main.py          # ← FastAPI server (deployed)
│   └── ...
├── app.yaml             # ← Databricks config (deployed)
├── requirements.txt     # ← Python deps (deployed)
├── node_modules/        # ← EXCLUDED from deployment
└── frontend/            # ← EXCLUDED from deployment
```

## 🚨 Important Notes

1. **Always run `./build.sh` before deployment**
2. **Never deploy node_modules to production**
3. **Built files are served by FastAPI at `/` route**
4. **Static assets are cached with hash-based filenames**

## 🔍 Verifying Deployment

After deployment, check:
- App loads at your Databricks app URL
- Static assets load correctly
- API endpoints work at `/api/*`
- Favicon and branding appear correctly

## 🛠️ Troubleshooting

**If static files don't load:**
- Ensure `./build.sh` was run
- Check that `backend/static/` contains built files
- Verify FastAPI static file serving is configured

**If deployment is slow:**
- Confirm `.deployignore` is being used
- Check that node_modules is excluded
- Verify file size is under 10MB

