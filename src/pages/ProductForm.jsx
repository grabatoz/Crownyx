import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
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
  const [detailedDescription, setDetailedDescription] = useState('');
  const [specifications, setSpecifications] = useState(['']);
  const [keyFeatures, setKeyFeatures] = useState([{ label: '', value: '' }]);
  const [featureDetails, setFeatureDetails] = useState([{ mode: 'imageText', title: '', description: '', image: '' }]);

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
    },
  });

  useEffect(() => {
    fetchCatalogues();
    fetchSubCatalogues();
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
      if (hasSubCatalogue) {
        setValue('catalogueId', '');
      } else {
        setValue('subCatalogueId', '');
      }
      
      setImages(product.images || []);
      setDetailedDescription(product.detailedDescription || '');
      setSpecifications(
        product.keyFeatures?.length
          ? product.keyFeatures.map((kf) => (typeof kf === 'string' ? kf : kf?.value ?? ''))
          : ['']
      );
      setKeyFeatures(product.specifications?.length ? product.specifications.map((s) => ({ label: s.label || '', value: s.value || '' })) : [{ label: '', value: '' }]);
      setFeatureDetails(product.featureDetails?.length ? product.featureDetails.map((fd) => ({ mode: fd.mode || 'imageText', title: fd.title || '', description: fd.description || '', image: fd.image || '' })) : [{ mode: 'imageText', title: '', description: '', image: '' }]);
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

  const tabs = [
    { id: 'basic', label: 'Basic Info' },
    { id: 'images', label: 'Images' },
    { id: 'description', label: 'Description' },
    { id: 'specs', label: 'Key Features' },
    { id: 'keyFeatures', label: 'Specifications' },
    { id: 'featureDetails', label: 'Feature Details' },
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
                  <option value="COMING_SOON">Coming soon</option>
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
                  acceptVideo={true}
                />
              </div>
            )}

            {activeTab === 'description' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Detailed Description
                </label>
                <SimpleRichTextEditor
                  value={detailedDescription}
                  onChange={setDetailedDescription}
                />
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
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Add technical specifications for this product (e.g. Material, Dimensions). Same structure: Label + Value.
                </p>
                {keyFeatures.map((kf, index) => (
                  <div key={index} className="grid grid-cols-2 gap-4">
                    <Input
                      placeholder="Label"
                      value={kf.label}
                      onChange={(e) => {
                        const newKf = [...keyFeatures];
                        newKf[index].label = e.target.value;
                        setKeyFeatures(newKf);
                      }}
                    />
                    <div className="flex gap-2">
                      <Input
                        placeholder="Value"
                        value={kf.value}
                        onChange={(e) => {
                          const newKf = [...keyFeatures];
                          newKf[index].value = e.target.value;
                          setKeyFeatures(newKf);
                        }}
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
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setKeyFeatures([...keyFeatures, { label: '', value: '' }])}
                >
                  Add Specification
                </Button>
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
