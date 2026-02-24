import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Textarea } from '../components/common/Textarea';
import { Card, CardHeader, CardTitle, CardContent } from '../components/common/Card';
import { ImageUpload } from '../components/common/ImageUpload';
import { RichTextEditor } from '../components/products/RichTextEditor';
import api from '../utils/api';
import { apiEndpoints } from '../config/api';
import toast from 'react-hot-toast';

const productSchema = yup.object().shape({
  name: yup.string().required('Product name is required'),
  sku: yup.string().required('SKU is required'),
  price: yup.number().positive('Price must be positive').required('Price is required'),
  discount: yup.number().min(0).max(100),
  catalogueId: yup.string().required('Catalogue is required'),
  brand: yup.string(),
  tagline: yup.string(),
  description: yup.string(),
  status: yup.string().oneOf(['DRAFT', 'PUBLISHED']).required(),
  isFeatured: yup.boolean(),
  hasDetailPage: yup.boolean(),
});

export const ProductForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;
  const [catalogues, setCatalogues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [images, setImages] = useState([]);
  const [detailedDescription, setDetailedDescription] = useState('');
  const [specifications, setSpecifications] = useState([{ label: '', value: '' }]);
  const [features, setFeatures] = useState([{ title: '', description: '', icon: '' }]);
  const [featureDetails, setFeatureDetails] = useState([{ title: '', description: '', image: '' }]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    resolver: yupResolver(productSchema),
    defaultValues: {
      status: 'DRAFT',
      discount: 0,
      isFeatured: false,
      hasDetailPage: true,
    },
  });

  useEffect(() => {
    fetchCatalogues();
    if (isEdit) {
      fetchProduct();
    }
  }, [id]);

  const fetchCatalogues = async () => {
    try {
      const response = await api.get(apiEndpoints.catalogue.list, { params: { limit: 100 } });
      const res = response.data;
      const list = Array.isArray(res) ? res : (res?.data ?? []);
      setCatalogues(list);
    } catch (error) {
      console.error('Error fetching catalogues:', error);
    }
  };

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await api.get(apiEndpoints.products.detail(id));
      const product = response.data;
      
      Object.keys(product).forEach((key) => {
        if (key !== 'images' && key !== 'specifications' && key !== 'features' && key !== 'featureDetails') {
          setValue(key, product[key]);
        }
      });
      
      setImages(product.images || []);
      setDetailedDescription(product.detailedDescription || '');
      setSpecifications(product.specifications?.length ? product.specifications : [{ label: '', value: '' }]);
      setFeatures(product.features?.length ? product.features : [{ title: '', description: '', icon: '' }]);
      setFeatureDetails(product.featureDetails?.length ? product.featureDetails : [{ title: '', description: '', image: '' }]);
    } catch (error) {
      console.error('Error fetching product:', error);
      toast.error('Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      const filteredSpecs = specifications.filter((s) => s.label && s.value);
      const filteredFeatures = features.filter((f) => f.title && f.description);
      const filteredFeatureDetails = featureDetails.filter((f) => f.title && f.description);

      const payload = {
        name: data.name,
        sku: data.sku,
        price: Number(data.price),
        catalogueId: data.catalogueId,
        tagline: data.tagline || undefined,
        description: data.description || undefined,
        detailedDescription: detailedDescription || undefined,
        discount: Number(data.discount) || 0,
        brand: data.brand || undefined,
        isFeatured: data.isFeatured ?? false,
        hasDetailPage: data.hasDetailPage ?? true,
        status: data.status,
        images: (Array.isArray(images) ? images : []).map((img) =>
          typeof img === 'string' ? img : (img?.url ?? img)
        ),
        specs: filteredSpecs.map((s) => `${s.label}:${s.value}`),
        specifications: filteredSpecs.map((s, i) => ({ label: s.label, value: s.value, order: i })),
        features: filteredFeatures.map((f, i) => ({
          title: f.title,
          description: f.description,
          icon: f.icon || undefined,
          order: i,
        })),
        featureDetails: filteredFeatureDetails.map((f, i) => ({
          title: f.title,
          description: f.description,
          image: typeof f.image === 'string' ? f.image : (f.image?.url ?? f.image),
          order: i,
        })),
      };

      if (isEdit) {
        await api.patch(apiEndpoints.products.update(id), payload);
        toast.success('Product updated successfully');
      } else {
        await api.post(apiEndpoints.products.create, payload);
        toast.success('Product created successfully');
      }
      navigate('/products');
    } catch (error) {
      console.error('Error saving product:', error);
      toast.error('Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'basic', label: 'Basic Info' },
    { id: 'images', label: 'Images' },
    { id: 'description', label: 'Description' },
    { id: 'specs', label: 'Specifications' },
    { id: 'features', label: 'Features' },
    { id: 'featureDetails', label: 'Feature Details' },
  ];

  const currentTabIndex = tabs.findIndex((t) => t.id === activeTab);
  const isFirstTab = currentTabIndex === 0;
  const isLastTab = currentTabIndex === tabs.length - 1;

  const goNext = () => {
    if (!isLastTab) setActiveTab(tabs[currentTabIndex + 1].id);
  };

  const goPrev = () => {
    if (!isFirstTab) setActiveTab(tabs[currentTabIndex - 1].id);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
          {isEdit ? 'Edit Product' : 'New Product'}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <div className="border-b border-gray-200 dark:border-gray-700">
              <nav className="flex space-x-8">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm ${
                      activeTab === tab.id
                        ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>
          </CardHeader>
          <CardContent className="mt-6">
            {activeTab === 'basic' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Product Name *"
                    {...register('name')}
                    error={errors.name?.message}
                  />
                  <Input
                    label="SKU *"
                    {...register('sku')}
                    error={errors.sku?.message}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Price *"
                    type="number"
                    step="0.01"
                    {...register('price')}
                    error={errors.price?.message}
                  />
                  <Input
                    label="Discount (%)"
                    type="number"
                    step="0.01"
                    {...register('discount')}
                    error={errors.discount?.message}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    label="Catalogue *"
                    {...register('catalogueId')}
                    error={errors.catalogueId?.message}
                  >
                    <option value="">Select catalogue</option>
                    {catalogues.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.title}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Brand"
                    {...register('brand')}
                    error={errors.brand?.message}
                  />
                </div>
                <Input
                  label="Tagline"
                  {...register('tagline')}
                  error={errors.tagline?.message}
                />
                <Textarea
                  label="Short Description"
                  {...register('description')}
                  error={errors.description?.message}
                />
                <Select
                  label="Status *"
                  {...register('status')}
                  error={errors.status?.message}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </Select>
                <div className="flex flex-wrap gap-6 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('isFeatured')}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Featured product</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('hasDetailPage')}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Has detail page</span>
                  </label>
                </div>
              </div>
            )}

            {activeTab === 'images' && (
              <div>
                <ImageUpload
                  value={images}
                  onChange={setImages}
                  multiple={true}
                />
              </div>
            )}

            {activeTab === 'description' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Detailed Description
                </label>
                <RichTextEditor
                  value={detailedDescription}
                  onChange={setDetailedDescription}
                />
              </div>
            )}

            {activeTab === 'specs' && (
              <div className="space-y-4">
                {specifications.map((spec, index) => (
                  <div key={index} className="grid grid-cols-2 gap-4">
                    <Input
                      placeholder="Label"
                      value={spec.label}
                      onChange={(e) => {
                        const newSpecs = [...specifications];
                        newSpecs[index].label = e.target.value;
                        setSpecifications(newSpecs);
                      }}
                    />
                    <div className="flex gap-2">
                      <Input
                        placeholder="Value"
                        value={spec.value}
                        onChange={(e) => {
                          const newSpecs = [...specifications];
                          newSpecs[index].value = e.target.value;
                          setSpecifications(newSpecs);
                        }}
                      />
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() => setSpecifications(specifications.filter((_, i) => i !== index))}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setSpecifications([...specifications, { label: '', value: '' }])}
                >
                  Add Specification
                </Button>
              </div>
            )}

            {activeTab === 'features' && (
              <div className="space-y-4">
                {features.map((feature, index) => (
                  <Card key={index} className="p-4">
                    <div className="space-y-4">
                      <Input
                        placeholder="Feature Title"
                        value={feature.title}
                        onChange={(e) => {
                          const newFeatures = [...features];
                          newFeatures[index].title = e.target.value;
                          setFeatures(newFeatures);
                        }}
                      />
                      <Textarea
                        placeholder="Feature Description"
                        value={feature.description}
                        onChange={(e) => {
                          const newFeatures = [...features];
                          newFeatures[index].description = e.target.value;
                          setFeatures(newFeatures);
                        }}
                      />
                      <Input
                        placeholder="Icon (icon name or SVG)"
                        value={feature.icon}
                        onChange={(e) => {
                          const newFeatures = [...features];
                          newFeatures[index].icon = e.target.value;
                          setFeatures(newFeatures);
                        }}
                      />
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() => setFeatures(features.filter((_, i) => i !== index))}
                      >
                        Remove
                      </Button>
                    </div>
                  </Card>
                ))}
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setFeatures([...features, { title: '', description: '', icon: '' }])}
                >
                  Add Feature
                </Button>
              </div>
            )}

            {activeTab === 'featureDetails' && (
              <div className="space-y-4">
                {featureDetails.map((detail, index) => (
                  <Card key={index} className="p-4">
                    <div className="space-y-4">
                      <Input
                        placeholder="Title"
                        value={detail.title}
                        onChange={(e) => {
                          const newDetails = [...featureDetails];
                          newDetails[index].title = e.target.value;
                          setFeatureDetails(newDetails);
                        }}
                      />
                      <Textarea
                        placeholder="Description"
                        value={detail.description}
                        onChange={(e) => {
                          const newDetails = [...featureDetails];
                          newDetails[index].description = e.target.value;
                          setFeatureDetails(newDetails);
                        }}
                      />
                      <ImageUpload
                        value={detail.image ? [detail.image] : []}
                        onChange={(val) => {
                          const newDetails = [...featureDetails];
                          newDetails[index].image = Array.isArray(val) ? val[0] : val;
                          setFeatureDetails(newDetails);
                        }}
                        multiple={false}
                      />
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() => setFeatureDetails(featureDetails.filter((_, i) => i !== index))}
                      >
                        Remove
                      </Button>
                    </div>
                  </Card>
                ))}
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setFeatureDetails([...featureDetails, { title: '', description: '', image: '' }])}
                >
                  Add Feature Detail
                </Button>
              </div>
            )}

            <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/products')}
              >
                Cancel
              </Button>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 dark:text-gray-400 mr-2">
                  Step {currentTabIndex + 1} of {tabs.length}
                </span>
                {!isFirstTab && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={goPrev}
                  >
                    Previous
                  </Button>
                )}
                {isLastTab ? (
                  <Button type="submit" loading={loading}>
                    {isEdit ? 'Update Product' : 'Create Product'}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={goNext}
                  >
                    Next
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
};
