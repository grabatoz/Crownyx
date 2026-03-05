import { useState, useEffect, useRef } from 'react';
import { Upload, Loader2, Image, Menu, Star, Plus, Trash2, FileText, Store } from '../icons';
import crownyxIcon from '../assets/crownyx.svg';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { Textarea } from '../components/common/Textarea';
import api from '../utils/api';
import { apiEndpoints, API_URL } from '../config/api';
import toast from 'react-hot-toast';
import { deleteMediaOnRemove } from '../utils/mediaUtils';

const getMediaFullUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  try {
    const base = API_URL || '';
    const origin = base ? new URL(base).origin : (typeof globalThis !== 'undefined' && globalThis.location ? globalThis.location.origin : '');
    return `${origin}${path}`;
  } catch {
    return path;
  }
};

const NAVBAR_TYPES = [
  { value: 'image', label: 'Image' },
  { value: 'solid', label: 'Solid color' },
  { value: 'gradient', label: 'Gradient' },
];

const ICON_OPTIONS = [
  { value: 'zap', label: 'Lightning (Zap)' },
  { value: 'sparkles', label: 'Sparkles' },
  { value: 'shield', label: 'Shield' },
  { value: 'globe', label: 'Globe' },
  { value: 'award', label: 'Award' },
  { value: 'headphones', label: 'Headphones' },
  { value: 'truck', label: 'Truck' },
  { value: 'lock', label: 'Lock' },
];

const DAYS_OF_WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const defaultStore = () => ({
  brandName: '',
  locationName: '',
  address: '',
  directionsLink: '',
  phone: '',
  workingHours: {
    monday: '10:00 AM - 10:00 PM',
    tuesday: '10:00 AM - 10:00 PM',
    wednesday: '10:00 AM - 10:00 PM',
    thursday: '10:00 AM - 10:00 PM',
    friday: '10:00 AM - 11:00 PM',
    saturday: '10:00 AM - 11:00 PM',
    sunday: '10:00 AM - 10:00 PM',
  },
});

const defaultWhyChooseFeatures = () => [
  { icon: 'zap', title: 'Advanced Technology', description: 'Cutting-edge innovation for superior performance.' },
  { icon: 'sparkles', title: 'Premium Quality', description: 'Built with the finest materials and craftsmanship.' },
  { icon: 'shield', title: 'Expert Support', description: '24/7 dedicated customer service and technical assistance.' },
  { icon: 'globe', title: 'Global Warranty', description: 'Comprehensive warranty coverage worldwide.' },
];

export const Branding = () => {
  const [activeTab, setActiveTab] = useState('logo');
  const [selectedStoreIndex, setSelectedStoreIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingNavbar, setUploadingNavbar] = useState(false);
  const [uploadingBrochure, setUploadingBrochure] = useState(false);
  const logoInputRef = useRef(null);
  const navbarImageInputRef = useRef(null);
  const brochureInputRef = useRef(null);

  const [formData, setFormData] = useState({
    logo: '',
    navbarBackgroundType: 'solid',
    navbarBackgroundImage: '',
    navbarBackgroundSolid: '#ffffff',
    navbarBackgroundGradient: 'linear-gradient(90deg, #ffffff 0%, #f3f4f6 100%)',
    navbarIconColor: '#1f2937',
    whyChooseTitle: 'Why Choose Our Products',
    whyChooseSubtitle: 'Discover what makes our products stand out from the competition.',
    whyChooseTitleAr: '',
    whyChooseSubtitleAr: '',
    whyChooseFeatures: defaultWhyChooseFeatures(),
    stores: [],
    brochure: '',
    contactAddress: '',
    contactPhone: '',
    contactEmail: '',
    socialFacebook: '',
    socialLinkedin: '',
    socialTwitter: '',
  });

  useEffect(() => {
    fetchBranding();
  }, []);

  const fetchBranding = async () => {
    try {
      setLoading(true);
      const response = await api.get(apiEndpoints.settings.branding);
      const data = response.data || {};
      const features = data.whyChooseFeatures?.length ? data.whyChooseFeatures : defaultWhyChooseFeatures();
      setFormData((prev) => ({
        ...prev,
        logo: data.logo ?? '',
        navbarBackgroundType: data.navbarBackgroundType ?? 'solid',
        navbarBackgroundImage: data.navbarBackgroundImage ?? '',
        navbarBackgroundSolid: data.navbarBackgroundSolid ?? '#ffffff',
        navbarBackgroundGradient: data.navbarBackgroundGradient ?? 'linear-gradient(90deg, #ffffff 0%, #f3f4f6 100%)',
        navbarIconColor: data.navbarIconColor ?? '#1f2937',
        whyChooseTitle: data.whyChooseTitle ?? 'Why Choose Our Products',
        whyChooseSubtitle: data.whyChooseSubtitle ?? 'Discover what makes our products stand out from the competition.',
        whyChooseTitleAr: data.whyChooseTitleAr ?? '',
        whyChooseSubtitleAr: data.whyChooseSubtitleAr ?? '',
        whyChooseFeatures: features.length >= 4 ? features : [...features, ...defaultWhyChooseFeatures().slice(features.length, 4)],
        stores: Array.isArray(data.stores) && data.stores.length > 0
          ? data.stores.map((s) => ({
              ...defaultStore(),
              ...s,
              workingHours: { ...defaultStore().workingHours, ...(s.workingHours || {}) },
            }))
          : [],
        brochure: data.brochure ?? '',
        contactAddress: data.contactAddress ?? data.address ?? '',
        contactPhone: data.contactPhone ?? '',
        contactEmail: data.contactEmail ?? '',
        socialFacebook: data.socialMedia?.facebook ?? data.socialFacebook ?? '',
        socialLinkedin: data.socialMedia?.linkedin ?? data.socialLinkedin ?? '',
        socialTwitter: data.socialMedia?.twitter ?? data.socialTwitter ?? '',
      }));
    } catch (error) {
      console.error('Error fetching branding:', error);
      if (error.response?.status !== 404) {
        toast.error('Failed to load site settings');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const valid = file.type.startsWith('image/') || file.name.toLowerCase().endsWith('.svg');
    if (!valid) {
      toast.error('Please select a PNG, SVG, or GIF file');
      return;
    }

    try {
      setUploadingLogo(true);
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post(apiEndpoints.media.upload, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url ?? res.data?.mediaUrl ?? '';
      const fullUrl = getMediaFullUrl(url);
      setFormData((prev) => ({ ...prev, logo: fullUrl }));
      toast.success('Logo uploaded');
    } catch (error) {
      console.error('Logo upload error:', error);
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleBrochureUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      toast.error('Please select a PDF file');
      return;
    }

    try {
      setUploadingBrochure(true);
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post(apiEndpoints.media.upload, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url ?? res.data?.mediaUrl ?? '';
      const fullUrl = getMediaFullUrl(url);
      setFormData((prev) => ({ ...prev, brochure: fullUrl }));
      toast.success('Brochure uploaded');
    } catch (error) {
      console.error('Brochure upload error:', error);
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingBrochure(false);
    }
  };

  const handleNavbarImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    try {
      setUploadingNavbar(true);
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post(apiEndpoints.media.upload, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url ?? res.data?.mediaUrl ?? '';
      const fullUrl = getMediaFullUrl(url);
      setFormData((prev) => ({ ...prev, navbarBackgroundImage: fullUrl }));
      toast.success('Navbar image uploaded');
    } catch (error) {
      console.error('Navbar image upload error:', error);
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingNavbar(false);
    }
  };

  const addStore = () => {
    setFormData((prev) => {
      const nextStores = [...(prev.stores || []), defaultStore()];
      return { ...prev, stores: nextStores };
    });
    setSelectedStoreIndex((formData.stores || []).length);
  };

  const removeStore = (index) => {
    setFormData((prev) => {
      const next = (prev.stores || []).filter((_, i) => i !== index);
      return { ...prev, stores: next };
    });
    setSelectedStoreIndex((i) => {
      if (i === index) return Math.max(0, index - 1);
      return i > index ? i - 1 : i;
    });
  };

  const setStore = (index, field, value) => {
    setFormData((prev) => {
      const next = [...(prev.stores || [])];
      if (!next[index]) next[index] = defaultStore();
      next[index] = { ...next[index], [field]: value };
      return { ...prev, stores: next };
    });
  };

  const setStoreWorkingHours = (storeIndex, day, value) => {
    setFormData((prev) => {
      const next = [...(prev.stores || [])];
      if (!next[storeIndex]) next[storeIndex] = defaultStore();
      next[storeIndex] = {
        ...next[storeIndex],
        workingHours: { ...(next[storeIndex].workingHours || {}), [day]: value },
      };
      return { ...prev, stores: next };
    });
  };

  const setWhyChooseFeature = (index, field, value) => {
    setFormData((prev) => {
      const next = [...prev.whyChooseFeatures];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, whyChooseFeatures: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        logo: formData.logo || null,
        navbarBackgroundType: formData.navbarBackgroundType,
        navbarBackgroundImage: formData.navbarBackgroundType === 'image' ? (formData.navbarBackgroundImage || null) : null,
        navbarBackgroundSolid: formData.navbarBackgroundType === 'solid' ? (formData.navbarBackgroundSolid || null) : null,
        navbarBackgroundGradient: formData.navbarBackgroundType === 'gradient' ? (formData.navbarBackgroundGradient || null) : null,
        navbarIconColor: formData.navbarIconColor || null,
        whyChooseTitle: formData.whyChooseTitle || null,
        whyChooseSubtitle: formData.whyChooseSubtitle || null,
        whyChooseTitleAr: formData.whyChooseTitleAr || null,
        whyChooseSubtitleAr: formData.whyChooseSubtitleAr || null,
        whyChooseFeatures: formData.whyChooseFeatures || null,
        stores: formData.stores || null,
        brochure: formData.brochure || null,
        contactAddress: formData.contactAddress || null,
        contactPhone: formData.contactPhone || null,
        contactEmail: formData.contactEmail || null,
        socialMedia: {
          facebook: formData.socialFacebook || null,
          linkedin: formData.socialLinkedin || null,
          twitter: formData.socialTwitter || null,
        },
      };
      await api.patch(apiEndpoints.settings.branding, payload);
      toast.success('Site settings saved');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error(error.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const navbarPreviewStyle = () => {
    if (formData.navbarBackgroundType === 'image' && formData.navbarBackgroundImage) {
      return { backgroundImage: `url(${getMediaFullUrl(formData.navbarBackgroundImage)})`, backgroundSize: 'cover' };
    }
    if (formData.navbarBackgroundType === 'solid') {
      return { backgroundColor: formData.navbarBackgroundSolid };
    }
    if (formData.navbarBackgroundType === 'gradient') {
      return { background: formData.navbarBackgroundGradient };
    }
    return { backgroundColor: '#f3f4f6' };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-10 h-10 text-primary-500 animate-spin" />
      </div>
    );
  }

  const tabs = [
    { id: 'logo', label: 'Logo & identity', icon: Image },
    { id: 'navbar', label: 'Navbar', icon: Menu },
    { id: 'whyChoose', label: 'Why Choose', icon: Star },
    { id: 'store', label: 'Store', icon: Store },
    { id: 'brochure', label: 'Brochure', icon: FileText },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 sm:text-3xl">Site Settings</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Logo, navbar appearance, and landing page content.
        </p>
      </div>

      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-1" aria-label="Site settings tabs">
          {tabs.map(({ id, label, icon: Icon, customIcon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
                activeTab === id
                  ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              {customIcon ? (
                <img src={customIcon} alt="" className="w-4 h-4 object-contain" />
              ) : (
                <Icon className="w-4 h-4" />
              )}
              {label}
            </button>
          ))}
        </nav>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ——— 1. Logo & identity ——— */}
        {activeTab === 'logo' && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Logo & identity</h2>
          </div>
          <Card className="p-6">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Landing page header logo. PNG, SVG, or GIF.
            </p>
            <div className="flex flex-wrap items-start gap-6">
              <div className="flex flex-col gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept=".png,.svg,.gif,image/png,image/svg+xml,image/gif"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={uploadingLogo}
                >
                  {uploadingLogo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {uploadingLogo ? 'Uploading…' : 'Upload logo'}
                </Button>
                <Input
                  label="Or paste logo URL"
                  value={formData.logo}
                  onChange={(e) => setFormData((prev) => ({ ...prev, logo: e.target.value }))}
                  placeholder="https://… or /uploads/logo.png"
                />
              </div>
              {formData.logo && (
                <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800/50">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Preview</p>
                  <div className="h-14 flex items-center justify-center bg-white dark:bg-gray-800 rounded px-4">
                    <img
                      src={getMediaFullUrl(formData.logo)}
                      alt="Logo"
                      className="max-h-12 w-auto max-w-[200px] object-contain"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-2 text-red-600"
                    onClick={async () => {
                      await deleteMediaOnRemove(formData.logo);
                      setFormData((prev) => ({ ...prev, logo: '' }));
                    }}
                  >
                    Remove logo
                  </Button>
                </div>
              )}
            </div>

            <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700 space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Contact details</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Shown in the footer and contact sections of the landing page.
              </p>
              <Input
                label="Address / Location"
                value={formData.contactAddress || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, contactAddress: e.target.value }))}
                placeholder="e.g. Dubai, UAE"
              />
              <Input
                label="Phone"
                value={formData.contactPhone || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, contactPhone: e.target.value }))}
                placeholder="e.g. +971 XX XXX XXXX"
              />
              <Input
                label="Email"
                type="email"
                value={formData.contactEmail || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, contactEmail: e.target.value }))}
                placeholder="e.g. info@crown-excel.ae"
              />
            </div>

            <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700 space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Social links</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                URLs for social media icons in the footer.
              </p>
              <Input
                label="Facebook"
                value={formData.socialFacebook || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, socialFacebook: e.target.value }))}
                placeholder="https://facebook.com/..."
              />
              <Input
                label="LinkedIn"
                value={formData.socialLinkedin || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, socialLinkedin: e.target.value }))}
                placeholder="https://linkedin.com/..."
              />
              <Input
                label="Twitter / X"
                value={formData.socialTwitter || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, socialTwitter: e.target.value }))}
                placeholder="https://twitter.com/..."
              />
            </div>
          </Card>
        </section>
        )}

        {/* ——— 2. Navbar ——— */}
        {activeTab === 'navbar' && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Navbar</h2>
          </div>
          <Card className="p-6 space-y-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Background and icon/link color for the landing page navbar.
            </p>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Background</label>
              <div className="flex flex-wrap gap-4">
                {NAVBAR_TYPES.map(({ value, label }) => (
                  <label key={value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="navbarType"
                      value={value}
                      checked={formData.navbarBackgroundType === value}
                      onChange={() => setFormData((prev) => ({ ...prev, navbarBackgroundType: value }))}
                      className="text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {formData.navbarBackgroundType === 'image' && (
              <div className="space-y-3">
                <input
                  ref={navbarImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleNavbarImageUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navbarImageInputRef.current?.click()}
                  disabled={uploadingNavbar}
                >
                  {uploadingNavbar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {uploadingNavbar ? 'Uploading…' : 'Upload navbar image'}
                </Button>
                <Input
                  label="Or paste image URL"
                  value={formData.navbarBackgroundImage}
                  onChange={(e) => setFormData((prev) => ({ ...prev, navbarBackgroundImage: e.target.value }))}
                  placeholder="https://… or /uploads/navbar-bg.jpg"
                />
                {formData.navbarBackgroundImage && (
                  <div className="flex items-center gap-2">
                    <img
                      src={getMediaFullUrl(formData.navbarBackgroundImage)}
                      alt="Navbar preview"
                      className="h-12 w-24 object-cover rounded border border-gray-200 dark:border-gray-600"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-red-600"
                      onClick={async () => {
                        await deleteMediaOnRemove(formData.navbarBackgroundImage);
                        setFormData((prev) => ({ ...prev, navbarBackgroundImage: '' }));
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </div>
            )}

            {formData.navbarBackgroundType === 'solid' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.navbarBackgroundSolid}
                    onChange={(e) => setFormData((prev) => ({ ...prev, navbarBackgroundSolid: e.target.value }))}
                    className="w-12 h-10 rounded border border-gray-300 dark:border-gray-600 cursor-pointer"
                  />
                  <Input
                    value={formData.navbarBackgroundSolid}
                    onChange={(e) => setFormData((prev) => ({ ...prev, navbarBackgroundSolid: e.target.value }))}
                    placeholder="#ffffff"
                    className="w-32"
                  />
                </div>
              </div>
            )}

            {formData.navbarBackgroundType === 'gradient' && (
              <div>
                <Input
                  label="CSS gradient"
                  value={formData.navbarBackgroundGradient}
                  onChange={(e) => setFormData((prev) => ({ ...prev, navbarBackgroundGradient: e.target.value }))}
                  placeholder="linear-gradient(90deg, #667eea 0%, #764ba2 100%)"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  e.g. linear-gradient(90deg, #fff 0%, #eee 100%)
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Icon & link color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={formData.navbarIconColor}
                  onChange={(e) => setFormData((prev) => ({ ...prev, navbarIconColor: e.target.value }))}
                  className="w-12 h-10 rounded border border-gray-300 dark:border-gray-600 cursor-pointer"
                />
                <Input
                  value={formData.navbarIconColor}
                  onChange={(e) => setFormData((prev) => ({ ...prev, navbarIconColor: e.target.value }))}
                  placeholder="#1f2937"
                  className="w-32"
                />
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 px-3 py-2 bg-gray-50 dark:bg-gray-800/50">Preview</p>
              <div
                className="h-14 px-4 flex items-center"
                style={{ ...navbarPreviewStyle(), color: formData.navbarIconColor }}
              >
                {formData.logo ? (
                  <img src={getMediaFullUrl(formData.logo)} alt="Logo" className="max-h-8 w-auto opacity-90" />
                ) : (
                  <span className="text-sm">Navbar with logo</span>
                )}
              </div>
            </div>
          </Card>
        </section>
        )}

        {/* ——— 3. Why Choose Our Products ——— */}
        {activeTab === 'whyChoose' && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Why Choose Our Products</h2>
          </div>
          <Card className="p-6 space-y-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Section title, subtitle, and feature cards shown on the landing page.
            </p>

            <Input
              label="Section title"
              value={formData.whyChooseTitle}
              onChange={(e) => setFormData((prev) => ({ ...prev, whyChooseTitle: e.target.value }))}
              placeholder="Why Choose Our Products"
            />
            <Input
              label="Section title (Arabic)"
              value={formData.whyChooseTitleAr || ''}
              onChange={(e) => setFormData((prev) => ({ ...prev, whyChooseTitleAr: e.target.value }))}
              placeholder="لماذا تختار منتجاتنا"
            />
            <Textarea
              label="Section subtitle"
              value={formData.whyChooseSubtitle}
              onChange={(e) => setFormData((prev) => ({ ...prev, whyChooseSubtitle: e.target.value }))}
              placeholder="Discover what makes our products stand out from the competition."
              rows={2}
            />
            <Textarea
              label="Section subtitle (Arabic)"
              value={formData.whyChooseSubtitleAr || ''}
              onChange={(e) => setFormData((prev) => ({ ...prev, whyChooseSubtitleAr: e.target.value }))}
              placeholder="اكتشف ما يجعل منتجاتنا تبرز من المنافسة."
              rows={2}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Feature cards (4)</label>
              <div className="grid gap-4 sm:grid-cols-2">
                {(formData.whyChooseFeatures || defaultWhyChooseFeatures()).slice(0, 4).map((feature, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800/30 space-y-3"
                  >
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Card {index + 1}</p>
                    <div>
                      <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Icon</label>
                      <select
                        value={feature.icon || 'zap'}
                        onChange={(e) => setWhyChooseFeature(index, 'icon', e.target.value)}
                        className="input w-full text-sm"
                      >
                        {ICON_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                    <Input
                      label="Title"
                      value={feature.title || ''}
                      onChange={(e) => setWhyChooseFeature(index, 'title', e.target.value)}
                      placeholder="e.g. Advanced Technology"
                    />
                    <Input
                      label="Title (Arabic)"
                      value={feature.titleAr || ''}
                      onChange={(e) => setWhyChooseFeature(index, 'titleAr', e.target.value)}
                      placeholder="e.g. تقنية متقدمة"
                    />
                    <Textarea
                      label="Description"
                      value={feature.description || ''}
                      onChange={(e) => setWhyChooseFeature(index, 'description', e.target.value)}
                      placeholder="Short description"
                      rows={2}
                    />
                    <Textarea
                      label="Description (Arabic)"
                      value={feature.descriptionAr || ''}
                      onChange={(e) => setWhyChooseFeature(index, 'descriptionAr', e.target.value)}
                      placeholder="وصف قصير"
                      rows={2}
                    />
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </section>
        )}

        {/* ——— 4. Brochure ——— */}
        {activeTab === 'brochure' && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Brochure</h2>
          </div>
          <Card className="p-6 space-y-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Upload a PDF brochure for customers to view or download on the landing page.
            </p>
            <div className="flex flex-wrap items-start gap-6">
              <div className="flex flex-col gap-2">
                <input
                  ref={brochureInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleBrochureUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => brochureInputRef.current?.click()}
                  disabled={uploadingBrochure}
                >
                  {uploadingBrochure ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {uploadingBrochure ? 'Uploading…' : 'Upload brochure (PDF)'}
                </Button>
                <Input
                  label="Or paste brochure URL"
                  value={formData.brochure || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, brochure: e.target.value }))}
                  placeholder="https://… or /uploads/brochure.pdf"
                />
              </div>
              {formData.brochure && (
                <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800/50">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Current brochure</p>
                  <div className="flex items-center gap-2">
                    <FileText className="w-8 h-8 text-primary-500" />
                    <a
                      href={getMediaFullUrl(formData.brochure)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary-600 dark:text-primary-400 hover:underline truncate max-w-[200px]"
                    >
                      View brochure
                    </a>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-2 text-red-600"
                    onClick={async () => {
                      await deleteMediaOnRemove(formData.brochure);
                      setFormData((prev) => ({ ...prev, brochure: '' }));
                    }}
                  >
                    Remove brochure
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </section>
        )}

        {/* ——— 5. Store ——— */}
        {activeTab === 'store' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">In Store Availability</h2>
            <Button type="button" variant="outline" size="sm" onClick={addStore}>
              <Plus className="w-4 h-4" />
              Add Store
            </Button>
          </div>
          <Card className="p-0 overflow-hidden">
            <div className="flex flex-col lg:flex-row min-h-[400px]">
              {/* Left: Store list */}
              <div className="lg:w-72 border-r border-gray-200 dark:border-gray-700 overflow-y-auto max-h-[400px] lg:max-h-none">
                {(formData.stores || []).length === 0 ? (
                  <div className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
                    No stores added. Click &quot;Add Store&quot; to add one.
                  </div>
                ) : (
                  (formData.stores || []).map((store, index) => (
                    <button
                      key={`store-${index}-${store.brandName}-${store.locationName}`}
                      type="button"
                      onClick={() => setSelectedStoreIndex(index)}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-gray-200 dark:border-gray-700 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${
                        selectedStoreIndex === index ? 'bg-primary-50 dark:bg-primary-900/20 border-l-4 border-l-primary-500' : ''
                      }`}
                    >
                      <div className="w-10 h-10 rounded bg-gray-200 dark:bg-gray-600 flex items-center justify-center p-1.5">
                        <img src={crownyxIcon} alt="" className="w-full h-full object-contain" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-gray-100 truncate">{store.brandName || 'Unnamed'}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{store.locationName || 'No location'}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
              {/* Right: Selected store details */}
              <div className="flex-1 p-6 overflow-y-auto">
                {(formData.stores || []).length === 0 ? null : (() => {
                  const safeIndex = Math.min(selectedStoreIndex, Math.max(0, (formData.stores?.length || 1) - 1));
                  const store = formData.stores?.[safeIndex];
                  if (!store) return null;
                  return (
                    <div className="space-y-6">
                      <div className="flex items-start justify-between gap-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                          {store.brandName && store.locationName ? `${store.brandName}, ${store.locationName}` : store.brandName || store.locationName || 'Store details'}
                        </h3>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                          onClick={() => removeStore(safeIndex)}
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </Button>
                      </div>

                      <Input
                        label="Brand name"
                        value={store.brandName || ''}
                        onChange={(e) => setStore(safeIndex, 'brandName', e.target.value)}
                        placeholder="e.g. Crown Excel"
                      />
                      <Input
                        label="Location / Mall name"
                        value={store.locationName || ''}
                        onChange={(e) => setStore(safeIndex, 'locationName', e.target.value)}
                        placeholder="e.g. Abu Dhabi Mall"
                      />
                      <Textarea
                        label="Address"
                        value={store.address || ''}
                        onChange={(e) => setStore(safeIndex, 'address', e.target.value)}
                        placeholder="Full address"
                        rows={2}
                      />
                      <Input
                        label="Get Directions link"
                        value={store.directionsLink || ''}
                        onChange={(e) => setStore(safeIndex, 'directionsLink', e.target.value)}
                        placeholder="https://maps.google.com/…"
                      />
                      <Input
                        label="Phone"
                        value={store.phone || ''}
                        onChange={(e) => setStore(safeIndex, 'phone', e.target.value)}
                        placeholder="e.g. 600 502 034"
                      />

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Working hours</label>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                          Enter times (e.g. 10:00 AM - 10:00 PM) or &quot;Closed&quot; for closed days.
                        </p>
                        <div className="space-y-2">
                          {DAYS_OF_WEEK.map((day) => (
                            <div key={day} className="flex items-center gap-3">
                              <span className="w-24 text-sm font-medium text-gray-600 dark:text-gray-400 capitalize">{day}</span>
                              <Input
                                value={(store.workingHours || {})[day] || ''}
                                onChange={(e) => setStoreWorkingHours(safeIndex, day, e.target.value)}
                                placeholder="10:00 AM - 10:00 PM or Closed"
                                className="flex-1"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setStoreWorkingHours(safeIndex, day, 'Closed')}
                                className="shrink-0 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                              >
                                Closed
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </Card>
        </section>
        )}

        <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700">
          <Button type="submit" loading={saving}>
            Save all settings
          </Button>
        </div>
      </form>
    </div>
  );
};
