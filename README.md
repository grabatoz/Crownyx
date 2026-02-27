# Crown Excel Trading CMS

A comprehensive Content Management System for Crown Excel Trading LLC e-commerce website.

## Features

- **Product Management**: Full CRUD operations with rich text editor, image upload, specifications, features, and reviews
- **Category Management**: Organize products with drag & drop reordering
- **Featured Products**: Manage hero section carousel
- **Reviews Moderation**: Approve/reject customer reviews
- **Media Library**: Upload and manage images
- **Translations**: i18n support for English and Arabic
- **Site Settings**: Configure site-wide settings
- **Dark Mode**: Toggle between light and dark themes
- **RTL Support**: Right-to-left layout for Arabic content

## Tech Stack

- **Frontend**: React 18, Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **Forms**: React Hook Form with Yup validation
- **Rich Text**: TipTap
- **HTTP Client**: Axios
- **Notifications**: React Hot Toast
- **Icons**: Lucide React

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure API endpoint:
   - Update `.env` file with your backend API URL:
   ```
   VITE_API_URL=http://localhost:3000/api/v1
   ```
   - (Optional) For GA4 analytics in the admin dashboard: create a Looker Studio report for property `G-MYF9RC4WYN`, publish it, copy the embed URL, and add:
   ```
   VITE_GA4_LOOKER_EMBED_URL=https://lookerstudio.google.com/embed/reporting/...
   ```

3. Start development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
```

## Project Structure

```
src/
├── components/
│   ├── common/          # Reusable UI components
│   ├── layout/          # Layout components (Sidebar, Header)
│   └── products/        # Product-specific components
├── context/             # React Context providers
├── pages/               # Page components
├── config/              # Configuration files
└── utils/               # Utility functions
```

## API Integration

The CMS expects a NestJS backend with the following endpoints:

- `/api/v1/auth/*` - Authentication
- `/api/v1/products/*` - Products management
- `/api/v1/categories/*` - Categories management
- `/api/v1/featured/*` - Featured products
- `/api/v1/reviews/*` - Reviews management
- `/api/v1/media/*` - Media library
- `/api/v1/translations/*` - Translations
- `/api/v1/settings/*` - Site settings

## Authentication

The CMS uses JWT tokens stored in localStorage. Make sure your backend:
- Returns `{ user, token }` on successful login
- Includes `Authorization: Bearer <token>` header for authenticated requests
- Returns 401 status for unauthorized requests (auto-redirects to login)

## Environment Variables

- `VITE_API_URL`: Backend API base URL (default: `http://localhost:3000/api/v1`)
- `VITE_USE_MOCK`: Enable/disable mock API mode (default: `true`)

### Mock Mode (Demo)

The CMS includes a built-in mock API mode that works without a backend server. This is perfect for:
- Demo purposes
- UI development
- Netlify deployment without backend
- Testing the interface

**Mock mode is enabled by default.** To disable it, set `VITE_USE_MOCK=false` in your `.env` file.

**Demo Login Credentials:**
- Email: `admin@crown-excel.com`
- Password: `password123`

> **Note:** In mock mode, all data is stored in memory and will reset when the page is refreshed.

## Netlify Deployment

This CMS is ready to deploy on Netlify with mock mode enabled:

1. **Connect your repository** to Netlify
2. **Build settings** (auto-detected from `netlify.toml`):
   - Build command: `npm run build`
   - Publish directory: `dist`
3. **No environment variables needed** - Mock mode is enabled by default
4. **Deploy!** The CMS will work immediately with demo data

The mock API provides full functionality for:
- Product management
- Category management
- Reviews moderation
- Media library
- Settings
- Translations
- Featured products

All data resets on page refresh (in-memory storage).

## License

Private - Crown Excel Trading LLC
