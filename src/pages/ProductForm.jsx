import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { SearchSelect } from '../components/common/SearchSelect';
import { Textarea } from '../components/common/Textarea';
import { Card, CardHeader, CardTitle, CardContent } from '../components/common/Card';
import { ImageUpload } from '../components/common/ImageUpload';
import { SimpleRichTextEditor } from '../components/products/SimpleRichTextEditor';
import api from '../utils/api';
import { apiEndpoints } from '../config/api';
import toast from 'react-hot-toast';

const productSchema = yup.object().shape({
  name: yup.string().required('Product name is required'),
  sku: yup.string().required('SKU is required'),
  price: yup.number()
    .nullable()
    .transform((v, o) => (o === '' || o === null || o === undefined ? null : Number(v)))
    .test('positive', 'Price must be positive when provided', (v) => v == null || v > 0),
  discount: yup.number().min(0).max(100),
  catalogueId: yup.string().nullable(),
  subCatalogueId: yup.string().nullable(),
  brand: yup.string(),
  tagline: yup.string(),
  ctaLink: yup.string(),
  description: yup.string(),
  status: yup.string().oneOf(['DRAFT', 'PUBLISHED', 'COMING_SOON']).required(),
  isFeatured: yup.boolean(),
  hasDetailPage: yup.boolean(),
}).test('catalogue-or-sub', 'Assign product to either a Sub Catalogue or a Catalogue', function (value) {
  const { subCatalogueId, catalogueId } = value;
  return !!(subCatalogueId?.trim()) || !!(catalogueId?.trim());
});

export const ProductForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isEdit = !!id;
  const [catalogues, setCatalogues] = useState([]);
  const [subCatalogues, setSubCatalogues] = useState([]);
  const [assignmentType, setAssignmentType] = useState('subCatalogue'); // 'subCatalogue' | 'catalogue'
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [suppressSubmit, setSuppressSubmit] = useState(false);
  const [images, setImages] = useState([]);
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [specifications, setSpecifications] = useState(['']);
  const [keyFeatures, setKeyFeatures] = useState([{ label: '', value: '' }]);
  const [featureDetails, setFeatureDetails] = useState([{ mode: 'imageText', title: '', description: '', image: '' }]);

  // Variations States
  const [variationLabel, setVariationLabel] = useState('');
  const [variationLayout, setVariationLayout] = useState('BUTTONS');
  const [variations, setVariations] = useState([]);
  const [modelLabel, setModelLabel] = useState('');
  const [modelLayout, setModelLayout] = useState('BUTTONS');
  const [models, setModels] = useState([]);
  const [colorLayout, setColorLayout] = useState('CARDS');
  const [colors, setColors] = useState([]);
  const [osLayout, setOsLayout] = useState('BUTTONS');
  const [osOptions, setOsOptions] = useState([]);
  const [allProductsList, setAllProductsList] = useState([]);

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
      catalogueId: '',
      subCatalogueId: '',
      isActive: true,
      canPurchase: true,
      showStockOut: true,
      refundable: true,
      hideFromShop: false,
    },
  });

  useEffect(() => {
    fetchCatalogues();
    fetchSubCatalogues();
    fetchAllProducts();
    if (isEdit) {
      fetchProduct();
    }
  }, [id]);

  const fetchAllProducts = async () => {
    try {
      const response = await api.get(apiEndpoints.products.list, { params: { limit: 1000 } });
      const res = response.data;
      const list = Array.isArray(res) ? res : (res?.data ?? []);
      setAllProductsList(list.filter(p => p.id !== id));
    } catch (error) {
      console.error('Error fetching all products:', error);
    }
  };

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

  const fetchSubCatalogues = async () => {
    try {
      const response = await api.get(apiEndpoints.subCatalogue.list, { params: { limit: 500 } });
      const res = response.data;
      const list = Array.isArray(res) ? res : (res?.data ?? []);
      setSubCatalogues(list);
    } catch (error) {
      console.error('Error fetching sub-catalogues:', error);
    }
  };

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await api.get(apiEndpoints.products.detail(id));
      const product = response.data;
      
      // Determine assignment type from product data
      const hasSubCatalogue = !!(product.subCatalogueId || product.subCatalogue?.id);
      setAssignmentType(hasSubCatalogue ? 'subCatalogue' : 'catalogue');
      
      Object.keys(product).forEach((key) => {
        if (key !== 'images' && key !== 'specifications' && key !== 'keyFeatures' && key !== 'features' && key !== 'featureDetails') {
          setValue(key, product[key]);
        }
      });
      setValue('price', product.price != null ? product.price : '');
      setValue('discount', product.discount != null ? product.discount : 0);
      if (hasSubCatalogue) {
        setValue('catalogueId', '');
      } else {
        setValue('subCatalogueId', '');
      }
      
      setImages(product.images || []);
      setShortDescription(product.description || '');
      setDetailedDescription(product.detailedDescription || '');
      setSpecifications(
        product.keyFeatures?.length
          ? product.keyFeatures.map((kf) => (typeof kf === 'string' ? kf : kf?.value ?? ''))
          : ['']
      );
      setKeyFeatures(product.specifications?.length ? product.specifications.map((s) => ({ label: s.label || '', value: s.value || '' })) : [{ label: '', value: '' }]);
      setFeatureDetails(product.featureDetails?.length ? product.featureDetails.map((fd) => ({ mode: fd.mode || 'imageText', title: fd.title || '', description: fd.description || '', image: fd.image || '' })) : [{ mode: 'imageText', title: '', description: '', image: '' }]);
      
      setVariationLabel(product.variationLabel || '');
      setVariationLayout(product.variationLayout || 'BUTTONS');
      setVariations(product.variations || []);
      setModelLabel(product.modelLabel || '');
      setModelLayout(product.modelLayout || 'BUTTONS');
      setModels(product.models || []);
      setColorLayout(product.colorLayout || 'CARDS');
      setColors(product.colors || []);
      setOsLayout(product.osLayout || 'BUTTONS');
      setOsOptions(product.osOptions || []);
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
      const filteredSpecs = specifications.filter((s) => typeof s === 'string' && s.trim());
      const filteredKeyFeatures = keyFeatures.filter((k) => k.label && k.value);
      const filteredFeatureDetails = featureDetails.filter((f) => {
        if (f.mode === 'imageOnly') return !!(f.image && (typeof f.image === 'string' ? f.image : f.image?.url));
        return !!(f.title && f.description && f.image && (typeof f.image === 'string' ? f.image : f.image?.url));
      });

      const payload = {
        name: data.name,
        sku: data.sku,
        price: data.price != null && data.price !== '' ? Number(data.price) : null,
        catalogueId: assignmentType === 'catalogue' ? data.catalogueId : undefined,
        subCatalogueId: assignmentType === 'subCatalogue' ? data.subCatalogueId : undefined,
        tagline: data.tagline || undefined,
        ctaLink: data.ctaLink || undefined,
        description: shortDescription || undefined,
        detailedDescription: detailedDescription || undefined,
        discount: Number(data.discount) || 0,
        brand: data.brand || undefined,
        isFeatured: data.isFeatured ?? false,
        hasDetailPage: data.hasDetailPage ?? true,
        status: data.status,
        images: (Array.isArray(images) ? images : []).map((img) =>
          typeof img === 'string' ? img : (img?.url ?? img)
        ),
        specs: filteredKeyFeatures.map((k) => `${k.label}:${k.value}`),
        specifications: filteredKeyFeatures.map((k, i) => ({ label: k.label, value: k.value, order: i })),
        keyFeatures: filteredSpecs.map((s) => (typeof s === 'string' ? s.trim() : (s?.value ?? '').trim())),
        featureDetails: filteredFeatureDetails.map((f, i) => ({
          mode: f.mode || 'imageText',
          title: f.mode === 'imageOnly' ? null : (f.title || null),
          description: f.mode === 'imageOnly' ? null : (f.description || null),
          image: typeof f.image === 'string' ? f.image : (f.image?.url ?? f.image),
          order: i,
        })),
        isActive: data.isActive ?? true,
        canPurchase: data.canPurchase ?? true,
        showStockOut: data.showStockOut ?? true,
        refundable: data.refundable ?? true,
        hideFromShop: data.hideFromShop ?? false,
        variationLabel: variationLabel || null,
        variationLayout: variationLayout,
        variations: variations.filter(v => v.linkedProductId && v.label).map((v) => ({
          label: v.label,
          linkedProductId: v.linkedProductId,
        })),
        modelLabel: modelLabel || null,
        modelLayout: modelLayout,
        models: models.filter(m => m.linkedProductId && m.label).map((m) => ({
          label: m.label,
          linkedProductId: m.linkedProductId,
        })),
        colorLayout: colorLayout,
        colors: colors.filter(c => c.color).map((c) => ({
          color: c.color,
          image: c.image ? (typeof c.image === 'string' ? c.image : (c.image.url ?? null)) : null,
          price: c.price != null && c.price !== '' ? Number(c.price) : null,
          stock: c.stock != null ? Number(c.stock) : 0,
        })),
        osLayout: osLayout,
        osOptions: osOptions.filter(o => o.name).map((o) => ({
          name: o.name,
          image: o.image ? (typeof o.image === 'string' ? o.image : (o.image.url ?? null)) : null,
          price: o.price != null && o.price !== '' ? Number(o.price) : null,
          stock: o.stock != null ? Number(o.stock) : 0,
        })),
      };

      if (isEdit) {
        await api.patch(apiEndpoints.products.update(id), payload);
        toast.success('Product updated successfully');
        const updateInfo = {
          id: id,
          timestamp: Date.now()
        };
        localStorage.setItem('lastUpdatedProduct', JSON.stringify(updateInfo));
      } else {
        await api.post(apiEndpoints.products.create, payload);
        toast.success('Product created successfully');
      }
      const returnState = location.state || (() => {
        try {
          const stored = localStorage.getItem('productsListState');
          return stored ? JSON.parse(stored) : null;
        } catch (e) {
          return null;
        }
      })();
      console.log('ProductForm onSubmit redirecting back. location.state:', location.state, 'returnState:', returnState);
      navigate('/products', { state: returnState });
    } catch (error) {
      console.error('Error saving product:', error);
      toast.error('Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  const renderLayoutToggle = (label, currentVal, onChange) => (
    <div className="flex items-center gap-3 bg-white dark:bg-gray-800 p-2 rounded-lg border border-gray-150 dark:border-gray-700 shadow-sm">
      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Layout:</span>
      <div className="flex gap-3">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="radio"
            checked={currentVal === 'BUTTONS'}
            onChange={() => onChange('BUTTONS')}
            className="text-primary-600 focus:ring-primary-500 w-4 h-4"
          />
          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Buttons</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="radio"
            checked={currentVal === 'CARDS'}
            onChange={() => onChange('CARDS')}
            className="text-primary-600 focus:ring-primary-500 w-4 h-4"
          />
          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Cards</span>
        </label>
      </div>
    </div>
  );

  const tabs = [
    { id: 'basic', label: 'Basic Info' },
    { id: 'images', label: 'Images' },
    { id: 'description', label: 'Description & Metadata' },
    { id: 'specs', label: 'Key Features' },
    { id: 'keyFeatures', label: 'Specifications' },
    { id: 'featureDetails', label: 'Feature Details' },
    { id: 'variations', label: 'Variations & Models' },
  ];

  const currentTabIndex = tabs.findIndex((t) => t.id === activeTab);
  const isFirstTab = currentTabIndex === 0;
  const isLastTab = currentTabIndex === tabs.length - 1;

  const goNext = () => {
    if (!isLastTab) {
      const nextTab = tabs[currentTabIndex + 1];
      setActiveTab(nextTab.id);
      if (currentTabIndex + 1 === tabs.length - 1) {
        setSuppressSubmit(true);
        setTimeout(() => setSuppressSubmit(false), 300);
      }
    }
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

      <form
        onSubmit={suppressSubmit ? (e) => e.preventDefault() : handleSubmit(onSubmit)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
            const target = e.target;
            if (target.type === 'submit' || target.type === 'button') return;
            e.preventDefault();
          }
        }}
      >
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
                    label="Price (AED)"
                    type="number"
                    step="0.01"
                    placeholder="e.g. 299.99 (Leave blank for 'Price on request')"
                    {...register('price')}
                    error={errors.price?.message}
                  />
                  <Input
                    label="Discount (%)"
                    type="number"
                    step="0.01"
                    placeholder="e.g. 10 (0 for no discount)"
                    {...register('discount')}
                    error={errors.discount?.message}
                  />
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Assign to *</label>
                    <div className="flex gap-6 mb-3">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="assignmentType"
                          checked={assignmentType === 'subCatalogue'}
                          onChange={() => {
                            setAssignmentType('subCatalogue');
                            setValue('catalogueId', '');
                          }}
                          className="text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Sub Catalogue</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="assignmentType"
                          checked={assignmentType === 'catalogue'}
                          onChange={() => {
                            setAssignmentType('catalogue');
                            setValue('subCatalogueId', '');
                          }}
                          className="text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Catalogue</span>
                      </label>
                    </div>
                    {assignmentType === 'subCatalogue' ? (
                      <Select
                        label="Sub Catalogue *"
                        value={watch('subCatalogueId') || ''}
                        error={errors.subCatalogueId?.message || errors.catalogueId?.message}
                        onChange={(e) => {
                          setValue('subCatalogueId', e.target.value);
                          setValue('catalogueId', '');
                        }}
                      >
                        <option value="">Select sub catalogue</option>
                        {subCatalogues.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.catalogue?.title ? `${sub.catalogue.title} › ${sub.title}` : sub.title}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <Select
                        label="Catalogue *"
                        value={watch('catalogueId') || ''}
                        error={errors.catalogueId?.message || errors.subCatalogueId?.message}
                        onChange={(e) => {
                          setValue('catalogueId', e.target.value);
                          setValue('subCatalogueId', '');
                        }}
                      >
                        <option value="">Select catalogue</option>
                        {catalogues.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.title}
                          </option>
                        ))}
                      </Select>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <Input
                  label="CTA Link"
                  {...register('ctaLink')}
                  error={errors.ctaLink?.message}
                  placeholder="e.g. /products/123 or https://..."
                />
                <Select
                  label="Status *"
                  {...register('status')}
                  error={errors.status?.message}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="COMING_SOON">Coming soon</option>
                </Select>
                <div className="flex flex-wrap gap-6 pt-2">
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
                  acceptVideo={true}
                />
              </div>
            )}

            {activeTab === 'description' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Short Description
                  </label>
                  <SimpleRichTextEditor
                    value={shortDescription}
                    onChange={setShortDescription}
                    placeholder="Brief product description"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Description
                  </label>
                  <SimpleRichTextEditor
                    value={detailedDescription}
                    onChange={setDetailedDescription}
                    placeholder="Enter detailed product description with images..."
                  />
                </div>
                
                <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">Product Flags &amp; Metadata</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <label className="flex items-start gap-3 cursor-pointer p-3 bg-gray-50 dark:bg-gray-800/40 rounded-lg border border-gray-150 dark:border-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                      <input
                        type="checkbox"
                        {...register('isActive')}
                        className="rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500 mt-1"
                      />
                      <div>
                        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Active</span>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Product will be visible on the store</p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 cursor-pointer p-3 bg-gray-50 dark:bg-gray-800/40 rounded-lg border border-gray-150 dark:border-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                      <input
                        type="checkbox"
                        {...register('canPurchase')}
                        className="rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500 mt-1"
                      />
                      <div>
                        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Can Purchase</span>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Enable direct cart checkouts for customers</p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 cursor-pointer p-3 bg-gray-50 dark:bg-gray-800/40 rounded-lg border border-gray-150 dark:border-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                      <input
                        type="checkbox"
                        {...register('showStockOut')}
                        className="rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500 mt-1"
                      />
                      <div>
                        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Show Stock Out</span>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Show &quot;Out of Stock&quot; when stock is zero</p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 cursor-pointer p-3 bg-gray-50 dark:bg-gray-800/40 rounded-lg border border-gray-150 dark:border-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                      <input
                        type="checkbox"
                        {...register('refundable')}
                        className="rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500 mt-1"
                      />
                      <div>
                        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Refundable</span>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Allows customers to request refunds</p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 cursor-pointer p-3 bg-gray-50 dark:bg-gray-800/40 rounded-lg border border-gray-150 dark:border-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                      <input
                        type="checkbox"
                        {...register('isFeatured')}
                        className="rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500 mt-1"
                      />
                      <div>
                        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Featured</span>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Showcase on landing page hero sections</p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 cursor-pointer p-3 bg-gray-50 dark:bg-gray-800/40 rounded-lg border border-gray-150 dark:border-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                      <input
                        type="checkbox"
                        {...register('hideFromShop')}
                        className="rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500 mt-1"
                      />
                      <div>
                        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Hide from Shop</span>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">(accessible via variations &amp; direct link only)</p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'specs' && (
              <div className="space-y-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Add key features or highlights (e.g. &quot;ANSI certified&quot;, &quot;UV resistant&quot;). One feature per line.
                </p>
                {specifications.map((item, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      placeholder="e.g. ANSI Z89.1 certified"
                      value={typeof item === 'string' ? item : item?.value ?? ''}
                      onChange={(e) => {
                        const newSpecs = [...specifications];
                        newSpecs[index] = e.target.value;
                        setSpecifications(newSpecs);
                      }}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => setSpecifications(specifications.filter((_, i) => i !== index))}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setSpecifications([...specifications, ''])}
                >
                  Add Key Feature
                </Button>
              </div>
            )}

            {activeTab === 'keyFeatures' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Add technical specifications for this product (e.g. processor, RAM, storage, etc.).
                  </p>
                  {keyFeatures.length > 0 && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setKeyFeatures([...keyFeatures, { label: '', value: '' }])}
                    >
                      Add Specification
                    </Button>
                  )}
                </div>

                {keyFeatures.length === 0 ? (
                  <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-10 bg-gray-50/50 dark:bg-gray-800/20">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 mb-4 cursor-pointer hover:scale-105 transition-transform"
                      onClick={() => setKeyFeatures([{ label: '', value: '' }])}
                    >
                      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">No specifications added yet</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 text-center max-w-sm">
                      Add product specifications like processor, RAM, storage, etc.
                    </p>
                    <Button
                      type="button"
                      onClick={() => setKeyFeatures([{ label: '', value: '' }])}
                    >
                      Add First Specification
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {keyFeatures.map((kf, index) => (
                      <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-150 dark:border-gray-700 shadow-sm relative group">
                        <Input
                          placeholder="Specification Name (e.g. RAM)"
                          value={kf.label}
                          onChange={(e) => {
                            const newKf = [...keyFeatures];
                            newKf[index].label = e.target.value;
                            setKeyFeatures(newKf);
                          }}
                        />
                        <div className="flex gap-2 items-center">
                          <Input
                            placeholder="Specification Value (e.g. 16GB)"
                            value={kf.value}
                            onChange={(e) => {
                              const newKf = [...keyFeatures];
                              newKf[index].value = e.target.value;
                              setKeyFeatures(newKf);
                            }}
                            className="flex-1"
                          />
                          <Button
                            type="button"
                            variant="danger"
                            onClick={() => setKeyFeatures(keyFeatures.filter((_, i) => i !== index))}
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'featureDetails' && (
              <div className="space-y-4">
                {featureDetails.map((detail, index) => (
                  <Card key={`fd-${index}-${detail.mode}`} className="p-4">
                    <div className="space-y-4">
                      <ImageUpload
                        value={detail.image ? [detail.image] : []}
                        onChange={(val) => {
                          const newDetails = [...featureDetails];
                          newDetails[index].image = Array.isArray(val) ? val[0] : val;
                          setFeatureDetails(newDetails);
                        }}
                        multiple={false}
                        splitLayout={true}
                        acceptVideo={true}
                        leftSlot={
                          <>
                            <Select
                              label="Mode"
                              value={detail.mode || 'imageText'}
                              onChange={(e) => {
                                const newDetails = [...featureDetails];
                                newDetails[index] = { ...newDetails[index], mode: e.target.value };
                                setFeatureDetails(newDetails);
                              }}
                            >
                              <option value="imageText">Image + Text + Description</option>
                              <option value="imageOnly">Image only</option>
                            </Select>
                            {(detail.mode || 'imageText') === 'imageText' && (
                              <>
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
                              </>
                            )}
                          </>
                        }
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
                  onClick={() => setFeatureDetails([...featureDetails, { mode: 'imageText', title: '', description: '', image: '' }])}
                >
                  Add Feature Detail
                </Button>
              </div>
            )}

            {activeTab === 'variations' && (
              <div className="space-y-8">
                {/* Group 1: Product Variations */}
                <div className="p-6 bg-emerald-50/50 dark:bg-emerald-950/10 rounded-xl border border-emerald-200 dark:border-emerald-800/30 text-emerald-800 dark:text-emerald-300 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-emerald-900 dark:text-emerald-200">Product Variations</h3>
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">Link this product with other specific variations like RAM, Storage, etc.</p>
                    </div>
                    {renderLayoutToggle('Display Layout', variationLayout, setVariationLayout)}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-emerald-800 dark:text-emerald-300 mb-1.5 uppercase tracking-wider">This Product's Variation Label</label>
                      <Input
                        placeholder="e.g., 16GB RAM, 512GB SSD, Black Color"
                        value={variationLabel}
                        onChange={(e) => setVariationLabel(e.target.value)}
                        className="bg-white dark:bg-gray-800 border-emerald-200 dark:border-emerald-800/50 focus:border-emerald-500 focus:ring-emerald-500"
                      />
                      <p className="text-xs text-emerald-600 dark:text-emerald-400/80 mt-1">
                        Important Notice: This label will appear as a selectable option when customers view any linked product.
                      </p>
                    </div>

                    {variations.length === 0 ? (
                      <div className="flex flex-col items-center justify-center border border-dashed border-emerald-300 dark:border-emerald-800/50 rounded-xl p-8 bg-emerald-50/20 dark:bg-emerald-950/5">
                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 mb-4">No variations added yet</span>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setVariations([...variations, { label: '', linkedProductId: '' }])}
                          className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/20"
                        >
                          Add First Variation
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {variations.map((v, index) => (
                          <div key={index} className="flex flex-col md:flex-row gap-3 items-center bg-white dark:bg-gray-800/85 p-3 rounded-lg border border-emerald-100 dark:border-emerald-900/30 shadow-sm w-full">
                            <div className="flex-1 w-full min-w-0">
                              <SearchSelect
                                options={allProductsList}
                                value={v.linkedProductId}
                                onChange={(val) => {
                                  const newV = [...variations];
                                  newV[index].linkedProductId = val;
                                  setVariations(newV);
                                }}
                                placeholder="Select Target Product"
                              />
                            </div>
                            <div className="flex-1 w-full min-w-0">
                              <Input
                                placeholder="e.g. 32GB RAM, 1TB SSD"
                                value={v.label}
                                onChange={(e) => {
                                  const newV = [...variations];
                                  newV[index].label = e.target.value;
                                  setVariations(newV);
                                }}
                              />
                            </div>
                            <Button
                              type="button"
                              variant="danger"
                              onClick={() => setVariations(variations.filter((_, i) => i !== index))}
                              className="w-full md:w-auto"
                            >
                              Remove
                            </Button>
                          </div>
                        ))}
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setVariations([...variations, { label: '', linkedProductId: '' }])}
                          className="mt-2"
                        >
                          Add Variation
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Group 2: Available Models */}
                <div className="p-6 bg-gray-50/50 dark:bg-gray-800/10 rounded-xl border border-gray-200 dark:border-gray-700/50 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Available Models</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Link this product with other available models customers can compare or select</p>
                    </div>
                    {renderLayoutToggle('Display Layout', modelLayout, setModelLayout)}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">This Product's Available Model Label</label>
                      <Input
                        placeholder="e.g., 16GB RAM, 512GB SSD, Black Color"
                        value={modelLabel}
                        onChange={(e) => setModelLabel(e.target.value)}
                      />
                    </div>

                    {models.length === 0 ? (
                      <div className="flex flex-col items-center justify-center border border-dashed border-gray-300 dark:border-gray-700 rounded-xl p-8 bg-gray-50/20 dark:bg-gray-800/5">
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-4">No available models added yet</span>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setModels([...models, { label: '', linkedProductId: '' }])}
                        >
                          Add First Model
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {models.map((m, index) => (
                          <div key={index} className="flex flex-col md:flex-row gap-3 items-center bg-white dark:bg-gray-800/85 p-3 rounded-lg border border-gray-100 dark:border-gray-700/50 shadow-sm w-full">
                            <div className="flex-1 w-full min-w-0">
                              <SearchSelect
                                options={allProductsList}
                                value={m.linkedProductId}
                                onChange={(val) => {
                                  const newM = [...models];
                                  newM[index].linkedProductId = val;
                                  setModels(newM);
                                }}
                                placeholder="Select Target Model Product"
                              />
                            </div>
                            <div className="flex-1 w-full min-w-0">
                              <Input
                                placeholder="e.g. Core i7 Model"
                                value={m.label}
                                onChange={(e) => {
                                  const newM = [...models];
                                  newM[index].label = e.target.value;
                                  setModels(newM);
                                }}
                              />
                            </div>
                            <Button
                              type="button"
                              variant="danger"
                              onClick={() => setModels(models.filter((_, i) => i !== index))}
                              className="w-full md:w-auto"
                            >
                              Remove
                            </Button>
                          </div>
                        ))}
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setModels([...models, { label: '', linkedProductId: '' }])}
                          className="mt-2"
                        >
                          Add Model
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Group 3: Color Variations */}
                <div className="p-6 bg-purple-50/50 dark:bg-purple-950/10 rounded-xl border border-purple-200 dark:border-purple-800/30 text-purple-800 dark:text-purple-300 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-purple-900 dark:text-purple-200">Color Variations</h3>
                      <p className="text-xs text-purple-700 dark:text-purple-400 mt-0.5">Add different colors with their own images, prices, and stock levels</p>
                    </div>
                    {renderLayoutToggle('Display Layout', colorLayout, setColorLayout)}
                  </div>

                  <div className="space-y-4">
                    {colors.length === 0 ? (
                      <div className="flex flex-col items-center justify-center border border-dashed border-purple-300 dark:border-purple-800/50 rounded-xl p-8 bg-purple-50/20 dark:bg-purple-950/5">
                        <span className="text-xs font-medium text-purple-700 dark:text-purple-400 mb-4">No color variations added</span>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setColors([...colors, { color: '', image: '', price: '', stock: 0 }])}
                          className="border-purple-300 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-400 dark:hover:bg-purple-950/20"
                        >
                          Add First Color
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {colors.map((c, index) => (
                          <Card key={index} className="p-4 border-purple-100 dark:border-purple-900/30 bg-white dark:bg-gray-800/85">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                              <div className="space-y-3 lg:col-span-2">
                                <Input
                                  label="Color Name / Hex Code"
                                  placeholder="e.g. Midnight Black or #000000"
                                  value={c.color}
                                  onChange={(e) => {
                                    const newColors = [...colors];
                                    newColors[index].color = e.target.value;
                                    setColors(newColors);
                                  }}
                                />
                                <div className="grid grid-cols-2 gap-4">
                                  <Input
                                    label="Price (Override)"
                                    placeholder="Leave blank to use default"
                                    type="number"
                                    value={c.price || ''}
                                    onChange={(e) => {
                                      const newColors = [...colors];
                                      newColors[index].price = e.target.value;
                                      setColors(newColors);
                                    }}
                                  />
                                  <Input
                                    label="Stock Level"
                                    type="number"
                                    value={c.stock}
                                    onChange={(e) => {
                                      const newColors = [...colors];
                                      newColors[index].stock = e.target.value;
                                      setColors(newColors);
                                    }}
                                  />
                                </div>
                              </div>
                              <div className="w-full">
                                <label className="block text-sm font-semibold text-purple-800 dark:text-purple-300 mb-2">Color Image</label>
                                <ImageUpload
                                  value={c.image ? [c.image] : []}
                                  onChange={(val) => {
                                    const newColors = [...colors];
                                    newColors[index].image = Array.isArray(val) ? val[0] : val;
                                    setColors(newColors);
                                  }}
                                  multiple={false}
                                />
                              </div>
                            </div>
                            <div className="flex justify-end mt-4 pt-3 border-t border-purple-100 dark:border-purple-900/30">
                              <Button
                                type="button"
                                variant="danger"
                                onClick={() => setColors(colors.filter((_, i) => i !== index))}
                              >
                                Remove Color
                              </Button>
                            </div>
                          </Card>
                        ))}
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setColors([...colors, { color: '', image: '', price: '', stock: 0 }])}
                        >
                          Add Color
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Group 4: Windows or DOS Variations */}
                <div className="p-6 bg-sky-50/50 dark:bg-sky-950/10 rounded-xl border border-sky-200 dark:border-sky-800/30 text-sky-800 dark:text-sky-300 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-sky-900 dark:text-sky-200">Windows or DOS Variations</h3>
                      <p className="text-xs text-sky-700 dark:text-sky-400 mt-0.5">Add different OS options with their own images, prices, and stock levels</p>
                    </div>
                    {renderLayoutToggle('Display Layout', osLayout, setOsLayout)}
                  </div>

                  <div className="space-y-4">
                    {osOptions.length === 0 ? (
                      <div className="flex flex-col items-center justify-center border border-dashed border-sky-300 dark:border-sky-800/50 rounded-xl p-8 bg-sky-50/20 dark:bg-sky-950/5">
                        <span className="text-xs font-medium text-sky-700 dark:text-sky-400 mb-4">No Windows/DOS variations added</span>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setOsOptions([...osOptions, { name: '', image: '', price: '', stock: 0 }])}
                          className="border-sky-300 text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:text-sky-400 dark:hover:bg-sky-950/20"
                        >
                          Add First OS Option
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {osOptions.map((o, index) => (
                          <Card key={index} className="p-4 border-sky-100 dark:border-sky-900/30 bg-white dark:bg-gray-800/85">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                              <div className="space-y-3 lg:col-span-2">
                                <Input
                                  label="OS Name (e.g. Windows 11 Pro, FreeDOS)"
                                  placeholder="e.g. Windows 11 Home"
                                  value={o.name}
                                  onChange={(e) => {
                                    const newOs = [...osOptions];
                                    newOs[index].name = e.target.value;
                                    setOsOptions(newOs);
                                  }}
                                />
                                <div className="grid grid-cols-2 gap-4">
                                  <Input
                                    label="Price (Override)"
                                    placeholder="Leave blank to use default"
                                    type="number"
                                    value={o.price || ''}
                                    onChange={(e) => {
                                      const newOs = [...osOptions];
                                      newOs[index].price = e.target.value;
                                      setOsOptions(newOs);
                                    }}
                                  />
                                  <Input
                                    label="Stock Level"
                                    type="number"
                                    value={o.stock}
                                    onChange={(e) => {
                                      const newOs = [...osOptions];
                                      newOs[index].stock = e.target.value;
                                      setOsOptions(newOs);
                                    }}
                                  />
                                </div>
                              </div>
                              <div className="w-full">
                                <label className="block text-sm font-semibold text-sky-800 dark:text-sky-300 mb-2">OS Badge Image</label>
                                <ImageUpload
                                  value={o.image ? [o.image] : []}
                                  onChange={(val) => {
                                    const newOs = [...osOptions];
                                    newOs[index].image = Array.isArray(val) ? val[0] : val;
                                    setOsOptions(newOs);
                                  }}
                                  multiple={false}
                                />
                              </div>
                            </div>
                            <div className="flex justify-end mt-4 pt-3 border-t border-sky-100 dark:border-sky-900/30">
                              <Button
                                type="button"
                                variant="danger"
                                onClick={() => setOsOptions(osOptions.filter((_, i) => i !== index))}
                              >
                                Remove OS Option
                              </Button>
                            </div>
                          </Card>
                        ))}
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setOsOptions([...osOptions, { name: '', image: '', price: '', stock: 0 }])}
                        >
                          Add OS Option
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const returnState = location.state || (() => {
                    try {
                      const stored = localStorage.getItem('productsListState');
                      return stored ? JSON.parse(stored) : null;
                    } catch (e) {
                      return null;
                    }
                  })();
                  navigate('/products', { state: returnState });
                }}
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
