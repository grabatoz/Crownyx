// Mock API Service - Resets on page refresh
// All data is stored in memory and will reset when the page is reloaded

// Initial mock data
const getInitialData = () => ({
  categories: [
    {
      id: '1',
      name: 'Electronics',
      nameAr: 'إلكترونيات',
      slug: 'electronics',
      description: 'Electronic devices and gadgets',
      descriptionAr: 'الأجهزة الإلكترونية والأدوات',
      image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400',
      displayOrder: 1,
      isActive: true,
      icon: '💻',
      colorGradient: 'from-blue-500 to-purple-600',
    },
    {
      id: '2',
      name: 'Home & Kitchen',
      nameAr: 'المنزل والمطبخ',
      slug: 'home-kitchen',
      description: 'Home and kitchen essentials',
      descriptionAr: 'أساسيات المنزل والمطبخ',
      image: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=400',
      displayOrder: 2,
      isActive: true,
      icon: '🏠',
      colorGradient: 'from-green-500 to-teal-600',
    },
    {
      id: '3',
      name: 'Fashion',
      nameAr: 'أزياء',
      slug: 'fashion',
      description: 'Clothing and accessories',
      descriptionAr: 'الملابس والإكسسوارات',
      image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400',
      displayOrder: 3,
      isActive: true,
      icon: '👕',
      colorGradient: 'from-pink-500 to-red-600',
    },
  ],
  products: [
    {
      id: '1',
      name: 'Wireless Bluetooth Headphones',
      nameAr: 'سماعات لاسلكية بلوتوث',
      sku: 'WH-001',
      price: 99.99,
      discount: 10,
      brand: 'TechSound',
      tagline: 'Premium audio experience',
      taglineAr: 'تجربة صوتية متميزة',
      description: 'High-quality wireless headphones with noise cancellation',
      descriptionAr: 'سماعات لاسلكية عالية الجودة مع إلغاء الضوضاء',
      detailedDescription: '<p>Experience premium audio quality with our wireless Bluetooth headphones. Features include active noise cancellation, 30-hour battery life, and comfortable over-ear design.</p>',
      categoryId: '1',
      category: { id: '1', name: 'Electronics' },
      status: 'PUBLISHED',
      images: [
        { url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400', order: 0, isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=400', order: 1, isPrimary: false },
      ],
      specifications: [
        { label: 'Battery Life', value: '30 hours' },
        { label: 'Connectivity', value: 'Bluetooth 5.0' },
        { label: 'Weight', value: '250g' },
      ],
      features: [
        { title: 'Noise Cancellation', description: 'Active noise cancellation technology', icon: '🔇' },
        { title: 'Long Battery', description: '30 hours of playback time', icon: '🔋' },
      ],
      featureDetails: [],
    },
    {
      id: '2',
      name: 'Smart Coffee Maker',
      nameAr: 'صانع قهوة ذكي',
      sku: 'SCM-002',
      price: 149.99,
      discount: 0,
      brand: 'BrewTech',
      tagline: 'Start your day right',
      taglineAr: 'ابدأ يومك بشكل صحيح',
      description: 'Programmable coffee maker with app control',
      descriptionAr: 'صانع قهوة قابل للبرمجة مع تحكم عبر التطبيق',
      detailedDescription: '<p>Wake up to the perfect cup of coffee. This smart coffee maker can be programmed via mobile app, features multiple brew strengths, and keeps coffee warm for hours.</p>',
      categoryId: '2',
      category: { id: '2', name: 'Home & Kitchen' },
      status: 'PUBLISHED',
      images: [
        { url: 'https://images.unsplash.com/photo-1517487881594-2787fef5ebf7?w=400', order: 0, isPrimary: true },
      ],
      specifications: [
        { label: 'Capacity', value: '12 cups' },
        { label: 'Programmable', value: 'Yes' },
        { label: 'Warranty', value: '2 years' },
      ],
      features: [
        { title: 'App Control', description: 'Control via smartphone app', icon: '📱' },
        { title: 'Auto Shut-off', description: 'Automatic shut-off after brewing', icon: '⏰' },
      ],
      featureDetails: [],
    },
    {
      id: '3',
      name: 'Classic Leather Jacket',
      nameAr: 'سترة جلدية كلاسيكية',
      sku: 'CLJ-003',
      price: 299.99,
      discount: 15,
      brand: 'StyleCo',
      tagline: 'Timeless elegance',
      taglineAr: 'أناقة خالدة',
      description: 'Premium leather jacket with classic design',
      descriptionAr: 'سترة جلدية عالية الجودة بتصميم كلاسيكي',
      detailedDescription: '<p>Made from genuine leather, this classic jacket combines style and durability. Perfect for any season, featuring a timeless design that never goes out of style.</p>',
      categoryId: '3',
      category: { id: '3', name: 'Fashion' },
      status: 'DRAFT',
      images: [
        { url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400', order: 0, isPrimary: true },
      ],
      specifications: [
        { label: 'Material', value: '100% Genuine Leather' },
        { label: 'Sizes', value: 'S, M, L, XL' },
        { label: 'Color', value: 'Black' },
      ],
      features: [],
      featureDetails: [],
    },
  ],
  reviews: [
    {
      id: '1',
      productId: '1',
      product: { id: '1', name: 'Wireless Bluetooth Headphones' },
      customerName: 'John Doe',
      rating: 5,
      title: 'Excellent sound quality',
      comment: 'These headphones are amazing! The sound quality is outstanding and the noise cancellation works perfectly.',
      status: 'APPROVED',
      date: new Date('2024-01-15').toISOString(),
    },
    {
      id: '2',
      productId: '1',
      product: { id: '1', name: 'Wireless Bluetooth Headphones' },
      customerName: 'Jane Smith',
      rating: 4,
      title: 'Great value for money',
      comment: 'Good headphones at a reasonable price. Battery life is impressive.',
      status: 'PENDING',
      date: new Date('2024-01-20').toISOString(),
    },
    {
      id: '3',
      productId: '2',
      product: { id: '2', name: 'Smart Coffee Maker' },
      customerName: 'Mike Johnson',
      rating: 5,
      title: 'Best coffee maker ever!',
      comment: 'Love the app control feature. Makes my morning routine so much easier.',
      status: 'APPROVED',
      date: new Date('2024-01-18').toISOString(),
    },
  ],
  media: [
    {
      id: '1',
      filename: 'headphones.jpg',
      url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
      mimeType: 'image/jpeg',
      size: 245760,
      uploadedAt: new Date('2024-01-10').toISOString(),
    },
    {
      id: '2',
      filename: 'coffee-maker.jpg',
      url: 'https://images.unsplash.com/photo-1517487881594-2787fef5ebf7?w=400',
      mimeType: 'image/jpeg',
      size: 189440,
      uploadedAt: new Date('2024-01-12').toISOString(),
    },
    {
      id: '3',
      filename: 'jacket.jpg',
      url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400',
      mimeType: 'image/jpeg',
      size: 312320,
      uploadedAt: new Date('2024-01-14').toISOString(),
    },
  ],
  featured: {
    productId: '1',
    heroImages: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=1200',
    ],
    ctaButtonText: 'Shop Now',
    ctaButtonTextAr: 'تسوق الآن',
    ctaButtonLink: '/products/1',
    isActive: true,
  },
  settings: {
    siteName: 'Crown Excel Trading',
    siteNameAr: 'تاجر التاج الملكي',
    siteDescription: 'Premium products for your lifestyle',
    siteDescriptionAr: 'منتجات متميزة لنمط حياتك',
    contactEmail: 'info@crown-excel.com',
    contactPhone: '+971 4 123 4567',
    address: 'Dubai, UAE',
    addressAr: 'دبي، الإمارات العربية المتحدة',
    socialMedia: {
      facebook: 'https://facebook.com/crown-excel',
      twitter: 'https://twitter.com/crown-excel',
      instagram: 'https://instagram.com/crown-excel',
    },
  },
  translations: [
    {
      id: '1',
      key: 'welcome',
      en: 'Welcome',
      ar: 'مرحبا',
    },
    {
      id: '2',
      key: 'products',
      en: 'Products',
      ar: 'المنتجات',
    },
    {
      id: '3',
      key: 'add_to_cart',
      en: 'Add to Cart',
      ar: 'أضف إلى السلة',
    },
  ],
});

// In-memory data storage (resets on page refresh)
let mockData = getInitialData();

// Helper to simulate network delay
const delay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to generate new ID
const generateId = () => Date.now().toString(36) + Math.random().toString(36).substr(2);

// Mock API implementation
export const mockApi = {
  // Auth endpoints
  async login(email, password) {
    await delay();
    if (email === 'admin@crown-excel.com' && password === 'password123') {
      return {
        data: {
          accessToken: 'mock-jwt-token-' + Date.now(),
          user: {
            id: '1',
            email: 'admin@crown-excel.com',
            name: 'Admin User',
            role: 'ADMIN',
          },
        },
      };
    }
    const error = new Error('Invalid credentials');
    error.response = { status: 401, data: { message: 'Invalid credentials' } };
    throw error;
  },

  async logout() {
    await delay();
    return { data: { message: 'Logged out successfully' } };
  },

  async forgotPassword(email) {
    await delay();
    return { data: { message: 'Password reset email sent' } };
  },

  // Products endpoints
  async getProducts() {
    await delay();
    return { data: mockData.products };
  },

  async getProduct(id) {
    await delay();
    const product = mockData.products.find(p => p.id === id);
    if (!product) {
      const error = new Error('Product not found');
      error.response = { status: 404, data: { message: 'Product not found' } };
      throw error;
    }
    return { data: product };
  },

  async createProduct(productData) {
    await delay();
    const newProduct = {
      id: generateId(),
      ...productData,
      category: mockData.categories.find(c => c.id === productData.categoryId),
      createdAt: new Date().toISOString(),
    };
    mockData.products.push(newProduct);
    return { data: newProduct };
  },

  async updateProduct(id, productData) {
    await delay();
    const index = mockData.products.findIndex(p => p.id === id);
    if (index === -1) {
      const error = new Error('Product not found');
      error.response = { status: 404, data: { message: 'Product not found' } };
      throw error;
    }
    
    mockData.products[index] = {
      ...mockData.products[index],
      ...productData,
      category: mockData.categories.find(c => c.id === productData.categoryId) || mockData.products[index].category,
      updatedAt: new Date().toISOString(),
    };
    return { data: mockData.products[index] };
  },

  async deleteProduct(id) {
    await delay();
    const index = mockData.products.findIndex(p => p.id === id);
    if (index === -1) {
      const error = new Error('Product not found');
      error.response = { status: 404, data: { message: 'Product not found' } };
      throw error;
    }
    mockData.products.splice(index, 1);
    return { data: { message: 'Product deleted successfully' } };
  },

  // Categories endpoints
  async getCategories() {
    await delay();
    return { data: mockData.categories };
  },

  async getCategory(id) {
    await delay();
    const category = mockData.categories.find(c => c.id === id);
    if (!category) {
      const error = new Error('Category not found');
      error.response = { status: 404, data: { message: 'Category not found' } };
      throw error;
    }
    return { data: category };
  },

  async createCategory(categoryData) {
    await delay();
    const newCategory = {
      id: generateId(),
      ...categoryData,
      createdAt: new Date().toISOString(),
    };
    mockData.categories.push(newCategory);
    return { data: newCategory };
  },

  async updateCategory(id, categoryData) {
    await delay();
    const index = mockData.categories.findIndex(c => c.id === id);
    if (index === -1) {
      const error = new Error('Category not found');
      error.response = { status: 404, data: { message: 'Category not found' } };
      throw error;
    }
    
    mockData.categories[index] = {
      ...mockData.categories[index],
      ...categoryData,
      updatedAt: new Date().toISOString(),
    };
    return { data: mockData.categories[index] };
  },

  async deleteCategory(id) {
    await delay();
    const index = mockData.categories.findIndex(c => c.id === id);
    if (index === -1) {
      const error = new Error('Category not found');
      error.response = { status: 404, data: { message: 'Category not found' } };
      throw error;
    }
    mockData.categories.splice(index, 1);
    return { data: { message: 'Category deleted successfully' } };
  },

  async reorderCategories(orderData) {
    await delay();
    const { order } = orderData;
    const sortedCategories = order.map((id, index) => {
      const category = mockData.categories.find(c => c.id === id);
      return { ...category, displayOrder: index + 1 };
    });
    mockData.categories = sortedCategories;
    return { data: { message: 'Categories reordered successfully' } };
  },

  // Reviews endpoints
  async getReviews() {
    await delay();
    return { data: mockData.reviews };
  },

  async getPendingReviews() {
    await delay();
    return { data: mockData.reviews.filter(r => r.status === 'PENDING') };
  },

  async approveReview(id) {
    await delay();
    const review = mockData.reviews.find(r => r.id === id);
    if (!review) {
      const error = new Error('Review not found');
      error.response = { status: 404, data: { message: 'Review not found' } };
      throw error;
    }
    review.status = 'APPROVED';
    return { data: review };
  },

  async rejectReview(id) {
    await delay();
    const review = mockData.reviews.find(r => r.id === id);
    if (!review) {
      const error = new Error('Review not found');
      error.response = { status: 404, data: { message: 'Review not found' } };
      throw error;
    }
    review.status = 'REJECTED';
    return { data: review };
  },

  async deleteReview(id) {
    await delay();
    const index = mockData.reviews.findIndex(r => r.id === id);
    if (index === -1) {
      const error = new Error('Review not found');
      error.response = { status: 404, data: { message: 'Review not found' } };
      throw error;
    }
    mockData.reviews.splice(index, 1);
    return { data: { message: 'Review deleted successfully' } };
  },

  // Media endpoints
  async getMedia() {
    await delay();
    return { data: mockData.media };
  },

  async uploadMedia(formData) {
    await delay(500); // Simulate upload delay
    const files = formData.getAll('files');
    const newMedia = files.map((file, index) => ({
      id: generateId(),
      filename: file.name,
      url: URL.createObjectURL(file),
      mimeType: file.type,
      size: file.size,
      uploadedAt: new Date().toISOString(),
    }));
    mockData.media.push(...newMedia);
    return { data: newMedia };
  },

  async deleteMedia(id) {
    await delay();
    const index = mockData.media.findIndex(m => m.id === id);
    if (index === -1) {
      const error = new Error('Media not found');
      error.response = { status: 404, data: { message: 'Media not found' } };
      throw error;
    }
    mockData.media.splice(index, 1);
    return { data: { message: 'Media deleted successfully' } };
  },

  // Featured endpoints
  async getFeatured() {
    await delay();
    return { data: mockData.featured };
  },

  async updateFeatured(featuredData) {
    await delay();
    mockData.featured = { ...mockData.featured, ...featuredData };
    return { data: mockData.featured };
  },

  // Settings endpoints
  async getSettings() {
    await delay();
    return { data: mockData.settings };
  },

  async updateSettings(settingsData) {
    await delay();
    mockData.settings = { ...mockData.settings, ...settingsData };
    return { data: mockData.settings };
  },

  // Translations endpoints
  async getTranslations() {
    await delay();
    return { data: mockData.translations };
  },

  async createTranslation(translationData) {
    await delay();
    const newTranslation = {
      id: generateId(),
      ...translationData,
      createdAt: new Date().toISOString(),
    };
    mockData.translations.push(newTranslation);
    return { data: newTranslation };
  },

  async updateTranslation(id, translationData) {
    await delay();
    const index = mockData.translations.findIndex(t => t.id === id);
    if (index === -1) {
      const error = new Error('Translation not found');
      error.response = { status: 404, data: { message: 'Translation not found' } };
      throw error;
    }
    
    mockData.translations[index] = {
      ...mockData.translations[index],
      ...translationData,
      updatedAt: new Date().toISOString(),
    };
    return { data: mockData.translations[index] };
  },

  async exportTranslations() {
    await delay();
    return { data: mockData.translations };
  },

  async importTranslations(translations) {
    await delay();
    mockData.translations = translations;
    return { data: { message: 'Translations imported successfully' } };
  },
};
