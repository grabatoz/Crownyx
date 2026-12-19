import { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, Upload, ChevronUp, ChevronDown, Link as LinkIcon } from '../icons';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import api from '../utils/api';
import { apiEndpoints, API_URL } from '../config/api';
import toast from 'react-hot-toast';

const getMediaFullUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  try {
    const base = API_URL || '';
    const origin = base
      ? new URL(base).origin
      : typeof globalThis !== 'undefined' && globalThis.location
        ? globalThis.location.origin
        : '';
    return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
  } catch {
    return path;
  }
};

const emptyPartner = () => ({
  name: '',
  logoUrl: '',
  linkUrl: '',
  backgroundColor: '#ffffff',
  logoFit: 'contain',
  isActive: true,
});

export const RetailPartners = () => {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [formData, setFormData] = useState(emptyPartner());
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, partner: null });
  const [fieldErrors, setFieldErrors] = useState({});
  const fileInputRef = useRef(null);

  const fetchPartners = async () => {
    try {
      setLoading(true);
      const response = await api.get(apiEndpoints.retailPartners.list);
      const res = response.data;
      const list = Array.isArray(res) ? res : (res?.data ?? res?.partners ?? []);
      setPartners([...list].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
    } catch (error) {
      console.error('Error fetching retail partners:', error);
      toast.error('Failed to load retail partners');
      setPartners([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, []);

  const openAdd = () => {
    setEditingPartner(null);
    setFormData(emptyPartner());
    setFieldErrors({});
    setFormOpen(true);
  };

  const openEdit = (partner) => {
    setEditingPartner(partner);
    setFieldErrors({});
    setFormData({
      name: partner.name || '',
      logoUrl: partner.logoUrl || '',
      linkUrl: partner.linkUrl || '',
      backgroundColor: partner.backgroundColor || '#ffffff',
      logoFit: partner.logoFit === 'cover' ? 'cover' : 'contain',
      isActive: partner.isActive ?? true,
    });
    setFormOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Store name is required.';
    if (!formData.logoUrl.trim()) errors.logoUrl = 'Logo is required. Upload a logo or paste a logo URL.';
    if (!formData.linkUrl.trim()) {
      errors.linkUrl = 'Store link is required.';
    } else if (!/^https?:\/\//i.test(formData.linkUrl.trim())) {
      errors.linkUrl = 'Link must start with http:// or https://';
    }
    if (!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(formData.backgroundColor.trim())) {
      errors.backgroundColor = 'Use a hex color like #ffffff.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      setSaving(true);
      const payload = {
        name: formData.name.trim(),
        logoUrl: formData.logoUrl.trim(),
        linkUrl: formData.linkUrl.trim(),
        backgroundColor: formData.backgroundColor.trim(),
        logoFit: formData.logoFit,
        isActive: formData.isActive,
      };
      if (editingPartner) {
        await api.patch(apiEndpoints.retailPartners.update(editingPartner.id), payload);
        toast.success('Partner updated');
      } else {
        await api.post(apiEndpoints.retailPartners.create, payload);
        toast.success('Partner added');
      }
      setFormOpen(false);
      setFieldErrors({});
      fetchPartners();
    } catch (error) {
      console.error('Error saving retail partner:', error);
      toast.error(error.response?.data?.message || 'Failed to save partner');
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file for the logo');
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
      const url = item?.url ?? res.data?.url ?? res.data?.mediaUrl ?? '';
      if (!url) throw new Error('Upload did not return a logo URL');
      setFormData((prev) => ({ ...prev, logoUrl: getMediaFullUrl(url) }));
      toast.success('Logo uploaded');
    } catch (error) {
      console.error('Logo upload error:', error);
      toast.error(error.response?.data?.message || 'Logo upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.partner) return;
    try {
      await api.delete(apiEndpoints.retailPartners.delete(deleteModal.partner.id));
      toast.success('Partner deleted');
      setDeleteModal({ isOpen: false, partner: null });
      fetchPartners();
    } catch (error) {
      console.error('Error deleting retail partner:', error);
      toast.error(error.response?.data?.message || 'Failed to delete partner');
    }
  };

  const movePartner = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= partners.length || reordering) return;
    const reordered = [...partners];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setPartners(reordered);
    try {
      setReordering(true);
      await api.put(apiEndpoints.retailPartners.reorder, {
        orderedIds: reordered.map((p) => p.id),
      });
      toast.success('Order updated');
    } catch (error) {
      console.error('Error reordering retail partners:', error);
      toast.error(error.response?.data?.message || 'Failed to update order');
      fetchPartners();
    } finally {
      setReordering(false);
    }
  };

  const previewLogo = getMediaFullUrl(formData.logoUrl.trim());

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 sm:text-3xl">Available At</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Manage the store logos, links and card colors shown in the landing page
            &ldquo;Available at&rdquo; section.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="w-4 h-4" />
          Add Partner
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[200px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
        </div>
      ) : partners.length === 0 ? (
        <Card>
          <div className="py-10 text-center">
            <p className="text-gray-600 dark:text-gray-400">
              No retail partners yet. Click &ldquo;Add Partner&rdquo; to add the first store
              (for example Amazon, Noon or Microless).
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {partners.map((partner, index) => (
            <Card key={partner.id} className="flex flex-col gap-4">
              <div
                className="flex h-20 items-center justify-center rounded-xl px-8 py-4 shadow-sm ring-1 ring-gray-900/5"
                style={{ backgroundColor: partner.backgroundColor || '#ffffff' }}
              >
                {partner.logoUrl ? (
                  <img
                    src={getMediaFullUrl(partner.logoUrl)}
                    alt={partner.name}
                    className={`h-14 w-28 ${partner.logoFit === 'cover' ? 'object-cover' : 'object-contain'}`}
                  />
                ) : (
                  <span className="text-xl font-bold text-gray-800">{partner.name}</span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-base font-semibold text-gray-900 dark:text-gray-100">
                    {partner.name}
                  </h2>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      partner.isActive
                        ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                        : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {partner.isActive ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <a
                  href={partner.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 flex items-center gap-1 truncate text-sm text-primary-600 hover:underline dark:text-primary-400"
                >
                  <LinkIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{partner.linkUrl}</span>
                </a>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Card color: {partner.backgroundColor || '#ffffff'}
                </p>
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-700">
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => movePartner(index, -1)}
                    disabled={index === 0 || reordering}
                    aria-label={`Move ${partner.name} up`}
                  >
                    <ChevronUp className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => movePartner(index, 1)}
                    disabled={index === partners.length - 1 || reordering}
                    aria-label={`Move ${partner.name} down`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(partner)}>
                    <Edit className="w-4 h-4" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                    onClick={() => setDeleteModal({ isOpen: true, partner })}
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingPartner ? 'Edit Partner' : 'Add Partner'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Store name"
            placeholder="e.g. Amazon"
            value={formData.name}
            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
            error={fieldErrors.name}
          />

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Logo image
            </label>
            <div
              className="flex h-20 items-center justify-center rounded-xl px-8 py-4 shadow-sm ring-1 ring-gray-900/5"
              style={{ backgroundColor: formData.backgroundColor || '#ffffff' }}
            >
              {previewLogo ? (
                <img
                  src={previewLogo}
                  alt={formData.name || 'Logo preview'}
                  className={`h-14 w-28 ${formData.logoFit === 'cover' ? 'object-cover' : 'object-contain'}`}
                />
              ) : (
                <span className="text-sm text-gray-500">Logo preview</span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-4 h-4" />
                Upload logo
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
              <span className="text-xs text-gray-500 dark:text-gray-400">
                or paste a logo URL below
              </span>
            </div>
            <div className="mt-2">
              <Input
                placeholder="https://.../logo.png"
                value={formData.logoUrl}
                onChange={(e) => setFormData((prev) => ({ ...prev, logoUrl: e.target.value }))}
                error={fieldErrors.logoUrl}
              />
            </div>
          </div>

          <Input
            label="Store link"
            placeholder="https://www.amazon.ae/stores/CROWNYX/..."
            value={formData.linkUrl}
            onChange={(e) => setFormData((prev) => ({ ...prev, linkUrl: e.target.value }))}
            error={fieldErrors.linkUrl}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Card background color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(formData.backgroundColor) ? formData.backgroundColor : '#ffffff'}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, backgroundColor: e.target.value }))
                  }
                  className="h-10 w-12 shrink-0 cursor-pointer rounded border border-gray-300 bg-white p-1 dark:border-gray-600 dark:bg-gray-800"
                  aria-label="Pick card background color"
                />
                <Input
                  value={formData.backgroundColor}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, backgroundColor: e.target.value }))
                  }
                  error={fieldErrors.backgroundColor}
                />
              </div>
            </div>

            <Select
              label="Logo fit"
              value={formData.logoFit}
              onChange={(e) => setFormData((prev) => ({ ...prev, logoFit: e.target.value }))}
            >
              <option value="contain">Fit inside card (contain)</option>
              <option value="cover">Fill card (cover)</option>
            </Select>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
              className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            Show on landing page
          </label>

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-gray-700">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingPartner ? 'Save changes' : 'Add partner'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, partner: null })}
        onConfirm={handleDelete}
        title="Delete partner"
        message={`Delete ${deleteModal.partner?.name || 'this partner'} from the "Available at" section? This cannot be undone.`}
        confirmText="Delete"
      />
    </div>
  );
};
