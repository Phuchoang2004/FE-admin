# E-Commerce Platform - Developer Guide

This guide applies to the admin-only frontend (`FE-admin`). Routes are root-based (no `/admin` prefix).

Complete technical documentation for developers working on the frontend application.

## Table of Contents 

1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Getting Started](#getting-started)
5. [Architecture](#architecture)
6. [Authentication & Authorization](#authentication--authorization)
7. [API Integration](#api-integration)
8. [State Management](#state-management)
9. [Routing](#routing)
10. [Components](#components)
11. [Styling](#styling)
12. [File Upload System](#file-upload-system)
13. [Development Workflow](#development-workflow)
14. [Testing](#testing)
15. [Deployment](#deployment)
16. [Troubleshooting](#troubleshooting)

---

## Overview

This is a modern React TypeScript e-commerce platform frontend built with:
- **React 18** with TypeScript
- **Vite** for build tooling
- **React Router** for routing
- **TanStack Query** for server state
- **Context API** for client state
- **Tailwind CSS** + **shadcn/ui** for UI components
- **Axios** for HTTP requests

The application supports three user roles: **Buyer**, **Seller**, and **Admin**, each with their own portal and features.

---

## Technology Stack

### Core Dependencies

```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "typescript": "^5.2.2",
  "vite": "^5.0.8"
}
```

### UI & Styling

- **Tailwind CSS**: Utility-first CSS framework
- **shadcn/ui**: High-quality React components built on Radix UI
- **Radix UI**: Unstyled, accessible component primitives
- **Lucide React**: Icon library
- **Ant Design**: Additional UI components (legacy)

### State Management

- **TanStack Query (React Query)**: Server state management, caching, and synchronization
- **React Context API**: Global client state (auth, theme, etc.)

### Routing

- **React Router DOM v6**: Declarative routing

### HTTP Client

- **Axios**: Promise-based HTTP client with interceptors

### Forms

- **React Hook Form**: Performant forms with easy validation

### Utilities

- **js-cookie**: Cookie management
- **clsx**: Conditional className utility
- **class-variance-authority**: Component variant management

---

## Project Structure

```
FE/
├── src/
│   ├── components/          # React components
│   │   ├── admin/          # Admin portal components
│   │   ├── buyer/          # Buyer portal components
│   │   ├── seller/         # Seller portal components
│   │   ├── shared/         # Shared components across portals
│   │   │   ├── components/ # Reusable UI components
│   │   │   └── pages/      # Shared pages (auth, profile)
│   │   └── ui/             # shadcn/ui components
│   ├── context/            # React Context providers
│   │   └── auth-context.tsx
│   ├── lib/                # Library code
│   │   └── api/            # API client and services
│   │       ├── client.ts   # Axios instance & utilities
│   │       ├── auth.ts     # Authentication API
│   │       ├── products.ts # Products API
│   │       ├── categories.ts
│   │       └── users.ts
│   ├── routes/             # Route configuration
│   ├── styles/             # Global styles
│   ├── App.tsx             # Main app component
│   └── main.tsx            # Entry point
├── public/                 # Static assets
├── package.json
├── tsconfig.json
├── vite.config.ts
└── .env                    # Environment variables
```

### Component Organization

Components are organized by feature/portal:

- **`admin/`**: Admin dashboard, user management, product moderation, analytics
- **`buyer/`**: Homepage, products, cart, checkout, orders, wishlist
- **`seller/`**: Seller dashboard, product management, inventory, orders
- **`shared/`**: Authentication pages, profile page, common components
- **`ui/`**: Reusable UI primitives (buttons, inputs, cards, etc.)

---

## Getting Started

### Prerequisites

- **Node.js** 16+ (recommended: 18+)
- **npm** or **yarn** or **pnpm**

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd FE
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env`:
   ```env
   VITE_API_BASE_URL=http://localhost:8080/api
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open browser**
   Navigate to `http://localhost:5173` (or the port shown in terminal)

### Available Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

---

## Architecture

### Application Flow

```
┌─────────────────┐
│   main.tsx      │  Entry point
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   App.tsx       │  Root component, routing
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  AuthProvider   │  Authentication context
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Portals       │  Buyer/Seller/Admin portals
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Components    │  Feature components
└─────────────────┘
```

### Data Flow

1. **User Action** → Component
2. **Component** → API Service (via hooks or direct call)
3. **API Service** → Axios → Backend
4. **Response** → React Query cache / Context state
5. **State Update** → Component re-render

---

## Authentication & Authorization

### Authentication Context

Located in `src/context/auth-context.tsx`:

```typescript
const { 
  user, 
  isAuthenticated, 
  role,
  login, 
  logout, 
  updateUserProfile 
} = useAuth();
```

### Token Management

- **Access Token**: Stored in cookies as `access_token`
- **Refresh Token**: Stored in cookies as `refresh_token`
- **User Data**: Stored in localStorage as `user`

### Protected Routes

Routes are protected using `ProtectedRoute` wrapper:

```typescript
<ProtectedRoute allowedRole="seller">
  <SellerPortal />
</ProtectedRoute>
```

### Role-Based Access

Three roles:
- **`buyer`**: Shopping features
- **`seller`**: Product management, orders
- **`admin`**: Platform administration

### API Authentication

Axios interceptor automatically adds token:

```typescript
// src/lib/api/client.ts
api.interceptors.request.use((config) => {
  const token = Cookies.get("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

---

## API Integration

### API Client

Base client configuration in `src/lib/api/client.ts`:

```typescript
import { api } from '@/lib/api';

// GET request
const data = await api.get('/endpoint');

// POST request
const result = await api.post('/endpoint', payload);

// PUT request
const updated = await api.put('/endpoint', payload);

// DELETE request
await api.delete('/endpoint');
```

### API Services

Organized by domain:

- **`auth.ts`**: Authentication endpoints
- **`products.ts`**: Product CRUD operations
- **`categories.ts`**: Category management
- **`users.ts`**: User management

### Response Format

All API responses follow this structure:

```typescript
type ApiResponse<T> = {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
  statusCode?: number;
};
```

### Error Handling

Errors are handled at multiple levels:

1. **Axios Interceptor**: Catches HTTP errors
2. **Service Layer**: Throws custom errors
3. **Component Layer**: Displays error messages via toast

---

## State Management

### Server State (TanStack Query)

For data fetching and caching:

```typescript
import { useQuery, useMutation } from '@tanstack/react-query';

// Fetching data
const { data, isLoading, error } = useQuery({
  queryKey: ['products'],
  queryFn: () => getProducts(),
});

// Mutating data
const mutation = useMutation({
  mutationFn: (data) => updateProduct(data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
  },
});
```

### Client State (Context API)

For global app state:

- **Auth Context**: User authentication state
- **Theme Context**: Theme preferences (if implemented)

### Local State

Use `useState` for component-specific state:

```typescript
const [isOpen, setIsOpen] = useState(false);
```

---

## Routing

### Route Structure

```
/                    → Buyer Portal (Homepage)
/login               → Login page
/register            → Registration
/buyer/*             → Buyer routes
/seller/*            → Seller routes (protected)
/admin/*             → Admin routes (protected)
```

### Route Configuration

Main routes in `src/App.tsx`:

```typescript
<Routes>
  <Route path="/login" element={<LoginPage />} />
  <Route path="/seller/*" element={
    <ProtectedRoute allowedRole="seller">
      <SellerPortal />
    </ProtectedRoute>
  } />
</Routes>
```

### Portal Routes

Each portal has its own routing:

- **Buyer Portal**: `src/components/buyer/Portal.tsx`
- **Seller Portal**: `src/components/seller/Portal.tsx`
- **Admin Portal**: `src/components/admin/Portal.tsx`

### Navigation

```typescript
import { useNavigate } from 'react-router-dom';

const navigate = useNavigate();
navigate('/products');
```

---

## Components

### Component Structure

```typescript
// Component file structure
import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface ComponentProps {
  title: string;
  onAction: () => void;
}

export function Component({ title, onAction }: ComponentProps) {
  const [state, setState] = useState();
  
  return (
    <div>
      <h1>{title}</h1>
      <Button onClick={onAction}>Action</Button>
    </div>
  );
}
```

### UI Components (shadcn/ui)

Located in `src/components/ui/`:

- **Button**: `button.tsx`
- **Input**: `input.tsx`
- **Card**: `card.tsx`
- **Dialog**: `dialog.tsx`
- **Form**: `form.tsx`
- And many more...

Usage:

```typescript
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

<Button variant="default" size="lg">Click me</Button>
<Input type="text" placeholder="Enter text" />
```

### Shared Components

Reusable components in `src/components/shared/components/`:

- **AI Chatbot**: `ai-chatbot.tsx`
- **Loading Spinner**: `loading-spinner.tsx`
- **Empty State**: `empty-state.tsx`
- **Status Badge**: `status-badge.tsx`

---

## Styling

### Tailwind CSS

Utility-first CSS framework. Configured in `tailwind.config.js`.

Usage:

```typescript
<div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-md">
  <h1 className="text-2xl font-bold text-gray-900">Title</h1>
</div>
```

### CSS Variables

Theme colors defined in `src/index.css`:

```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 222.2 47.4% 11.2%;
  /* ... */
}
```

### Component Variants

Using `class-variance-authority`:

```typescript
import { cva } from 'class-variance-authority';

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-md',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        outline: 'border border-input',
      },
    },
  }
);
```

---

## File Upload System

### Upload Flow

1. **User selects file** → Component
2. **Component calls** → `uploadFile(file)` from `lib/api/client.ts`
3. **API request** → `POST /api/uploads` with FormData
4. **Backend saves** → File to filesystem (`uploads/` folder)
5. **Backend returns** → URL string (e.g., `/uploads/{guid}.jpg`)
6. **Frontend stores** → URL in database via profile update

### Implementation

**Upload Function** (`src/lib/api/client.ts`):

```typescript
export const uploadFile = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post<ApiResponse<{ url: string }>>("/uploads", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.data?.url ?? "";
};
```

**Usage in Profile Page**:

```typescript
const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;
  
  const url = await uploadFile(file);
  await updateUserProfile({ avatarUrl: url });
};
```

### File Requirements

- **Max Size**: 5MB
- **Allowed Types**: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`
- **Validation**: Handled by backend

### URL Helper

Convert relative paths to full URLs:

```typescript
import { getUploadUrl } from '@/lib/api';

const imageUrl = getUploadUrl(user.avatarUrl);
// Converts "/uploads/file.jpg" to "http://localhost:8080/uploads/file.jpg"
```

---

## Development Workflow

### Adding a New Feature

1. **Create component** in appropriate portal folder
2. **Add route** in portal's `Portal.tsx`
3. **Create API service** if needed in `lib/api/`
4. **Add types** if needed
5. **Test** the feature

### Code Style

- Use **TypeScript** for all files
- Follow **React Hooks** patterns
- Use **functional components**
- Follow **naming conventions**:
  - Components: `PascalCase`
  - Files: `kebab-case` or `PascalCase` for components
  - Functions: `camelCase`

### Best Practices

1. **Component Composition**: Break down large components
2. **Custom Hooks**: Extract reusable logic
3. **Error Boundaries**: Handle errors gracefully
4. **Loading States**: Show loading indicators
5. **Optimistic Updates**: Update UI before server response

### Linting

```bash
npm run lint
```

ESLint configuration in `.eslintrc.cjs`.

---

## Testing

### Manual Testing

Test each feature:
1. Authentication flow
2. Product browsing
3. Cart operations
4. Checkout process
5. Profile updates
6. File uploads

### Browser Testing

Test in:
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

### Responsive Testing

Test on:
- Desktop (1920x1080, 1366x768)
- Tablet (768x1024)
- Mobile (375x667, 414x896)

---

## Deployment

### Build for Production

```bash
npm run build
```

Output: `dist/` folder

### Environment Variables

Set in production:
```env
VITE_API_BASE_URL=https://api.yourdomain.com/api
```

### Deployment Options

**Vercel:**
```bash
npm install -g vercel
vercel --prod
```

**Netlify:**
```bash
npm run build
netlify deploy --prod --dir=dist
```

**Docker:**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "preview"]
```

---

## Troubleshooting

### Common Issues

**Build Errors:**
- Clear `node_modules` and reinstall
- Check TypeScript errors: `npm run build`
- Verify environment variables

**API Connection Issues:**
- Check `VITE_API_BASE_URL` in `.env`
- Verify backend is running
- Check CORS settings

**Authentication Issues:**
- Clear cookies and localStorage
- Check token expiration
- Verify API endpoint

**File Upload Issues:**
- Check file size and format
- Verify backend upload endpoint
- Check network connection

### Debugging

**React DevTools:**
- Install React DevTools browser extension
- Inspect component tree and props

**Network Tab:**
- Check API requests/responses
- Verify headers and payloads

**Console Logs:**
```typescript
console.log('Debug:', data);
```

---

## API Reference

### Authentication Endpoints

```typescript
POST   /api/auth/login
POST   /api/auth/register
POST   /api/auth/refresh
```

### User Endpoints

```typescript
GET    /api/users/profile
PUT    /api/users/profile
GET    /api/users
GET    /api/users/:id
PUT    /api/users/:id
DELETE /api/users/:id
```

### Product Endpoints

```typescript
GET    /api/products
GET    /api/products/:id
POST   /api/products
PUT    /api/products/:id
DELETE /api/products/:id
```

### Upload Endpoints

```typescript
POST   /api/uploads
```

---

## Type Definitions

### User Types

```typescript
type UserProfile = {
  userId: number;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  // ... more fields
};
```

### API Types

```typescript
type ApiResponse<T> = {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
};
```

---

## Contributing

### Git Workflow

1. Create feature branch: `git checkout -b feature/new-feature`
2. Make changes and commit: `git commit -m "Add new feature"`
3. Push to branch: `git push origin feature/new-feature`
4. Create Pull Request

### Commit Messages

Follow conventional commits:
- `feat: Add new feature`
- `fix: Fix bug in component`
- `docs: Update documentation`
- `style: Format code`
- `refactor: Refactor component`

---

## Resources

- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vite Guide](https://vitejs.dev/guide/)
- [TanStack Query](https://tanstack.com/query/latest)
- [React Router](https://reactrouter.com/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com/)

---

**Last Updated:** 2024

**Version:** 1.0.0

