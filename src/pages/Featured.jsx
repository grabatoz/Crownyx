import { useState, useEffect } from 'react';
import { Button } from '../components/common/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../components/common/Card';
import { Select } from '../components/common/Select';
import { Input } from '../components/common/Input';
import { ImageUpload } from '../components/common/ImageUpload';
import api from '../utils/api';
import { apiEndpoints } from '../config/api';
import toast from 'react-hot-toast';

export const Featured = () => {
  const [products, setProducts] = useState([]);
  const [featured, setFeatured] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    productId: '',
    heroImages: [],
    ctaButtonText: '',
    ctaButtonTextAr: '',
    ctaButtonLink: '',
    isActive: true,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productsRes, featuredRes] = await Promise.all([
        api.get(apiEndpoints.products.list),
        api.get(apiEndpoints.featured.get),
      ]);

      // Ensure we always get an array - handle different response formats
      const productsData = productsRes.data;
      const productsArray = Array.isArray(productsData) ? productsData : (productsData?.data || productsData?.products || []);
      setProducts(productsArray);

      if (featuredRes.data) {
        setFeatured(featuredRes.data);
        setFormData({
          productId: featuredRes.data.productId || '',
          heroImages: featuredRes.data.heroImages || [],
          ctaButtonText: featuredRes.data.ctaButtonText || '',
          ctaButtonTextAr: featuredRes.data.ctaButtonTextAr || '',
          ctaButtonLink: featuredRes.data.ctaButtonLink || '',
          isActive: featuredRes.data.isActive ?? true,
        });
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setProducts([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.put(apiEndpoints.featured.update, formData);
      toast.success('Featured product updated successfully');
      fetchData();
    } catch (error) {
      console.error('Error updating featured product:', error);
      toast.error('Failed to update featured product');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Featured Product</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">Manage the hero section featured product</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Featured Product Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select
              label="Product"
              value={formData.productId}
              onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
            >
              <option value="">Select a product</option>
              {Array.isArray(products)
                ? products
                    .filter((p) => p.status === 'PUBLISHED')
                    .map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))
                : null}
            </Select>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Hero Images (Carousel)
              </label>
              <ImageUpload
                value={formData.heroImages}
                onChange={(val) => setFormData({ ...formData, heroImages: Array.isArray(val) ? val : [val] })}
                multiple={true}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="CTA Button Text"
                value={formData.ctaButtonText}
                onChange={(e) => setFormData({ ...formData, ctaButtonText: e.target.value })}
              />
              <Input
                label="CTA Button Text (Arabic)"
                value={formData.ctaButtonTextAr}
                onChange={(e) => setFormData({ ...formData, ctaButtonTextAr: e.target.value })}
              />
            </div>

            <Input
              label="CTA Button Link"
              value={formData.ctaButtonLink}
              onChange={(e) => setFormData({ ...formData, ctaButtonLink: e.target.value })}
              placeholder="/products/..."
            />

            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active</span>
              </label>
            </div>

            <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <Button type="submit" loading={saving}>
                Save Featured Product
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
};
