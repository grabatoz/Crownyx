import axios from 'axios';
import { API_URL } from '../config/api';
import { apiEndpoints } from '../config/api';
import toast from 'react-hot-toast';
import { mockApi } from './mockApi';

// Enable mock mode by default for demo (set VITE_USE_MOCK=false to disable)
// For Netlify deployment without backend, mock mode is enabled by default
// Mock mode is ON if: VITE_USE_MOCK is not explicitly 'false' OR VITE_API_URL is not set
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false' || !import.meta.env.VITE_API_URL;

if (USE_MOCK) {
  console.log('🎭 Mock API Mode: Active - All data resets on page refresh');
  console.log('📝 Demo Login: admin@crown-excel.com / password123');
}

// Create axios instance
const axiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add auth token
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    // Only set Authorization header if token exists and is not 'undefined' or 'null' string
    if (token && token !== 'undefined' && token !== 'null' && token.trim() !== '') {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
      toast.error('Session expired. Please login again.');
    } else if (error.response?.status >= 500) {
      toast.error('Server error. Please try again later.');
    } else if (error.response?.data?.message) {
      toast.error(error.response.data.message);
    } else {
      toast.error('An error occurred. Please try again.');
    }
    return Promise.reject(error);
  }
);

// Helper to extract path from URL
const getPath = (url) => {
  if (url.startsWith('http')) {
    // Full URL - extract path after /api/v1
    const match = url.match(/\/api\/v1(\/.*)$/);
    return match ? match[1] : url;
  }
  return url;
};

// Mock API wrapper
const createMockApi = () => {
  let mockCarouselSlides = [];
  let mockRetailPartners = [
    {
      id: 'mock-partner-amazon',
      name: 'Amazon',
      logoUrl: '',
      linkUrl: 'https://www.amazon.ae/stores/CROWNYX/page/D39BB82E-DD09-42C5-BB73-C9822545CE83?lp_asin=B0GZW6LXXC&ref_=ast_bln',
      backgroundColor: '#ffffff',
      logoFit: 'contain',
      displayOrder: 0,
      isActive: true,
    },
    {
      id: 'mock-partner-noon',
      name: 'Noon',
      logoUrl: '',
      linkUrl: 'https://www.noon.com/uae-en/~crownyx/',
      backgroundColor: '#fcec00',
      logoFit: 'cover',
      displayOrder: 1,
      isActive: true,
    },
    {
      id: 'mock-partner-microless',
      name: 'Microless',
      logoUrl: '',
      linkUrl: 'https://uae.microless.com/search/?query=CROWNYX',
      backgroundColor: '#ffffff',
      logoFit: 'contain',
      displayOrder: 2,
      isActive: true,
    },
  ];

  return {
    get: async (url, config) => {
      const path = getPath(url);

      try {
        // Carousel (CMS list)
        if (path === apiEndpoints.carousel.list) {
          return { data: [...mockCarouselSlides] };
        }

        // Products
        if (path === apiEndpoints.products.list) {
          return mockApi.getProducts();
        }
        if (path.startsWith('/products/') && !path.includes('/category/')) {
          const id = path.split('/products/')[1];
          return mockApi.getProduct(id);
        }
        
        // Categories
        if (path === apiEndpoints.categories.list) {
          return mockApi.getCategories();
        }
        if (path.startsWith('/categories/') && path !== apiEndpoints.categories.reorder) {
          const id = path.split('/categories/')[1];
          return mockApi.getCategory(id);
        }
        
        // Reviews
        if (path === apiEndpoints.reviews.list) {
          return mockApi.getReviews();
        }
        if (path === apiEndpoints.reviews.pending) {
          return mockApi.getPendingReviews();
        }
        
        // Media
        if (path === apiEndpoints.media.list) {
          return mockApi.getMedia();
        }
        
        // Settings
        if (path === apiEndpoints.settings.get) {
          return mockApi.getSettings();
        }
        
        // Translations
        if (path === apiEndpoints.translations.list) {
          return mockApi.getTranslations();
        }
        if (path === apiEndpoints.translations.export) {
          return mockApi.exportTranslations();
        }

        // Retail partners (Available At)
        if (path === apiEndpoints.retailPartners.list) {
          return { data: { data: [...mockRetailPartners] } };
        }

        // Sub-catalogue (mock returns empty when backend unavailable)
        if (path === apiEndpoints.subCatalogue.list) {
          return { data: { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } } };
        }

        // Dashboard stats (consolidated counts) - mock returns pass-through to real API when available
      } catch (error) {
        return Promise.reject(error);
      }
      
      return axiosInstance.get(url, config);
    },
    
    post: async (url, data, config) => {
      const path = getPath(url);
      
      try {
        // Auth endpoints
        if (path === apiEndpoints.auth.login) {
          return mockApi.login(data.email, data.password);
        }
        if (path === apiEndpoints.auth.logout) {
          return mockApi.logout();
        }
        if (path === apiEndpoints.auth.forgotPassword) {
          return mockApi.forgotPassword(data.email);
        }
        if (path === apiEndpoints.auth.resetPassword) {
          return mockApi.resetPassword(data.token, data.password);
        }
        
        // Products
        if (path === apiEndpoints.products.create) {
          return mockApi.createProduct(data);
        }
        if (path === apiEndpoints.products.bulkImport) {
          return { data: { created: 0, failed: 0, errors: [] } };
        }
        
        // Categories
        if (path === apiEndpoints.categories.create) {
          return mockApi.createCategory(data);
        }
        
        // Media upload
        if (path === apiEndpoints.media.upload) {
          return mockApi.uploadMedia(data);
        }

        if (path === apiEndpoints.catalogue.bulkImport) {
          return { data: { created: 0, failed: 0, errors: [] } };
        }

        if (path === apiEndpoints.subCatalogue.create) {
          return { data: { id: 'mock-sub-' + Date.now(), ...data, catalogue: { id: data.catalogueId, title: 'Catalogue' } } };
        }

        // Carousel create
        if (path === apiEndpoints.carousel.create) {
          const slide = {
            id: 'mock-slide-' + Date.now(),
            ...data,
            displayOrder: data.displayOrder ?? mockCarouselSlides.length,
            isActive: data.isActive ?? true,
          };
          mockCarouselSlides.push(slide);
          mockCarouselSlides.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
          return { data: slide };
        }
        if (path === apiEndpoints.carousel.bulkImport) {
          return { data: { created: 0, failed: 0, errors: [] } };
        }

        // Retail partner create
        if (path === apiEndpoints.retailPartners.create) {
          const partner = {
            id: 'mock-partner-' + Date.now(),
            backgroundColor: '#ffffff',
            logoFit: 'contain',
            isActive: true,
            ...data,
            displayOrder: data.displayOrder ?? mockRetailPartners.length,
          };
          mockRetailPartners.push(partner);
          return { data: partner };
        }

        // Translations
        if (path === apiEndpoints.translations.create) {
          return mockApi.createTranslation(data);
        }
        if (path === apiEndpoints.translations.import) {
          return mockApi.importTranslations(data);
        }
      } catch (error) {
        return Promise.reject(error);
      }
      
      return axiosInstance.post(url, data, config);
    },
    
    put: async (url, data, config) => {
      const path = getPath(url);
      
      try {
        // Products
        if (path.startsWith('/products/')) {
          const id = path.split('/products/')[1];
          return mockApi.updateProduct(id, data);
        }
        
        // Categories
        if (path.startsWith('/categories/') && path !== apiEndpoints.categories.reorder) {
          const id = path.split('/categories/')[1];
          return mockApi.updateCategory(id, data);
        }
        if (path === apiEndpoints.categories.reorder) {
          return mockApi.reorderCategories(data);
        }
        
        // Reviews
        if (path.includes('/reviews/') && path.includes('/approve')) {
          const id = path.split('/reviews/')[1].split('/approve')[0];
          return mockApi.approveReview(id);
        }
        if (path.includes('/reviews/') && path.includes('/reject')) {
          const id = path.split('/reviews/')[1].split('/reject')[0];
          return mockApi.rejectReview(id);
        }
        
        // Settings
        if (path === apiEndpoints.settings.update) {
          return mockApi.updateSettings(data);
        }
        
        // Translations
        if (path.startsWith('/translations/')) {
          const id = path.split('/translations/')[1];
          return mockApi.updateTranslation(id, data);
        }

        // Carousel update
        if (path.startsWith('/carousel/slides/') && !path.endsWith('/reorder')) {
          const id = path.replace('/carousel/slides/', '');
          const idx = mockCarouselSlides.findIndex((s) => s.id === id);
          if (idx >= 0) {
            mockCarouselSlides[idx] = { ...mockCarouselSlides[idx], ...data };
            return { data: mockCarouselSlides[idx] };
          }
        }

        // Retail partners reorder
        if (path === apiEndpoints.retailPartners.reorder) {
          const orderedIds = data?.orderedIds ?? [];
          mockRetailPartners = orderedIds
            .map((id, index) => {
              const partner = mockRetailPartners.find((p) => p.id === id);
              return partner ? { ...partner, displayOrder: index } : null;
            })
            .filter(Boolean);
          return { data: { data: [...mockRetailPartners] } };
        }
      } catch (error) {
        return Promise.reject(error);
      }

      return axiosInstance.put(url, data, config);
    },

    patch: async (url, data, config) => {
      const path = getPath(url);
      try {
        if (path.startsWith('/carousel/slides/') && !path.endsWith('/reorder')) {
          const id = path.replace('/carousel/slides/', '');
          const idx = mockCarouselSlides.findIndex((s) => s.id === id);
          if (idx >= 0) {
            mockCarouselSlides[idx] = { ...mockCarouselSlides[idx], ...data };
            return { data: mockCarouselSlides[idx] };
          }
        }
        if (path.startsWith('/sub-catalogue/')) {
          const id = path.replace('/sub-catalogue/', '');
          return { data: { id, ...data } };
        }
        if (path.startsWith('/retail-partners/')) {
          const id = path.replace('/retail-partners/', '');
          const idx = mockRetailPartners.findIndex((p) => p.id === id);
          if (idx >= 0) {
            mockRetailPartners[idx] = { ...mockRetailPartners[idx], ...data };
            return { data: mockRetailPartners[idx] };
          }
        }
      } catch (error) {
        return Promise.reject(error);
      }
      return axiosInstance.patch(url, data, config);
    },
    
    delete: async (url, config) => {
      const path = getPath(url);
      
      try {
        // Products
        if (path.startsWith('/products/')) {
          const id = path.split('/products/')[1];
          return mockApi.deleteProduct(id);
        }
        
        // Categories
        if (path.startsWith('/categories/')) {
          const id = path.split('/categories/')[1];
          return mockApi.deleteCategory(id);
        }
        
        // Reviews
        if (path.startsWith('/reviews/')) {
          const id = path.split('/reviews/')[1];
          return mockApi.deleteReview(id);
        }
        
        // Media
        if (path.startsWith('/media/')) {
          const suffix = path.replace('/media/', '');
          if (suffix.startsWith('by-url')) {
            return { data: { message: 'Media deleted successfully' } };
          }
          return mockApi.deleteMedia(suffix);
        }

        // Carousel delete
        if (path.startsWith('/carousel/slides/')) {
          const id = path.replace('/carousel/slides/', '');
          mockCarouselSlides = mockCarouselSlides.filter((s) => s.id !== id);
          return { data: { message: 'Carousel slide deleted' } };
        }

        if (path.startsWith('/sub-catalogue/')) {
          return { data: { message: 'Sub catalogue item deleted' } };
        }

        if (path.startsWith('/retail-partners/')) {
          const id = path.replace('/retail-partners/', '');
          mockRetailPartners = mockRetailPartners.filter((p) => p.id !== id);
          return { data: { message: 'Retail partner deleted' } };
        }
      } catch (error) {
        return Promise.reject(error);
      }

      return axiosInstance.delete(url, config);
    },
  };
};

// Export the appropriate API instance
const api = USE_MOCK ? createMockApi() : axiosInstance;

export default api;
