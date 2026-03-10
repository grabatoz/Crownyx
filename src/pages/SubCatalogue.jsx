import { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, Upload, Image as ImageIcon, Video, Search, ChevronLeft, ChevronRight } from '../icons';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { Textarea } from '../components/common/Textarea';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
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

const emptyItem = () => ({
  catalogueId: '',
  title: '',
  titleAr: '',
  description: '',
  descriptionAr: '',
  coverImage: '',
  coverImageId: null,
  mediaType: 'image',
  displayOrder: 0,
  isActive: true,
});

export const SubCatalogue = () => {
  const [items, setItems] = useState([]);
  const [catalogues, setCatalogues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(emptyItem());
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, item: null });
  const coverInputRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCatalogue, setFilterCatalogue] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationMeta, setPaginationMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [fieldErrors, setFieldErrors] = useState({});
  const pageSize = 10;

  const fetchCatalogues = async () => {
    try {
      const response = await api.get(apiEndpoints.catalogue.list, { params: { limit: 100 } });
      const res = response.data;
      const list = Array.isArray(res) ? res : (res?.data ?? res?.items ?? []);
      setCatalogues(list);
    } catch (error) {
      console.error('Error fetching catalogues:', error);
    }
  };

  const fetchItems = async (params = {}) => {
    try {
      setLoading(true);
      const page = params.page ?? currentPage;
      const limit = params.limit ?? pageSize;
      const search = params.search ?? searchTerm;
      const status = params.status ?? filterStatus;
      const catalogueId = params.catalogueId ?? filterCatalogue;
      const response = await api.get(apiEndpoints.subCatalogue.list, {
        params: {
          search: search || undefined,
          status: status === 'all' ? undefined : status,
          catalogueId: catalogueId === 'all' ? undefined : catalogueId,
          page,
          limit,
        },
      });
      const res = response.data;
      const list = Array.isArray(res) ? res : (res?.data ?? []);
      const meta = res?.meta;
      setItems(list);
      if (meta && typeof meta.total === 'number') {
        setPaginationMeta({
          total: meta.total,
          page: meta.page ?? page,
          limit: meta.limit ?? limit,
          totalPages: meta.totalPages ?? 1,
        });
      } else {
        setPaginationMeta({
          total: list.length,
          page: 1,
          limit: list.length || 1,
          totalPages: list.length ? 1 : 0,
        });
      }
    } catch (error) {
      console.error('Error fetching sub-catalogue items:', error);
      toast.error('Failed to load sub-catalogue items');
      setItems([]);
      setPaginationMeta({ total: 0, page: 1, limit: pageSize, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalogues();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearchTerm(searchInput);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, filterCatalogue]);

  useEffect(() => {
    fetchItems({ page: currentPage, search: searchTerm, status: filterStatus, catalogueId: filterCatalogue });
  }, [currentPage, searchTerm, filterStatus, filterCatalogue]);

  const refetch = () => {
    fetchItems({ page: currentPage, search: searchTerm, status: filterStatus, catalogueId: filterCatalogue });
  };

  const openAdd = () => {
    setEditingItem(null);
    setFormData(emptyItem());
    setFieldErrors({});
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setFieldErrors({});
    setFormData({
      catalogueId: item.catalogueId || item.catalogue?.id || '',
      title: item.title || '',
      titleAr: item.titleAr || '',
      description: item.description || '',
      descriptionAr: item.descriptionAr || '',
      coverImage: item.coverImage || '',
      coverImageId: item.coverImageId || null,
      mediaType: item.mediaType || 'image',
      displayOrder: item.displayOrder ?? 0,
      isActive: item.isActive ?? true,
    });
    setFormOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.catalogueId?.trim()) errors.catalogueId = 'Parent catalogue is required.';
    if (!formData.title?.trim()) errors.title = 'Title is required.';
    if (!formData.coverImage?.trim()) errors.coverImage = 'Media is required. Upload an image, GIF, or video.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      setSaving(true);
      const payload = {
        catalogueId: formData.catalogueId.trim(),
        title: formData.title.trim(),
        titleAr: formData.titleAr?.trim() || undefined,
        description: formData.description?.trim() || undefined,
        descriptionAr: formData.descriptionAr?.trim() || undefined,
        coverImage: formData.coverImage.trim(),
        mediaType: formData.mediaType,
        displayOrder: Number(formData.displayOrder) || 0,
        isActive: formData.isActive,
      };
      if (editingItem) {
        await api.patch(apiEndpoints.subCatalogue.update(editingItem.id), payload);
        toast.success('Sub-catalogue item updated');
      } else {
        await api.post(apiEndpoints.subCatalogue.create, payload);
        toast.success('Sub-catalogue item added');
      }
      setFormOpen(false);
      setFieldErrors({});
      refetch();
    } catch (error) {
      console.error('Error saving sub-catalogue item:', error);
      toast.error(error.response?.data?.message || 'Failed to save sub-catalogue item');
    } finally {
      setSaving(false);
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      toast.error('Please select an image, GIF, or video file');
      return;
    }

    try {
      setUploadingCover(true);
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);
      const res = await api.post(apiEndpoints.media.upload, formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = res.data?.data ?? res.data;
      const item = Array.isArray(data) ? data[0] : data;
      const id = item?.id ?? null;
      const url = item?.url ?? res.data?.url ?? res.data?.mediaUrl ?? '';
      const fullUrl = getMediaFullUrl(url);
      setFormData((prev) => ({
        ...prev,
        coverImage: fullUrl,
        coverImageId: id,
        mediaType: isVideo ? 'video' : 'image',
      }));
      setFieldErrors((prev) => ({ ...prev, coverImage: undefined }));
      toast.success('File uploaded');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.item) return;
    try {
      await api.delete(apiEndpoints.subCatalogue.delete(deleteModal.item.id));
      toast.success('Sub-catalogue item deleted');
      setDeleteModal({ isOpen: false, item: null });
      refetch();
    } catch (error) {
      console.error('Error deleting sub-catalogue item:', error);
      toast.error(error.response?.data?.message || 'Failed to delete sub-catalogue item');
    }
  };

  const displayItems = Array.isArray(items) ? items : [];
  const { total, page: metaPage, limit: metaLimit, totalPages } = paginationMeta;
  const startItem = total === 0 ? 0 : (metaPage - 1) * metaLimit + 1;
  const endItem = Math.min(metaPage * metaLimit, total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 sm:text-3xl">Sub Catalogue</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Manage sub-catalogue items. Each sub-catalogue belongs to a parent catalogue.
          </p>
        </div>
        <Button onClick={openAdd} className="w-full sm:w-auto">
          <Plus className="w-4 h-4" />
          Add Sub Catalogue Item
        </Button>
      </div>

      <Card className="p-0 overflow-hidden shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="px-4 py-4 sm:px-6 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex-1 min-w-0 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
              <Input
                placeholder="Search by title or description..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-3 flex-shrink-0 flex-wrap sm:flex-nowrap">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400 whitespace-nowrap">Filter:</span>
              <div className="w-full sm:w-[180px] min-w-0">
                <Select
                  value={filterCatalogue}
                  onChange={(e) => setFilterCatalogue(e.target.value)}
                >
                  <option value="all">All catalogues</option>
                  {catalogues.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.title}</option>
                  ))}
                </Select>
              </div>
              <div className="w-full sm:w-[140px] min-w-0">
                <Select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">All status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </Select>
              </div>
            </div>
          </div>
        </div>
        {loading ? (
          <div className="p-16 text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" aria-hidden="true" />
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Loading sub-catalogue items…</p>
          </div>
        ) : (
          <>
          <div className="overflow-x-auto bg-white dark:bg-gray-800">
          <table className="min-w-[700px] w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-36">Media</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider min-w-[140px]">Title</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider min-w-[100px]">Title (عربي)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider min-w-[120px]">Catalogue</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider min-w-[120px] max-w-[200px]">Description</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-16">Order</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-20">Active</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {displayItems.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-16 text-center">
                    <p className="text-gray-600 dark:text-gray-300 font-medium">
                      {total === 0 && !loading
                        ? 'No sub-catalogue items yet'
                        : 'No matching items'}
                    </p>
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                      {total === 0 && !loading
                        ? 'Click "Add Sub Catalogue Item" to create your first sub-catalogue entry.'
                        : 'Try adjusting your search or filter.'}
                    </p>
                  </td>
                </tr>
              ) : (
                displayItems.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="w-32 h-28 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 flex items-center justify-center shrink-0 border border-gray-200 dark:border-gray-600">
                        {item.mediaType === 'video' ? (
                          <Video className="w-6 h-6 text-gray-400" />
                        ) : item.coverImage ? (
                          <img
                            src={getMediaFullUrl(item.coverImage)}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-gray-400" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100 max-w-[180px]">
                      <span className="line-clamp-2 break-words">{item.title || '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 max-w-[120px] truncate" dir="rtl" title={item.titleAr || ''}>
                      {item.titleAr || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 max-w-[140px] truncate">
                      {item.catalogue?.title || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 max-w-[200px] truncate">
                      {item.description || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-gray-600 dark:text-gray-400">{item.displayOrder}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium ${item.isActive ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'}`}>
                        {item.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(item)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600" aria-label="Edit">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteModal({ isOpen: true, item })}
                          className="p-2 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                          aria-label="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>

          {total > 0 && (
            <div className="px-4 py-3 sm:px-6 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50 dark:bg-gray-800/50">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Showing <span className="font-medium text-gray-900 dark:text-gray-200">{startItem}</span>–<span className="font-medium text-gray-900 dark:text-gray-200">{endItem}</span> of <span className="font-medium text-gray-900 dark:text-gray-200">{total}</span> items
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={metaPage <= 1}
                  className="px-4"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                <span className="text-sm text-gray-500 dark:text-gray-400 min-w-[4rem] text-center tabular-nums">
                  Page {metaPage} of {totalPages || 1}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages || 1, p + 1))}
                  disabled={metaPage >= (totalPages || 1)}
                  className="px-4"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
          </>
        )}
      </Card>

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingItem ? 'Edit Sub Catalogue Item' : 'Add Sub Catalogue Item'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            <span className="text-red-600 dark:text-red-400 font-medium">*</span> Required: Parent catalogue, Title, Media. All other fields are optional.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="w-full">
                <Select
                  label="Parent Catalogue (required)"
                  id="sub-catalogue-parent"
                  value={formData.catalogueId}
                  onChange={(e) => { setFormData({ ...formData, catalogueId: e.target.value }); setFieldErrors((prev) => ({ ...prev, catalogueId: undefined })); }}
                  className={fieldErrors.catalogueId ? 'border-red-500' : ''}
                  error={fieldErrors.catalogueId}
                >
                  <option value="">Select catalogue…</option>
                  {catalogues.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.title}</option>
                  ))}
                </Select>
              </div>

              <Input
                label="Title (required)"
                value={formData.title}
                onChange={(e) => { setFormData({ ...formData, title: e.target.value }); setFieldErrors((prev) => ({ ...prev, title: undefined })); }}
                placeholder="e.g. USB-C Cables"
                required
                error={fieldErrors.title}
                aria-invalid={!!fieldErrors.title}
              />
              <Textarea
                label="Description (optional)"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="A brief description"
                rows={3}
              />

              <div className="border-t border-gray-200 dark:border-gray-700 pt-5">
                <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4">Arabic (عربي)</h4>
                <div className="space-y-4">
                  <Input
                    label="Title (Arabic) (optional)"
                    value={formData.titleAr}
                    onChange={(e) => setFormData({ ...formData, titleAr: e.target.value })}
                    placeholder="e.g. كابلات USB-C"
                    dir="rtl"
                  />
                  <Textarea
                    label="Description (Arabic) (optional)"
                    value={formData.descriptionAr}
                    onChange={(e) => setFormData({ ...formData, descriptionAr: e.target.value })}
                    placeholder="وصف مختصر"
                    rows={3}
                    dir="rtl"
                  />
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-5">
                <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">Media — Image, GIF, or Video (required)</h4>
                <div className="flex flex-wrap gap-2 items-center">
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*,.gif,video/mp4,video/quicktime"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={uploadingCover}
                  >
                    <Upload className="w-4 h-4" />
                    {uploadingCover ? 'Uploading…' : 'Upload image, GIF or video'}
                  </Button>
                  <span className="text-sm text-gray-500 dark:text-gray-400">or paste URL below</span>
                </div>
                <Input
                  label="Media URL (required)"
                  className="mt-2"
                  value={formData.coverImage}
                  onChange={(e) => { setFormData({ ...formData, coverImage: e.target.value }); setFieldErrors((prev) => ({ ...prev, coverImage: undefined })); }}
                  placeholder="https://... or /uploads/..."
                  error={fieldErrors.coverImage}
                  aria-invalid={!!fieldErrors.coverImage}
                />
              </div>

              <Input
                label="Display order (optional)"
                type="number"
                min={0}
                value={formData.displayOrder}
                onChange={(e) => setFormData({ ...formData, displayOrder: e.target.value })}
              />

              <div>
                <label htmlFor="sub-catalogue-active" className="flex items-center gap-2">
                  <input
                    id="sub-catalogue-active"
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active (show on website)</span>
                </label>
              </div>
            </div>

            <div className="min-h-[200px]">
              <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">Media preview</h4>
              {formData.coverImage ? (
                <div className="relative group h-full min-h-[200px] border-2 border-dashed rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800">
                  {formData.mediaType === 'video' ? (
                    <video
                      src={getMediaFullUrl(formData.coverImage)}
                      className="w-full h-full min-h-[200px] object-contain"
                      muted
                      playsInline
                    />
                  ) : (
                    <img
                      src={getMediaFullUrl(formData.coverImage)}
                      alt="Media preview"
                      className="w-full h-full min-h-[200px] object-contain"
                    />
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2 text-red-600 bg-white/90 dark:bg-gray-800/90 hover:bg-white dark:hover:bg-gray-800"
                    onClick={async () => {
                      await deleteMediaOnRemove(formData.coverImageId ? { id: formData.coverImageId, url: formData.coverImage } : formData.coverImage);
                      setFormData((prev) => ({ ...prev, coverImage: '', coverImageId: null }));
                      setFieldErrors((prev) => ({ ...prev, coverImage: undefined }));
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="h-full min-h-[200px] border-2 border-dashed rounded-lg flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400">
                  <ImageIcon className="h-12 w-12 mb-2" />
                  <p className="text-sm">No media uploaded</p>
                  <p className="text-xs mt-1">Upload or paste URL on the left</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-6 mt-6 border-t border-gray-200 dark:border-gray-700">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" loading={saving} className="w-full sm:w-auto">
              {editingItem ? 'Update Item' : 'Add Item'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, item: null })}
        onConfirm={handleDelete}
        title="Delete sub-catalogue item"
        message={`Delete "${deleteModal.item?.title}"? This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
};
