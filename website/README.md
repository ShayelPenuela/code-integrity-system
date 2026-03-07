# Code Editor Educational Platform

A Visual Studio-style code editor interface designed for educational purposes, featuring student file submissions and teacher review tools including plagiarism detection and code comparison.

## Features

### Student Portal
- Sign in to submit assignment files
- Upload .zip files containing .c, .cpp, or .java files
- View submission status

### Teacher Portal
- **Plagiarism Detection**: Upload zip files to analyze code similarity
- **Code Comparison**: Side-by-side comparison of student submissions
- **Assignments Management**: Create and manage course assignments
- **Class Settings**: Configure courses and student rosters

## Tech Stack

- **React 18** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS v4** for styling
- **react-resizable-panels** for split-screen functionality
- **Lucide React** for icons
- **ShadCN UI** components
- **Material UI** components

## Design System

- Primary Background: Red (#cc0000)
- Editor Panels: Cream (#fffdde)
- Text: Black

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm, yarn, or pnpm package manager

### Installation

1. Clone or download this repository
2. Open the project folder in VS Code
3. Install dependencies:

```bash
# Using npm
npm install

# Using yarn
yarn install

# Using pnpm
pnpm install
```

### Development

Run the development server:

```bash
# Using npm
npm run dev

# Using yarn
yarn dev

# Using pnpm
pnpm dev
```

Then open your browser and navigate to `http://localhost:5173` (or the port shown in your terminal).

### Building for Production

Create a production build:

```bash
# Using npm
npm run build

# Using yarn
yarn build

# Using pnpm
pnpm build
```

The built files will be in the `dist` folder.

### Preview Production Build

After building, you can preview the production build locally:

```bash
# Using npm
npx vite preview

# Using yarn
yarn vite preview

# Using pnpm
pnpm vite preview
```

## Deployment

### Option 1: Vercel (Recommended)

1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` in the project directory
3. Follow the prompts

Or deploy via Vercel Dashboard:
1. Push your code to GitHub
2. Visit [vercel.com](https://vercel.com)
3. Import your GitHub repository
4. Vercel will auto-detect Vite and deploy

### Option 2: Netlify

1. Build the project: `npm run build`
2. Drag and drop the `dist` folder to [Netlify Drop](https://app.netlify.com/drop)

Or use Netlify CLI:
```bash
npm install -g netlify-cli
netlify deploy --prod
```

### Option 3: GitHub Pages

1. Install gh-pages: `npm install --save-dev gh-pages`
2. Add to package.json scripts:
   ```json
   "predeploy": "npm run build",
   "deploy": "gh-pages -d dist"
   ```
3. Run: `npm run deploy`

## Project Structure

```
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── ui/              # ShadCN UI components
│   │   │   ├── home-page.tsx    # Student/Teacher sign-in
│   │   │   ├── student-view.tsx # Student submission interface
│   │   │   ├── teacher-portal.tsx # Teacher dashboard
│   │   │   ├── plagiarism-view.tsx
│   │   │   ├── code-comparison-view.tsx
│   │   │   ├── assignments-view.tsx
│   │   │   ├── class-settings.tsx
│   │   │   ├── code-editor.tsx
│   │   │   ├── file-explorer.tsx
│   │   │   └── help-button.tsx
│   │   └── App.tsx              # Main application
│   └── styles/
│       ├── index.css
│       ├── tailwind.css
│       ├── theme.css
│       └── fonts.css
├── package.json
├── vite.config.ts
├── postcss.config.mjs
└── README.md
```

## Important Notes

### Current Limitations

⚠️ **No Persistent Storage**: This application currently runs entirely in the browser. All data (submissions, courses, settings) is lost when the page refreshes.

### Adding Persistent Storage (Recommended for Production)

To make this a fully functional educational platform, consider adding:

1. **Backend Database** (Supabase, Firebase, or custom backend)
2. **User Authentication** (student/teacher login)
3. **File Storage** (for student submissions)
4. **Data Persistence** (courses, assignments, plagiarism results)

## Browser Compatibility

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## License

Private educational project.

## Support

For issues or questions, please contact the development team.
