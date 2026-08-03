import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus, Edit, Trash2, Search, Copy, Upload, FileSpreadsheet, ChevronLeft, ChevronRight } from '../icons';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/common/Table';
import { Card } from '../components/common/Card';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { Modal } from '../components/common/Modal';
import api from '../utils/api';
import { apiEndpoints } from '../config/api';
import toast from 'react-hot-toast';

export const Products = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const navigateState = location.state || (() => {
    try {
      const stored = localStorage.getItem('productsListState');
      return stored ? JSON.parse(stored) : {};
    } catch (e) {
      return {};
    }
  })();

  console.log('Products render. navigateState:', navigateState, 'currentPage:', currentPage);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(navigateState.search || '');
  const [catalogues, setCatalogues] = useState([]);
  const [subCatalogues, setSubCatalogues] = useState([]);
  const [filterCatalogue, setFilterCatalogue] = useState(navigateState.filterCatalogue || 'all');
  const [filterSubCatalogue, setFilterSubCatalogue] = useState(navigateState.filterSubCatalogue || 'all');
  const [filterStatus, setFilterStatus] = useState(navigateState.filterStatus || 'all');
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, product: null });
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const bulkInputRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(navigateState.page || 1);
  const [searchInput, setSearchInput] = useState(navigateState.search || '');
  const [paginationMeta, setPaginationMeta] = useState(null);
  const pageSize = 10;

  const [highlightedProductId, setHighlightedProductId] = useState(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('lastUpdatedProduct');
      if (stored) {
        const { id, timestamp } = JSON.parse(stored);
        const ageInMs = Date.now() - timestamp;
        const twentyFourHoursInMs = 24 * 60 * 60 * 1000;
        if (ageInMs >= 0 && ageInMs < twentyFourHoursInMs) {
          setHighlightedProductId(id);
          const remainingTime = twentyFourHoursInMs - ageInMs;
          const timer = setTimeout(() => {
            setHighlightedProductId(null);
          }, remainingTime);
          return () => clearTimeout(timer);
        } else {
          localStorage.removeItem('lastUpdatedProduct');
        }
      }
    } catch (e) {
      console.error('Failed to parse lastUpdatedProduct from localStorage', e);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('productsListState', JSON.stringify({
      page: currentPage,
      filterCatalogue,
      filterSubCatalogue,
      filterStatus,
      search: searchInput
    }));
  }, [currentPage, filterCatalogue, filterSubCatalogue, filterStatus, searchInput]);

  useEffect(() => {
    fetchCatalogues();
    fetchSubCatalogues();
  }, []);

  // Debounce search input for API calls
  useEffect(() => {
    const t = setTimeout(() => {
      setSearchTerm(searchInput.trim());
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    fetchProducts();
  }, [searchTerm, filterCatalogue, filterSubCatalogue, filterStatus, currentPage]);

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

  const fetchProducts = async () => {
    console.log('fetchProducts called. currentPage:', currentPage, 'searchTerm:', searchTerm);
    try {
      setLoading(true);
      const response = await api.get(apiEndpoints.products.list, {
        params: {
          search: searchTerm || undefined,
          catalogueId: filterCatalogue === 'all' ? undefined : filterCatalogue,
          subCatalogueId: filterSubCatalogue === 'all' ? undefined : filterSubCatalogue,
          status: filterStatus === 'all' ? undefined : filterStatus,
          page: currentPage,
          limit: pageSize,
        },
      });
      const data = response.data;
      const productsArray = Array.isArray(data) ? data : (data?.data || data?.products || []);
      const meta = data?.meta;
      setProducts(productsArray);
      if (meta && typeof meta.total === 'number') {
        setPaginationMeta({ total: meta.total, page: meta.page ?? currentPage, limit: meta.limit ?? pageSize, totalPages: meta.totalPages ?? 1 });
      } else {
        setPaginationMeta(null);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
      setPaginationMeta(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(apiEndpoints.products.delete(deleteModal.product.id));
      toast.success('Product deleted successfully');
      setDeleteModal({ isOpen: false, product: null });
      fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      toast.error(error.response?.data?.message || 'Failed to delete product');
    }
  };

  const handleDuplicate = async (product) => {
    try {
      await api.post(apiEndpoints.products.duplicate(product.id));
      toast.success('Product duplicated');
      fetchProducts();
    } catch (error) {
      console.error('Error duplicating product:', error);
      toast.error(error.response?.data?.message || 'Failed to duplicate product');
    }
  };

  const handleBulkFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const name = (file.name || '').toLowerCase();
    if (!name.endsWith('.xlsx') && !name.endsWith('.xls') && !name.endsWith('.csv')) {
      toast.error('Please upload a spreadsheet file (.xlsx, .xls, or .csv)');
      return;
    }
    setBulkFile(file);
    setBulkResult(null);
  };

  const handleBulkImport = async () => {
    if (!bulkFile) {
      toast.error('Please select a file first');
      return;
    }
    setBulkImporting(true);
    setBulkResult(null);
    try {
      const formData = new FormData();
      formData.append('file', bulkFile);
      const res = await api.post(apiEndpoints.products.bulkImport, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = res.data || {};
      const created = data.created ?? 0;
      const failed = data.failed ?? 0;
      const errors = data.errors ?? [];
      setBulkResult({ created, failed, errors });
      if (created > 0) {
        toast.success(`Imported ${created} product(s).`);
        fetchProducts();
      }
      if (failed > 0) {
        toast.error(`${failed} row(s) failed. See details below.`);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to import';
      toast.error(msg);
      setBulkResult({ created: 0, failed: 1, errors: [{ row: 1, message: msg }] });
    } finally {
      setBulkImporting(false);
    }
  };

  // When API returns pagination meta, use it; otherwise filter and paginate client-side
  const filteredProducts = (Array.isArray(products) ? products : []).filter((product) => {
    if (paginationMeta) return true; // Server already filtered
    const matchesSearch =
      !searchTerm ||
      (product.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.sku || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCatalogue =
      filterCatalogue === 'all' || product.catalogueId === filterCatalogue || product.catalogue?.id === filterCatalogue;
    const matchesSubCatalogue =
      filterSubCatalogue === 'all' || product.subCatalogueId === filterSubCatalogue || product.subCatalogue?.id === filterSubCatalogue;
    const matchesStatus =
      filterStatus === 'all' || product.status === filterStatus;
    return matchesSearch && matchesCatalogue && matchesSubCatalogue && matchesStatus;
  });

  const total = paginationMeta?.total ?? filteredProducts.length;
  const totalPages = paginationMeta?.totalPages ?? Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const paginatedProducts = paginationMeta
    ? filteredProducts
    : filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const startItem = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, total);



  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Products</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Manage your product catalog</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setBulkUploadOpen(true)}>
            <FileSpreadsheet className="w-4 h-4" />
            Bulk upload (Excel/CSV)
          </Button>
          <Button onClick={() => navigate('/products/new', {
            state: {
              page: currentPage,
              filterCatalogue,
              filterSubCatalogue,
              filterStatus,
              search: searchInput
            }
          })}>
            <Plus className="w-4 h-4" />
            Add Product
          </Button>
        </div>
      </div>

      <Card>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search by name or SKU..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
            <div className="w-[160px]">
              <Select
                value={filterCatalogue}
                onChange={(e) => {
                  setFilterCatalogue(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="all">All catalogues</option>
                {catalogues.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.title}</option>
                ))}
              </Select>
            </div>
            <div className="w-[180px]">
              <Select
                value={filterSubCatalogue}
                onChange={(e) => {
                  setFilterSubCatalogue(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="all">All sub catalogues</option>
                {subCatalogues.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.catalogue?.title ? `${sub.catalogue.title} › ${sub.title}` : sub.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-[140px]">
              <Select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="all">All status</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="COMING_SOON">Coming soon</option>
              </Select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Catalogue / Sub Catalogue</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan="7" className="text-center py-8 text-gray-500">
                    No products found
                  </TableCell>
                </TableRow>
              ) : (
                paginatedProducts.map((product) => {
                  const isHighlighted = product.id === highlightedProductId;
                  return (
                    <TableRow
                      key={product.id}
                      className={isHighlighted ? 'bg-green-50/80 dark:bg-green-950/30 hover:bg-green-100/80 dark:hover:bg-green-950/50' : ''}
                    >
                      <TableCell>
                        {product.images?.[0]?.url ? (
                          <img
                            src={product.images[0].url}
                            alt={product.name}
                            className="w-16 h-16 object-cover rounded"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded flex items-center justify-center">
                            <span className="text-xs text-gray-400">No image</span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell
                        className="font-medium max-w-[200px] truncate"
                        title={product.name || ''}
                      >
                        <div className="flex items-center gap-2">
                          <span className="truncate">{product.name}</span>
                          {isHighlighted && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-green-100 text-green-800 dark:bg-green-900/60 dark:text-green-200 border border-green-200 dark:border-green-800/80 animate-pulse flex-shrink-0">
                              Updated
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[140px] truncate" title={product.sku}>{product.sku}</TableCell>
                      <TableCell className="whitespace-nowrap font-medium text-gray-900 dark:text-gray-100">
                        {product.price != null && product.price !== '' ? (
                          <span>
                            AED {Number(product.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            {product.discount > 0 && (
                              <span className="ml-1.5 text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/50 dark:text-red-400 px-1.5 py-0.5 rounded">
                                -{product.discount}%
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400 dark:text-gray-500 italic">Price on request</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {(product.subCatalogueId || product.subCatalogue?.id)
                            ? [product.subCatalogue?.catalogue?.title || product.catalogue?.title, product.subCatalogue?.title].filter(Boolean).join(' › ') || '—'
                            : product.catalogue?.title || '—'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            product.status === 'PUBLISHED'
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : product.status === 'COMING_SOON'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                          }`}
                        >
                          {product.status === 'COMING_SOON' ? 'Coming soon' : product.status}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/products/${product.id}`, {
                              state: {
                                page: currentPage,
                                filterCatalogue,
                                filterSubCatalogue,
                                filterStatus,
                                search: searchInput
                              }
                            })}
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDuplicate(product)}
                            title="Duplicate"
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteModal({ isOpen: true, product })}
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

        {!loading && total > 0 && (
          <div className="px-4 py-3 sm:px-6 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50 dark:bg-gray-800/50">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Showing <span className="font-medium text-gray-900 dark:text-gray-200">{startItem}</span>–<span className="font-medium text-gray-900 dark:text-gray-200">{endItem}</span> of <span className="font-medium text-gray-900 dark:text-gray-200">{total}</span> products
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="px-4"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              <span className="text-sm text-gray-500 dark:text-gray-400 min-w-[4rem] text-center tabular-nums">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="px-4"
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal
        isOpen={bulkUploadOpen}
        onClose={() => setBulkUploadOpen(false)}
        title="Bulk upload products (Excel or CSV)"
        size="xl"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Row 1 = headers. Core: <strong>name</strong>, <strong>sku</strong>, <strong>price</strong>, <strong>catalogue</strong> / <strong>sub_catalogue</strong> (id or title). Other: discount, brand, tagline, description, detailed_description, status, is_featured, has_detail_page, cta_link. Single columns: <strong>specifications</strong> pattern <code>Label: Value;Label: Value</code> (fills the Specifications tab); <strong>key_features</strong> pattern <code>string;string</code>. Optional: <strong>fd_1_title</strong>/<strong>fd_1_description</strong>. Example: backend <code className="text-xs">docs/product-bulk-import.example.csv</code>.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={bulkInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,text/csv,application/vnd.ms-excel"
              onChange={handleBulkFileChange}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => bulkInputRef.current?.click()}
            >
              <Upload className="w-4 h-4" />
              {bulkFile ? bulkFile.name : 'Choose .xlsx, .xls, or .csv'}
            </Button>
            <Button
              onClick={handleBulkImport}
              loading={bulkImporting}
              disabled={bulkImporting || !bulkFile}
            >
              Upload and import
            </Button>
          </div>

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
          <div className="flex justify-end pt-2">
            <Button variant="outline" onClick={() => setBulkUploadOpen(false)}>Close</Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, product: null })}
        onConfirm={handleDelete}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteModal.product?.name}"? This action cannot be undone.`}
      />
    </div>
  );
};
