import { useState, useEffect } from 'react';
import { Check, X, Trash2, Plus, Edit, Image as ImageIcon, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { Textarea } from '../components/common/Textarea';
import { Select } from '../components/common/Select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/common/Table';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { ImageUpload } from '../components/common/ImageUpload';
import api from '../utils/api';
import { apiEndpoints, API_URL } from '../config/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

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

const emptyForm = () => ({
  productId: '',
  customerName: '',
  customerEmail: '',
  rating: 5,
  title: '',
  comment: '',
  images: [],
  status: 'PENDING',
});

const PAGE_SIZE = 10;

export const Reviews = () => {
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationMeta, setPaginationMeta] = useState({ total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, review: null });
  const [formOpen, setFormOpen] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [formData, setFormData] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearchTerm(searchInput);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, ratingFilter]);

  useEffect(() => {
    fetchReviews();
  }, [filter, ratingFilter, searchTerm, currentPage]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await api.get(apiEndpoints.products.list);
      const data = res.data;
      const list = Array.isArray(data) ? data : (data?.data || data?.products || []);
      setProducts(list);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const statusParam = filter === 'all' ? undefined : filter.toUpperCase();
      const ratingParam = ratingFilter === 'all' ? undefined : Number(ratingFilter);
      const response = await api.get(apiEndpoints.reviews.list, {
        params: {
          search: searchTerm || undefined,
          status: statusParam,
          rating: ratingParam,
          page: currentPage,
          limit: PAGE_SIZE,
        },
      });
      const res = response.data;
      const list = Array.isArray(res) ? res : (res?.data ?? res?.reviews ?? []);
      const meta = res?.meta;
      setReviews(list);
      if (meta && typeof meta.total === 'number') {
        setPaginationMeta({
          total: meta.total,
          page: meta.page ?? currentPage,
          limit: meta.limit ?? PAGE_SIZE,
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
      console.error('Error fetching reviews:', error);
      setReviews([]);
      setPaginationMeta({ total: 0, page: 1, limit: PAGE_SIZE, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditingReview(null);
    setFormData(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (review) => {
    setEditingReview(review);
    const images = review.images ?? (review.image ? [review.image] : []);
    setFormData({
      productId: review.productId || review.product?.id || '',
      customerName: review.customerName || '',
      customerEmail: review.customerEmail || '',
      rating: review.rating ?? 5,
      title: review.title || '',
      comment: review.comment || review.description || '',
      images: Array.isArray(images) ? images : [images],
      status: review.status || 'PENDING',
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        productId: formData.productId || undefined,
        customerName: formData.customerName.trim(),
        customerEmail: formData.customerEmail?.trim() || undefined,
        rating: Number(formData.rating) || 5,
        title: formData.title?.trim() || undefined,
        comment: formData.comment?.trim() || undefined,
        description: formData.comment?.trim() || undefined,
        images: (Array.isArray(formData.images) ? formData.images : []).map((img) =>
          typeof img === 'string' ? img : (img?.url ?? img)
        ),
        status: formData.status,
      };
      if (editingReview) {
        await api.patch(apiEndpoints.reviews.update(editingReview.id), payload);
        toast.success('Review updated');
      } else {
        await api.post(apiEndpoints.reviews.create, payload);
        toast.success('Review added');
      }
      setFormOpen(false);
      fetchReviews();
    } catch (error) {
      console.error('Error saving review:', error);
      toast.error(error.response?.data?.message || 'Failed to save review');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (reviewId) => {
    try {
      await api.put(apiEndpoints.reviews.approve(reviewId));
      toast.success('Review approved');
      fetchReviews();
    } catch (error) {
      console.error('Error approving review:', error);
      toast.error(error.response?.data?.message || 'Failed to approve');
    }
  };

  const handleReject = async (reviewId) => {
    try {
      await api.put(apiEndpoints.reviews.reject(reviewId));
      toast.success('Review rejected');
      fetchReviews();
    } catch (error) {
      console.error('Error rejecting review:', error);
      toast.error(error.response?.data?.message || 'Failed to reject');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(apiEndpoints.reviews.delete(deleteModal.review.id));
      toast.success('Review deleted successfully');
      setDeleteModal({ isOpen: false, review: null });
      fetchReviews();
    } catch (error) {
      console.error('Error deleting review:', error);
      toast.error(error.response?.data?.message || 'Failed to delete');
    }
  };

  const renderStars = (rating) => {
    return [...Array(5)].map((_, i) => (
      <span key={i} className={i < rating ? 'text-yellow-400' : 'text-gray-300'}>
        ★
      </span>
    ));
  };

  const total = paginationMeta.total;
  const totalPages = paginationMeta.totalPages;
  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Reviews</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Manage customer reviews</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="w-4 h-4" />
          Add Review
        </Button>
      </div>

      <Card>
        <div className="flex flex-wrap items-end gap-4 mb-4">
          <div className="relative flex-1 min-w-[200px] max-w-sm basis-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <Input
              placeholder="Search by customer, title, comment..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="w-[140px] flex-shrink-0">
            <Select
              label="Status"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full"
            >
              <option value="all">All status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </Select>
          </div>
          <div className="w-[140px] flex-shrink-0">
            <Select
              label="Rating"
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              className="w-full"
            >
              <option value="all">All ratings</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>
              ))}
            </Select>
          </div>
        </div>
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Image</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reviews.length === 0 ? (
                <TableRow>
                  <TableCell colSpan="8" className="text-center py-8 text-gray-500">
                    No reviews found
                  </TableCell>
                </TableRow>
              ) : (
                reviews.map((review) => {
                  const images = review.images ?? (review.image ? [review.image] : []);
                  const firstImage = Array.isArray(images) ? images[0] : images;
                  return (
                    <TableRow key={review.id}>
                      <TableCell>
                        {firstImage ? (
                          <img
                            src={getMediaFullUrl(firstImage)}
                            alt=""
                            className="w-10 h-10 rounded object-cover bg-gray-100 dark:bg-gray-700"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                            <ImageIcon className="w-5 h-5 text-gray-400" />
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{review.product?.name || '-'}</TableCell>
                      <TableCell>{review.customerName || '-'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">{renderStars(review.rating)}</div>
                      </TableCell>
                      <TableCell>{review.title || '-'}</TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {review.createdAt || review.date
                          ? format(new Date(review.createdAt || review.date), 'MMM dd, yyyy')
                          : '-'}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            review.status === 'APPROVED'
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : review.status === 'REJECTED'
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                          }`}
                        >
                          {review.status}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(review)}
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          {review.status === 'PENDING' && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleApprove(review.id)}
                                title="Approve"
                              >
                                <Check className="w-4 h-4 text-green-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleReject(review.id)}
                                title="Reject"
                              >
                                <X className="w-4 h-4 text-red-600" />
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteModal({ isOpen: true, review })}
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
        {!loading && totalPages > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {total === 0
                ? 'No results'
                : `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, total)} of ${total}`}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={!hasPrev}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={!hasNext}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingReview ? 'Edit Review' : 'Add Review'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Product"
              value={formData.productId}
              onChange={(e) => setFormData((prev) => ({ ...prev, productId: e.target.value }))}
            >
              <option value="">Select product (optional)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
            <div className="space-y-2">
              <Input
                label="Customer name *"
                value={formData.customerName}
                onChange={(e) => setFormData((prev) => ({ ...prev, customerName: e.target.value }))}
                placeholder="John Doe"
                required
              />
              <Input
                label="Customer email"
                value={formData.customerEmail}
                onChange={(e) => setFormData((prev) => ({ ...prev, customerEmail: e.target.value }))}
                type="email"
                placeholder="john@example.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Rating *</label>
              <Select
                value={String(formData.rating)}
                onChange={(e) => setFormData((prev) => ({ ...prev, rating: Number(e.target.value) }))}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>
                ))}
              </Select>
            </div>
            <Select
              label="Status"
              value={formData.status}
              onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
            >
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </Select>
          </div>

          <Input
            label="Review title"
            value={formData.title}
            onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Great product!"
          />

          <Textarea
            label="Comment"
            value={formData.comment}
            onChange={(e) => setFormData((prev) => ({ ...prev, comment: e.target.value }))}
            placeholder="Write your review..."
            rows={3}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Images</label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Upload one or more images for this review.</p>
            <ImageUpload
              value={formData.images}
              onChange={(val) => setFormData((prev) => ({ ...prev, images: Array.isArray(val) ? val : val ? [val] : [] }))}
              multiple
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingReview ? 'Update Review' : 'Add Review'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, review: null })}
        onConfirm={handleDelete}
        title="Delete Review"
        message="Are you sure you want to delete this review? This action cannot be undone."
      />
    </div>
  );
};
