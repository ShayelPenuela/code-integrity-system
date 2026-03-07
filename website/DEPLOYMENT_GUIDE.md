# Deployment Guide for VS Code

This guide will walk you through deploying your Code Editor Educational Platform from VS Code to a live website.

## Step 1: Download Your Code from Figma Make

1. In Figma Make, look for the **Download** or **Export** button
2. Download all files as a ZIP
3. Extract the ZIP to a folder on your computer

## Step 2: Open in VS Code

1. Open **Visual Studio Code**
2. Go to **File → Open Folder**
3. Select the extracted project folder
4. VS Code will open your project

## Step 3: Install Recommended Extensions

When you open the project, VS Code may prompt you to install recommended extensions. Click **Install All** to get:
- ESLint (for code quality)
- Prettier (for code formatting)
- Tailwind CSS IntelliSense (for CSS autocomplete)
- ES7+ React/Redux snippets
- Auto Rename Tag
- Path IntelliSense

Or install them manually from the Extensions panel (Ctrl+Shift+X / Cmd+Shift+X).

## Step 4: Install Dependencies

1. Open the **Terminal** in VS Code (View → Terminal or Ctrl+`)
2. Run one of these commands:

```bash
# If you have npm (comes with Node.js)
npm install

# If you prefer pnpm (faster, recommended)
npm install -g pnpm
pnpm install

# If you prefer yarn
npm install -g yarn
yarn install
```

Wait for all packages to install (may take a few minutes).

## Step 5: Test Locally

Run the development server:

```bash
npm run dev
# or: pnpm dev
# or: yarn dev
```

You should see output like:
```
  VITE v6.3.5  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

Press **Ctrl+Click** (or **Cmd+Click** on Mac) on the `http://localhost:5173/` link to open your app in a browser.

**Test everything works:**
- Sign in as student/teacher
- Navigate through all tabs
- Upload files
- Check that all features work

## Step 6: Build for Production

When everything works locally, create a production build:

```bash
npm run build
```

This creates an optimized `dist` folder with your production-ready files.

## Step 7: Deploy to Hosting Platform

### Option A: Deploy to Vercel (Easiest - Recommended)

**Method 1: Using Vercel Dashboard (No CLI needed)**

1. Create a free account at [vercel.com](https://vercel.com)
2. Click **"Add New Project"**
3. Choose **"Import Git Repository"** or **"Deploy from GitHub"**
   - If using Git: Push your code to GitHub first (see Step 8)
   - If not using Git: Use Vercel CLI (Method 2 below)
4. Select your repository
5. Vercel auto-detects Vite configuration
6. Click **Deploy**
7. Your site will be live at `https://your-project.vercel.app`

**Method 2: Using Vercel CLI**

```bash
# Install Vercel CLI globally
npm install -g vercel

# Deploy (follow prompts)
vercel

# For production deployment
vercel --prod
```

Follow the prompts:
- Set up and deploy? **Y**
- Which scope? Select your account
- Link to existing project? **N**
- What's your project's name? Enter a name
- In which directory is your code located? **./** (press Enter)
- Want to override settings? **N**

Your site will be deployed and you'll get a URL like `https://your-project.vercel.app`

### Option B: Deploy to Netlify

**Method 1: Drag and Drop (Simplest)**

1. Run `npm run build` to create the `dist` folder
2. Go to [app.netlify.com/drop](https://app.netlify.com/drop)
3. Drag and drop your `dist` folder
4. Your site will be live instantly!

**Method 2: Using Netlify CLI**

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login to Netlify
netlify login

# Deploy
netlify deploy

# For production deployment
netlify deploy --prod
```

When prompted:
- Create new site? **Y**
- Team: Select your team
- Site name: Enter a unique name
- Publish directory: **dist**

### Option C: Deploy to GitHub Pages

1. First, push your code to GitHub (see Step 8)
2. Install gh-pages package:
   ```bash
   npm install --save-dev gh-pages
   ```
3. Add homepage to `package.json`:
   ```json
   "homepage": "https://yourusername.github.io/repository-name"
   ```
4. Add deploy scripts to `package.json`:
   ```json
   "scripts": {
     "predeploy": "npm run build",
     "deploy": "gh-pages -d dist"
   }
   ```
5. Deploy:
   ```bash
   npm run deploy
   ```
6. Enable GitHub Pages in your repository settings

## Step 8: Push to GitHub (Optional but Recommended)

If you want version control and easier deployments:

1. Create a repository on [github.com](https://github.com)
2. In VS Code terminal:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/yourusername/your-repo.git
   git push -u origin main
   ```

## Step 9: Set Up Custom Domain (Optional)

### For Vercel:
1. Go to your project settings
2. Click **Domains**
3. Add your custom domain
4. Update your domain's DNS settings as instructed

### For Netlify:
1. Go to **Domain settings**
2. Add custom domain
3. Follow DNS configuration instructions

## Common Issues & Solutions

### Issue: "Command not found: vite"
**Solution:** Make sure you ran `npm install` first.

### Issue: Build fails with errors
**Solution:** 
1. Delete `node_modules` folder
2. Delete `package-lock.json` (or `pnpm-lock.yaml` or `yarn.lock`)
3. Run `npm install` again
4. Try building again: `npm run build`

### Issue: Site shows blank page after deployment
**Solution:** Check browser console (F12) for errors. Common causes:
- Missing assets
- Incorrect base path (may need to configure in `vite.config.ts`)

### Issue: "Cannot find module" errors
**Solution:** Make sure all dependencies are in `package.json` and installed.

## Environment Variables (If Needed Later)

If you add backend services (Supabase, etc.) later:

1. Create `.env` file in project root:
   ```
   VITE_SUPABASE_URL=your_url_here
   VITE_SUPABASE_KEY=your_key_here
   ```

2. In your hosting platform, add environment variables:
   - **Vercel:** Project Settings → Environment Variables
   - **Netlify:** Site Settings → Environment Variables

3. Access in code:
   ```typescript
   const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
   ```

## Next Steps

After deployment, consider:
1. **Add backend persistence** with Supabase or Firebase
2. **Set up custom domain** for professional URL
3. **Enable analytics** to track usage
4. **Add user authentication** for real student/teacher accounts
5. **Set up CI/CD** for automatic deployments when you push to GitHub

## Need Help?

- Vercel Documentation: https://vercel.com/docs
- Netlify Documentation: https://docs.netlify.com
- Vite Documentation: https://vitejs.dev/guide/

---

**Congratulations!** 🎉 Your code editor educational platform is now live!
