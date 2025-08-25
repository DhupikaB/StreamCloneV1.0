# 🎬 StreamVibe - Netflix-Style Streaming Platform

A modern, responsive video streaming platform built with React, TypeScript, and Tailwind CSS. Features glassmorphism design, auto-rotating hero slideshow, hover trailers, AI subtitles, and comprehensive video management.

## ✨ Features

### 🎥 Core Streaming Features
- **Hero Slideshow** - Auto-rotating spotlight carousel with trailer auto-play on hover
- **Hover Previews** - Video cards show trailers or preview clips on hover
- **Video Player** - Custom HTML5 player with subtitle support and progress tracking
- **AI Subtitles** - Generate and translate subtitles in multiple languages
- **Watch Later** - Save content for later viewing
- **Continue Watching** - Resume from where you left off

### 🎨 Design & UX
- **Dark Glassmorphism Theme** - Beautiful glass panels with dark Netflix-style design
- **Responsive Design** - Perfect on mobile, tablet, and desktop
- **Smooth Animations** - Framer Motion micro-interactions
- **Accessibility** - Keyboard navigation, focus management, screen reader support

### 🔐 User Features
- **Authentication** - Secure login/register with JWT tokens
- **User Profiles** - Personal dashboard with watch history
- **Comments System** - Social features with optimistic UI updates
- **Search & Filters** - Debounced search with category and type filters

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- FastAPI backend running on port 8000

### Installation

```bash
# Clone the repository
git clone <YOUR_GIT_URL>
cd streamvibe

# Install dependencies
npm install

# Setup environment
cp .env.local.example .env.local
# Edit .env.local and set VITE_API_URL=http://127.0.0.1:8000

# Start development server
npm run dev
```

### Environment Variables

Create `.env.local`:
```bash
VITE_API_URL=http://127.0.0.1:8000
```

## 📱 Pages & Routes

- **`/`** - Home with hero slideshow and content carousels
- **`/search`** - Search with filters and grid results
- **`/title/:id`** - Video details with trailer, comments, and AI subtitles
- **`/watch/:id`** - 🔒 Video player (protected)
- **`/profile`** - 🔒 User dashboard with watch later and continue watching
- **`/login`** - Authentication
- **`/register`** - User registration

🔒 = Requires authentication

## 🎯 Key Components

### Core UI
- `HeroSlideshow` - Auto-rotating hero with trailer previews
- `TitleCard` - Interactive video cards with hover effects
- `VideoPlayer` - Custom player with subtitle support
- `Carousel` - Horizontal scrolling content rows
- `Navigation` - Responsive nav with auth state

### Features
- `TrailerModal` - YouTube trailer playback
- `CommentSection` - Social interaction system
- `AuthForm` - Login/register with validation
- `ProtectedRoute` - Route guards for auth-required pages

## 🛠 Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, Glassmorphism design system
- **State**: Zustand (auth), React Query (API)
- **Animation**: Framer Motion
- **Routing**: React Router v6
- **UI Components**: Headless UI, Radix UI (shadcn)
- **Icons**: Lucide React

## 📦 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # Base UI components (shadcn)
│   ├── HeroSlideshow.tsx
│   ├── TitleCard.tsx
│   └── ...
├── pages/              # Route pages
├── hooks/              # Custom hooks & API
├── store/              # Zustand stores
├── types/              # TypeScript types
├── api/                # Axios configuration
└── routes/             # Route guards
```

## 🎨 Design System

The app uses a comprehensive glassmorphism design system with:
- **Colors**: Dark theme with Netflix red and electric blue accents
- **Glass Effects**: Backdrop blur with subtle transparency
- **Animations**: Smooth transitions and hover effects
- **Typography**: Clean, readable font hierarchy
- **Responsive**: Mobile-first responsive breakpoints

## 🔧 API Integration

Connects to FastAPI backend with endpoints for:
- Content catalog and search
- User authentication (JWT)
- Watch later management
- Comments system
- AI subtitle generation
- Video streaming with Range requests

## 📝 Development

```bash
# Development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type checking
npm run type-check

# Linting
npm run lint
```

## 🚀 Deployment

1. Build the app: `npm run build`
2. Deploy the `dist` folder to your hosting platform
3. Ensure backend API is accessible at `VITE_API_URL`

---

**StreamVibe** - Your premium streaming experience! 🎬✨