import { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, Upload, Image as ImageIcon, Video, Search, ChevronLeft, ChevronRight, FileSpreadsheet } from 'lucide-react';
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
import { parseExcelFile, mapRowsToCarousel } from '../utils/excelParser';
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

const emptySlide = () => ({
  title: '',
  titleAr: '',
  subTitle: '',
  subTitleAr: '',
  description: '',
  descriptionAr: '',
  primaryCtaText: '',
  primaryCtaTextAr: '',
  primaryCtaLink: '',
  secondaryCtaText: '',
  secondaryCtaTextAr: '',
  secondaryCtaLink: '',
  mediaType: 'image',
  mediaUrl: '',
  mediaUrlId: null,
  displayOrder: 0,
  isActive: true,
});

export const Carousel = () => {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState(null);
  const [formData, setFormData] = useState(emptySlide());
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, slide: null });
  const fileInputRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filterMediaType, setFilterMediaType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationMeta, setPaginationMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [fieldErrors, setFieldErrors] = useState({});
  const pageSize = 10;

  // Bulk upload state
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkPayloads, setBulkPayloads] = useState([]);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const bulkInputRef = useRef(null);

  const fetchSlides = async (params = {}) => {
    try {
      setLoading(true);
      const page = params.page ?? currentPage;
      const limit = params.limit ?? pageSize;
      const search = params.search ?? searchTerm;
      const mediaType = params.mediaType ?? filterMediaType;
      const status = params.status ?? filterStatus;
      const response = await api.get(apiEndpoints.carousel.list, {
        params: {
          search: search || undefined,
          mediaType: mediaType === 'all' ? undefined : mediaType,
          status: status === 'all' ? undefined : status,
          page,
          limit,
        },
      });
      const res = response.data;
      const list = Array.isArray(res) ? res : (res?.data ?? res?.slides ?? []);
      const meta = res?.meta;
      setSlides(list);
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
      console.error('Error fetching carousel slides:', error);
      toast.error('Failed to load carousel slides');
      setSlides([]);
      setPaginationMeta({ total: 0, page: 1, limit: pageSize, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setSearchTerm(searchInput);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterMediaType, filterStatus]);

  useEffect(() => {
    fetchSlides({ page: currentPage, search: searchTerm, mediaType: filterMediaType, status: filterStatus });
  }, [currentPage, searchTerm, filterMediaType, filterStatus]);

  const refetch = () => {
    fetchSlides({ page: currentPage, search: searchTerm, mediaType: filterMediaType, status: filterStatus });
  };

  const openAdd = () => {
    setEditingSlide(null);
    setFormData(emptySlide());
    setFieldErrors({});
    setFormOpen(true);
  };

  const openEdit = (slide) => {
    setEditingSlide(slide);
    setFieldErrors({});
    setFormData({
      title: slide.title || '',
      titleAr: slide.titleAr || '',
      subTitle: slide.subTitle || '',
      subTitleAr: slide.subTitleAr || '',
      description: slide.description || '',
      descriptionAr: slide.descriptionAr || '',
      primaryCtaText: slide.primaryCtaText || '',
      primaryCtaTextAr: slide.primaryCtaTextAr || '',
      primaryCtaLink: slide.primaryCtaLink || '',
      secondaryCtaText: slide.secondaryCtaText || '',
      secondaryCtaTextAr: slide.secondaryCtaTextAr || '',
      secondaryCtaLink: slide.secondaryCtaLink || '',
      mediaType: slide.mediaType || 'image',
      mediaUrl: slide.mediaUrl || '',
      mediaUrlId: slide.mediaUrlId || null,
      displayOrder: slide.displayOrder ?? 0,
      isActive: slide.isActive ?? true,
    });
    setFormOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.title?.trim()) errors.title = 'Title is required.';
    if (!formData.mediaUrl?.trim()) errors.mediaUrl = 'Media is required. Upload an image/video or paste a URL.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      setSaving(true);
      const payload = {
        title: formData.title.trim(),
        titleAr: formData.titleAr?.trim() || undefined,
        subTitle: formData.subTitle?.trim() || undefined,
        subTitleAr: formData.subTitleAr?.trim() || undefined,
        description: formData.description?.trim() || undefined,
        descriptionAr: formData.descriptionAr?.trim() || undefined,
        primaryCtaText: formData.primaryCtaText?.trim() || undefined,
        primaryCtaTextAr: formData.primaryCtaTextAr?.trim() || undefined,
        primaryCtaLink: formData.primaryCtaLink?.trim() || undefined,
        secondaryCtaText: formData.secondaryCtaText?.trim() || undefined,
        secondaryCtaTextAr: formData.secondaryCtaTextAr?.trim() || undefined,
        secondaryCtaLink: formData.secondaryCtaLink?.trim() || undefined,
        mediaType: formData.mediaType,
        mediaUrl: formData.mediaUrl.trim(),
        displayOrder: Number(formData.displayOrder) || 0,
        isActive: formData.isActive,
      };
      if (editingSlide) {
        await api.patch(apiEndpoints.carousel.update(editingSlide.id), payload);
        toast.success('Slide updated');
      } else {
        await api.post(apiEndpoints.carousel.create, payload);
        toast.success('Slide added');
      }
      setFormOpen(false);
      setFieldErrors({});
      refetch();
    } catch (error) {
      console.error('Error saving slide:', error);
      toast.error(error.response?.data?.message || 'Failed to save slide');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadClick = (mediaType) => {
    setFormData((prev) => ({ ...prev, mediaType }));
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isImage && !isVideo) {
      toast.error('Please select an image or video file');
      return;
    }

    try {
      setUploading(true);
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
        mediaUrl: fullUrl,
        mediaUrlId: id,
        mediaType: isVideo ? 'video' : 'image',
      }));
      toast.success('File uploaded');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.slide) return;
    try {
      await api.delete(apiEndpoints.carousel.delete(deleteModal.slide.id));
      toast.success('Slide deleted');
      setDeleteModal({ isOpen: false, slide: null });
      refetch();
    } catch (error) {
      console.error('Error deleting slide:', error);
      toast.error(error.response?.data?.message || 'Failed to delete slide');
    }
  };

  const openBulkUpload = () => {
    setBulkFile(null);
    setBulkPayloads([]);
    setBulkResult(null);
    setBulkUploadOpen(true);
  };

  const handleBulkFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const name = (file.name || '').toLowerCase();
    if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) {
      toast.error('Please upload an Excel file (.xlsx or .xls)');
      return;
    }
    try {
      setBulkFile(file);
      setBulkResult(null);
      const { headers, rows } = await parseExcelFile(file);
      if (!rows.length) {
        toast.error('No data rows found in the file');
        setBulkPayloads([]);
        return;
      }
      const { payloads } = mapRowsToCarousel(rows, headers);
      setBulkPayloads(payloads);
      toast.success(`Parsed ${rows.length} row(s). Review and click Import.`);
    } catch (err) {
      console.error('Excel parse error:', err);
      toast.error('Failed to parse Excel file');
      setBulkFile(null);
      setBulkPayloads([]);
    }
  };

  const handleBulkImport = async () => {
    const toCreate = bulkPayloads.filter(
      (p) => (p.title?.trim()) && (p.mediaUrl?.trim())
    );
    if (toCreate.length === 0) {
      toast.error('No valid rows to import. Each row needs Title and Media URL.');
      return;
    }
    setBulkImporting(true);
    setBulkResult(null);
    let created = 0;
    const errors = [];
    try {
      for (let i = 0; i < toCreate.length; i++) {
        const p = toCreate[i];
        const payload = {
          title: p.title.trim(),
          titleAr: p.titleAr || undefined,
          subTitle: p.subTitle || undefined,
          subTitleAr: p.subTitleAr || undefined,
          description: p.description || undefined,
          descriptionAr: p.descriptionAr || undefined,
          primaryCtaText: p.primaryCtaText || undefined,
          primaryCtaTextAr: p.primaryCtaTextAr || undefined,
          primaryCtaLink: p.primaryCtaLink || undefined,
          secondaryCtaText: p.secondaryCtaText || undefined,
          secondaryCtaTextAr: p.secondaryCtaTextAr || undefined,
          secondaryCtaLink: p.secondaryCtaLink || undefined,
          mediaType: p.mediaType || 'image',
          mediaUrl: p.mediaUrl.trim(),
          displayOrder: Number(p.displayOrder) || 0,
          isActive: p.isActive !== false,
        };
        try {
          await api.post(apiEndpoints.carousel.create, payload);
          created++;
        } catch (err) {
          errors.push({ row: i + 2, message: err.response?.data?.message || err.message || 'Failed' });
        }
      }
      setBulkResult({ created, failed: errors.length, errors });
      if (created > 0) {
        toast.success(`Imported ${created} slide(s).`);
        refetch();
      }
      if (errors.length > 0) {
        toast.error(`${errors.length} row(s) failed. See details below.`);
      }
    } finally {
      setBulkImporting(false);
    }
  };

  const displaySlides = Array.isArray(slides) ? slides : [];
  const { total, page: metaPage, limit: metaLimit, totalPages } = paginationMeta;
  const startItem = total === 0 ? 0 : (metaPage - 1) * metaLimit + 1;
  const endItem = Math.min(metaPage * metaLimit, total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 sm:text-3xl">Carousel</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Manage hero carousel slides for the landing page.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={openBulkUpload} className="w-full sm:w-auto">
            <FileSpreadsheet className="w-4 h-4" />
            Bulk upload (Excel)
          </Button>
          <Button onClick={openAdd} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" />
            Add Slide
          </Button>
        </div>
      </div>

      <Card className="p-0 overflow-hidden shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="px-4 py-4 sm:px-6 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex-1 min-w-0 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
              <Input
                placeholder="Search by title or sub-title..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-3 flex-shrink-0 flex-wrap sm:flex-nowrap">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400 whitespace-nowrap">Filters:</span>
              <div className="flex gap-2 w-full sm:w-auto">
                <div className="w-[50%] sm:w-[140px] min-w-0">
                  <Select
                    value={filterMediaType}
                    onChange={(e) => setFilterMediaType(e.target.value)}
                  >
                    <option value="all">All types</option>
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </Select>
                </div>
                <div className="w-[50%] sm:w-[140px] min-w-0">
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
        </div>
        {loading ? (
          <div className="p-16 text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" aria-hidden="true" />
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Loading slides…</p>
          </div>
        ) : (
          <>
          <div className="overflow-x-auto bg-white dark:bg-gray-800">
          <table className="min-w-[700px] w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-24">Preview</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider min-w-[140px]">Title</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider min-w-[100px]">Title (عربي)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider min-w-[120px] max-w-[200px]">Sub-title</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-20">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-16">Order</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-20">Active</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {displaySlides.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-16 text-center">
                    <p className="text-gray-600 dark:text-gray-300 font-medium">
                      {total === 0 && !loading
                        ? 'No slides yet'
                        : 'No matching slides'}
                    </p>
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                      {total === 0 && !loading
                        ? 'Click "Add Slide" to create your first carousel slide.'
                        : 'Try adjusting your search or filters.'}
                    </p>
                  </td>
                </tr>
              ) : (
                displaySlides.map((slide) => (
                  <tr key={slide.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="w-16 h-12 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 flex items-center justify-center shrink-0 border border-gray-200 dark:border-gray-600">
                        {slide.mediaType === 'video' ? (
                          <Video className="w-6 h-6 text-gray-400" />
                        ) : slide.mediaUrl ? (
                          <img
                            src={getMediaFullUrl(slide.mediaUrl)}
                            alt={slide.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-gray-400" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100 max-w-[180px]">
                      <span className="line-clamp-2 break-words">{slide.title || '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 max-w-[120px] truncate" dir="rtl" title={slide.titleAr || ''}>
                      {slide.titleAr || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 max-w-[200px] truncate">
                      {slide.subTitle || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="capitalize text-sm text-gray-700 dark:text-gray-300">{slide.mediaType}</span>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-gray-600 dark:text-gray-400">{slide.displayOrder}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium ${slide.isActive ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'}`}>
                        {slide.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(slide)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600" aria-label="Edit slide">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteModal({ isOpen: true, slide })}
                          className="p-2 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                          aria-label="Delete slide"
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
                Showing <span className="font-medium text-gray-900 dark:text-gray-200">{startItem}</span>–<span className="font-medium text-gray-900 dark:text-gray-200">{endItem}</span> of <span className="font-medium text-gray-900 dark:text-gray-200">{total}</span> slides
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
        title={editingSlide ? 'Edit Slide' : 'Add Slide'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            <span className="text-red-600 dark:text-red-400 font-medium">*</span> Required: Title, Media (image or video). All other fields are optional.
          </p>
          <div className="space-y-4">
            <Input
              label="Title (required)"
              value={formData.title}
              onChange={(e) => { setFormData({ ...formData, title: e.target.value }); setFieldErrors((prev) => ({ ...prev, title: undefined })); }}
              placeholder="e.g. Premium Pro Series"
              required
              error={fieldErrors.title}
              aria-invalid={!!fieldErrors.title}
            />
            <Input
              label="Sub-title (optional)"
              value={formData.subTitle}
              onChange={(e) => setFormData({ ...formData, subTitle: e.target.value })}
              placeholder="e.g. Next-Generation Performance"
            />
            <Textarea
              label="Description (optional)"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Optional body text for the slide"
              rows={3}
            />
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-5">
            <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4">Arabic (عربي)</h4>
            <div className="space-y-4">
              <Input
                label="Title (Arabic) (optional)"
                value={formData.titleAr}
                onChange={(e) => setFormData({ ...formData, titleAr: e.target.value })}
                placeholder="e.g. سلسلة برو المميزة"
                dir="rtl"
              />
              <Input
                label="Sub-title (Arabic) (optional)"
                value={formData.subTitleAr}
                onChange={(e) => setFormData({ ...formData, subTitleAr: e.target.value })}
                placeholder="e.g. أداء الجيل القادم"
                dir="rtl"
              />
              <Textarea
                label="Description (Arabic) (optional)"
                value={formData.descriptionAr}
                onChange={(e) => setFormData({ ...formData, descriptionAr: e.target.value })}
                placeholder="Optional body text in Arabic"
                rows={3}
                dir="rtl"
              />
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-5">
            <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4">Buttons (CTA)</h4>
            <div className="space-y-4">
              <p className="text-xs text-gray-500 dark:text-gray-400 -mt-2">Primary button (optional)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Primary button text (optional)"
                  value={formData.primaryCtaText}
                  onChange={(e) => setFormData({ ...formData, primaryCtaText: e.target.value })}
                  placeholder="e.g. Explore Product"
                />
                <Input
                  label="Primary button text Arabic (optional)"
                  value={formData.primaryCtaTextAr}
                  onChange={(e) => setFormData({ ...formData, primaryCtaTextAr: e.target.value })}
                  placeholder="e.g. استكشف المنتج"
                  dir="rtl"
                />
              </div>
              <Input
                label="Primary button link (optional)"
                value={formData.primaryCtaLink}
                onChange={(e) => setFormData({ ...formData, primaryCtaLink: e.target.value })}
                placeholder="e.g. /catalogue or https://..."
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">Secondary button (optional)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Secondary button text (optional)"
                  value={formData.secondaryCtaText}
                  onChange={(e) => setFormData({ ...formData, secondaryCtaText: e.target.value })}
                  placeholder="e.g. Learn More"
                />
                <Input
                  label="Secondary button text Arabic (optional)"
                  value={formData.secondaryCtaTextAr}
                  onChange={(e) => setFormData({ ...formData, secondaryCtaTextAr: e.target.value })}
                  placeholder="e.g. اعرف المزيد"
                  dir="rtl"
                />
              </div>
              <Input
                label="Secondary button link (optional)"
                value={formData.secondaryCtaLink}
                onChange={(e) => setFormData({ ...formData, secondaryCtaLink: e.target.value })}
                placeholder="e.g. /about or https://..."
              />
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-5">
            <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">Media (image or video) (required)</h4>
            <div className="flex flex-wrap gap-2 items-center">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleUploadClick('image')}
                disabled={uploading}
              >
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading…' : 'Upload image or video'}
              </Button>
              <span className="text-sm text-gray-500 dark:text-gray-400">or paste URL below</span>
            </div>
            <Input
              label="Media URL (required)"
              className="mt-2"
              value={formData.mediaUrl}
              onChange={(e) => { setFormData({ ...formData, mediaUrl: e.target.value }); setFieldErrors((prev) => ({ ...prev, mediaUrl: undefined })); }}
              placeholder="https://... or /uploads/..."
              error={fieldErrors.mediaUrl}
              aria-invalid={!!fieldErrors.mediaUrl}
            />
            {formData.mediaUrl && (
              <div className="mt-2 flex items-start gap-2">
                <div className="rounded overflow-hidden bg-gray-100 dark:bg-gray-700 max-w-xs flex-1">
                  {formData.mediaType === 'video'
                    ? (
                      <video
                        src={getMediaFullUrl(formData.mediaUrl)}
                        className="w-full h-24 object-cover"
                        muted
                        playsInline
                      />
                      )
                    : (
                      <img
                        src={getMediaFullUrl(formData.mediaUrl)}
                        alt="Preview"
                        className="w-full h-24 object-cover"
                      />
                      )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-600 shrink-0"
                  onClick={async () => {
                    await deleteMediaOnRemove(formData.mediaUrlId ? { id: formData.mediaUrlId, url: formData.mediaUrl } : formData.mediaUrl);
                    setFormData((prev) => ({ ...prev, mediaUrl: '', mediaUrlId: null }));
                    setFieldErrors((prev) => ({ ...prev, mediaUrl: undefined }));
                  }}
                >
                  Remove
                </Button>
              </div>
            )}
          </div>

          <Select
            label="Media type (optional)"
            value={formData.mediaType}
            onChange={(e) => setFormData({ ...formData, mediaType: e.target.value })}
          >
            <option value="image">Image</option>
            <option value="video">Video</option>
          </Select>

          <Input
            label="Display order (optional)"
            type="number"
            min={0}
            value={formData.displayOrder}
            onChange={(e) => setFormData({ ...formData, displayOrder: e.target.value })}
          />

          <div>
            <label htmlFor="carousel-active" className="flex items-center gap-2">
              <input
                id="carousel-active"
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active (show on carousel)</span>
            </label>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-6 mt-6 border-t border-gray-200 dark:border-gray-700">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" loading={saving} className="w-full sm:w-auto">
              {editingSlide ? 'Update Slide' : 'Add Slide'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, slide: null })}
        onConfirm={handleDelete}
        title="Delete slide"
        message={`Delete "${deleteModal.slide?.title}"? This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />

      <Modal
        isOpen={bulkUploadOpen}
        onClose={() => setBulkUploadOpen(false)}
        title="Bulk upload carousel (Excel)"
        size="xl"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Upload an Excel file (.xlsx or .xls). First row = headers. Supported columns: <strong>Title</strong>, Title (Arabic), Sub-title, Description, Media URL, Media Type, Primary CTA Text/Link, Secondary CTA Text/Link, Display Order, Active.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={bulkInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleBulkFileChange}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => bulkInputRef.current?.click()}
            >
              <Upload className="w-4 h-4" />
              {bulkFile ? bulkFile.name : 'Choose Excel file'}
            </Button>
          </div>

          {bulkPayloads.length > 0 && (
            <>
              <div className="border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
                <div className="max-h-64 overflow-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-600 text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300">#</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Title</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Sub-title</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Valid</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-600">
                      {bulkPayloads.map((p, idx) => {
                        const valid = (p.title?.trim()) && (p.mediaUrl?.trim());
                        return (
                          <tr key={`bulk-row-${idx}-${(p.title || '').slice(0, 20)}`} className={valid ? '' : 'bg-amber-50 dark:bg-amber-900/20'}>
                            <td className="px-3 py-2 text-gray-600 dark:text-gray-400">{idx + 1}</td>
                            <td className="px-3 py-2 font-medium text-gray-900 dark:text-gray-100 max-w-[200px] truncate" title={p.title}>{p.title || '—'}</td>
                            <td className="px-3 py-2 text-gray-600 dark:text-gray-400 max-w-[160px] truncate" title={p.subTitle}>{p.subTitle || '—'}</td>
                            <td className="px-3 py-2">{valid ? '✓' : 'Missing required'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Rows with Title and Media URL will be imported. Others are skipped.
              </p>
              {bulkResult && (
                <div className="rounded-lg border border-gray-200 dark:border-gray-600 p-4 bg-gray-50 dark:bg-gray-800/50">
                  <p className="font-medium text-gray-900 dark:text-gray-100">Result: {bulkResult.created} created, {bulkResult.failed} failed.</p>
                  {bulkResult.errors?.length > 0 && (
                    <ul className="mt-2 text-sm text-red-600 dark:text-red-400 list-disc list-inside">
                      {bulkResult.errors.slice(0, 10).map((e) => (
                        <li key={`err-${e.row}-${e.message}`}>Row {e.row}: {e.message}</li>
                      ))}
                      {bulkResult.errors.length > 10 && <li>… and {bulkResult.errors.length - 10} more</li>}
                    </ul>
                  )}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setBulkUploadOpen(false)}>Close</Button>
                <Button
                  onClick={handleBulkImport}
                  loading={bulkImporting}
                  disabled={bulkImporting || bulkPayloads.filter((p) => (p.title?.trim()) && (p.mediaUrl?.trim())).length === 0}
                >
                  Import {bulkPayloads.filter((p) => (p.title?.trim()) && (p.mediaUrl?.trim())).length} slide(s)
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};
