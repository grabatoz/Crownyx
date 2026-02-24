import { useState, useEffect, useRef } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { Textarea } from '../components/common/Textarea';
import api from '../utils/api';
import { apiEndpoints, API_URL } from '../config/api';
import toast from 'react-hot-toast';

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

const defaultWhyChooseFeatures = () => [
  { icon: 'zap', title: 'Advanced Technology', description: 'Cutting-edge innovation for superior performance.' },
  { icon: 'sparkles', title: 'Premium Quality', description: 'Built with the finest materials and craftsmanship.' },
  { icon: 'shield', title: 'Expert Support', description: '24/7 dedicated customer service and technical assistance.' },
  { icon: 'globe', title: 'Global Warranty', description: 'Comprehensive warranty coverage worldwide.' },
];

export const Branding = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingNavbar, setUploadingNavbar] = useState(false);
  const logoInputRef = useRef(null);
  const navbarImageInputRef = useRef(null);

  const [formData, setFormData] = useState({
    logo: '',
    navbarBackgroundType: 'solid',
    navbarBackgroundImage: '',
    navbarBackgroundSolid: '#ffffff',
    navbarBackgroundGradient: 'linear-gradient(90deg, #ffffff 0%, #f3f4f6 100%)',
    navbarIconColor: '#1f2937',
    whyChooseTitle: 'Why Choose Our Products',
    whyChooseSubtitle: 'Discover what makes our products stand out from the competition.',
    whyChooseFeatures: defaultWhyChooseFeatures(),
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
        whyChooseFeatures: features.length >= 4 ? features : [...features, ...defaultWhyChooseFeatures().slice(features.length, 4)],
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
        whyChooseFeatures: formData.whyChooseFeatures || null,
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 sm:text-3xl">Site Settings</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Logo, navbar appearance, and landing page content.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-10">
        {/* ——— 1. Logo & identity ——— */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 text-sm font-semibold">1</span>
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
                    onClick={() => setFormData((prev) => ({ ...prev, logo: '' }))}
                  >
                    Remove logo
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </section>

        {/* ——— 2. Navbar ——— */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 text-sm font-semibold">2</span>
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

        {/* ——— 3. Why Choose Our Products ——— */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 text-sm font-semibold">3</span>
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
            <Textarea
              label="Section subtitle"
              value={formData.whyChooseSubtitle}
              onChange={(e) => setFormData((prev) => ({ ...prev, whyChooseSubtitle: e.target.value }))}
              placeholder="Discover what makes our products stand out from the competition."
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
                    <Textarea
                      label="Description"
                      value={feature.description || ''}
                      onChange={(e) => setWhyChooseFeature(index, 'description', e.target.value)}
                      placeholder="Short description"
                      rows={2}
                    />
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </section>

        <div className="flex justify-end pt-2">
          <Button type="submit" loading={saving}>
            Save site settings
          </Button>
        </div>
      </form>
    </div>
  );
};
