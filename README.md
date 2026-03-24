# E-Commerce Platform - Admin Frontend

A role-focused React TypeScript frontend for administrators. This app includes user management, moderation, reporting, system logs, and admin profile features with authentication and dashboards.

## 📚 Documentation

- **[User Guide](./USER_GUIDE.md)** - Complete guide for end users (buyers, sellers, admins)
- **[Developer Guide](./DEVELOPER_GUIDE.md)** - Technical documentation for developers

## 🚀 Features

### ✨ Core Features
- **🔐 Authentication System** - Complete login/logout with protected routes and role-based access
- **🎨 Beautiful UI** - Tailwind CSS + shadcn/ui components with modern design
- **👥 Multi-Role Support** - Buyer, Seller, and Admin portals with distinct features
- **🛒 E-Commerce Features** - Shopping cart, checkout, orders, wishlist
- **📦 Product Management** - Full CRUD for products, inventory, and categories
- **📊 Analytics Dashboard** - Sales analytics, reports, and system monitoring
- **🤖 AI Integration** - AI chatbot and product recommendations
- **📱 Responsive Layout** - Mobile-friendly design across all devices
- **🔄 State Management** - React Query for server state + Context API for client state
- **🛣️ Routing** - React Router with protected routes and navigation
- **🎯 TypeScript** - Full type safety throughout the application
- **⚡ Fast Development** - Vite for lightning-fast builds and HMR
- **📤 File Upload** - Profile pictures and product images with validation

### 🏗️ Architecture Layers
- **📁 Config Layer** - Environment variables, theme tokens, and app configuration
- **🔌 Service Layer** - API client with interceptors and error handling  
- **🎣 Hooks Layer** - Custom React hooks for data fetching and state management
- **🧱 Component Layer** - Reusable UI components organized by feature
- **📄 Page Layer** - Route-specific page components
- **🌐 Context Layer** - Global state management with React Context
- **⚠️ Error Handling** - Error boundaries and centralized error management

## 📸 Screenshots

### Login Page
![Login Page](https://github.com/user-attachments/assets/6757c768-a779-4270-b95a-28e6d3414762)

### Dashboard (Light Theme)
![Dashboard Light](https://github.com/user-attachments/assets/6df0baa6-9c91-47bd-a80c-1e72c5596b03)

### Dashboard (Collapsed Sidebar)
![Dashboard Collapsed](https://github.com/user-attachments/assets/fdc7f907-e55b-4234-9026-356618243dc9)

### Profile Page
![Profile Page](https://github.com/user-attachments/assets/79903eb8-82fc-4eea-9e7e-5bf0efee4732)

### Settings (Dark Theme)
![Settings Dark](https://github.com/user-attachments/assets/5316fa39-bf37-4580-b518-a6e2c93943de)

## 🛠️ Technology Stack

- **⚛️ React 18** - Latest React with hooks and concurrent features
- **🔷 TypeScript** - Type-safe JavaScript development
- **⚡ Vite** - Next generation frontend tooling
- **🎨 Tailwind CSS** - Utility-first CSS framework
- **🧩 shadcn/ui** - High-quality React components built on Radix UI
- **🔄 TanStack Query** - Powerful data synchronization for React
- **🛣️ React Router 6** - Declarative routing for React
- **📝 React Hook Form** - Performant forms with validation
- **🍪 js-cookie** - Simple cookie handling
- **📡 Axios** - Promise-based HTTP client
- **🎨 Lucide React** - Beautiful icon library

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Phuchoang2004/Template.git
   cd Template
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` to configure your API endpoints and other settings.

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Demo Credentials
```
Email: admin@example.com
Password: admin123
```

> **Note**: For detailed user instructions, see [USER_GUIDE.md](./USER_GUIDE.md). For developer documentation, see [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md).

## 📂 Project Structure

```
src/
├── components/          # React components
│   ├── admin/          # Admin portal (dashboard, users, products, etc.)
│   ├── buyer/          # Buyer portal (home, products, cart, checkout)
│   ├── seller/         # Seller portal (dashboard, products, inventory, orders)
│   ├── shared/         # Shared components and pages
│   │   ├── components/ # Reusable components (AI chatbot, loading, etc.)
│   │   └── pages/      # Shared pages (auth, profile)
│   └── ui/             # shadcn/ui components
├── context/            # React Context providers
│   └── auth-context.tsx # Authentication context
├── lib/                # Library code
│   └── api/            # API client and services
│       ├── client.ts   # Axios instance & utilities
│       ├── auth.ts     # Authentication API
│       ├── products.ts # Products API
│       ├── categories.ts
│       └── users.ts
├── routes/             # Route configuration
├── styles/             # Global styles
├── App.tsx             # Main App component
└── main.tsx            # Application entry point
```

For detailed structure, see [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md#project-structure).

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## ⚙️ Configuration

### Environment Variables
Create a `.env` file in the root directory:

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_APP_NAME=Your App Name
NODE_ENV=development
```

### Theme Customization
Edit `src/config/theme.ts` to customize colors, fonts, and other design tokens:

```typescript
export const customTheme = {
  token: {
    colorPrimary: '#1890ff',
    colorSuccess: '#52c41a',
    // ... other tokens
  },
};
```

## 🔐 Authentication

The application includes a complete authentication system:

- **Login/Logout** - Form-based authentication with validation
- **Protected Routes** - Automatic redirection for unauthorized users
- **Role-Based Access** - Buyer, Seller, and Admin role support
- **Token Management** - Secure token storage in cookies with refresh capability
- **User Context** - Global user state management via React Context

### Authentication Flow

1. User logs in → API call to `/api/auth/login`
2. Backend returns access token and refresh token
3. Tokens stored in cookies
4. User data stored in localStorage
5. Protected routes check authentication status
6. API requests automatically include Bearer token

For more details, see [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md#authentication--authorization).

## 🎨 UI Components

### Portal Layouts
- **Buyer Portal** - Shopping interface with navbar
- **Seller Portal** - Dashboard layout for sellers
- **Admin Portal** - Dashboard layout for admins

### Page Components
- **Authentication Pages** - Login, Register, Forgot Password, Email Verified
- **Profile Page** - User profile management with avatar upload
- **Product Pages** - Product listing, detail, management
- **Cart & Checkout** - Shopping cart and checkout flow
- **Order Management** - Order tracking and management
- **Dashboard Pages** - Analytics and statistics for sellers/admins

### UI Component Library
Built with **shadcn/ui** components:
- Buttons, Inputs, Cards, Dialogs, Forms
- Tables, Tabs, Dropdowns, Modals
- And many more accessible components

For component usage, see [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md#components).

## 📡 API Integration

The application includes a configured HTTP client with:

- **Request/Response Interceptors** - Automatic token attachment and error handling
- **Error Handling** - Centralized error processing with toast notifications
- **TypeScript Support** - Fully typed API responses
- **File Upload Support** - Multipart form data for image uploads

### Making API Calls

```typescript
// Using the service layer
import { getProfile } from '@/lib/api/auth';
const user = await getProfile();

// Using React Query
import { useQuery } from '@tanstack/react-query';
const { data, isLoading, error } = useQuery({
  queryKey: ['user'],
  queryFn: getProfile,
});
```

### File Upload

```typescript
import { uploadFile } from '@/lib/api';
const url = await uploadFile(file);
// Returns: "/uploads/{guid}.jpg"
```

For detailed API documentation, see [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md#api-integration).

## 🎨 Styling System

### Tailwind CSS
- **Utility-First** - Rapid UI development with utility classes
- **Custom Configuration** - Tailored design tokens and colors
- **Responsive Design** - Mobile-first responsive utilities

### Component Styling
- **CSS Variables** - Theme colors defined in CSS variables
- **Component Variants** - Using class-variance-authority for component variants
- **shadcn/ui** - Pre-styled, accessible components

For styling details, see [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md#styling).

## 🔄 State Management

### Server State (TanStack Query)
- **Data Fetching** - Automatic caching and synchronization
- **Mutations** - Optimistic updates and error handling
- **Background Refetching** - Keep data fresh
- **Query Invalidation** - Automatic cache updates

### Client State (Context API)
- **Authentication** - User state, tokens, role
- **Global State** - Cross-component state sharing

For state management patterns, see [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md#state-management).

## 🚢 Deployment

### Build for Production
```bash
npm run build
```

The build files will be generated in the `dist/` directory.

### Deploy to Vercel
```bash
npx vercel --prod
```

### Deploy to Netlify
```bash
npm run build
npx netlify deploy --prod --dir=dist
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [React](https://reactjs.org/) - The library for web and native user interfaces
- [Ant Design](https://ant.design/) - The world's second most popular React UI framework
- [Vite](https://vitejs.dev/) - Next generation frontend tooling
- [TanStack Query](https://tanstack.com/query) - Powerful data synchronization for React

## 📞 Support

If you have any questions or need help, please:

1. Check the documentation:
   - [User Guide](./USER_GUIDE.md) - For end users
   - [Developer Guide](./DEVELOPER_GUIDE.md) - For developers
2. Review this README
3. Check existing issues
4. Create a new issue if needed

## 📚 Additional Resources

- **User Guide**: Complete guide for buyers, sellers, and admins
- **Developer Guide**: Technical documentation, API reference, and architecture details
- **Component Library**: shadcn/ui components documentation

---

Made with ❤️ using React, TypeScript & Ant Design