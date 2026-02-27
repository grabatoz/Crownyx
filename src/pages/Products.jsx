import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, Search, Copy, Upload, FileSpreadsheet } from 'lucide-react';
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
import { parseExcelFile, mapRowsToProducts, resolveCatalogueIdByTitle } from '../utils/excelParser';

export const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [catalogues, setCatalogues] = useState([]);
  const [filterCatalogue, setFilterCatalogue] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, product: null });
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkPayloads, setBulkPayloads] = useState([]);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const bulkInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCatalogues();
    fetchProducts();
  }, []);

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

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await api.get(apiEndpoints.products.list);
      const data = response.data;
      const productsArray = Array.isArray(data) ? data : (data?.data || data?.products || []);
      setProducts(productsArray);
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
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
      const { payloads } = mapRowsToProducts(rows, headers);
      setBulkPayloads(payloads);
      toast.success(`Parsed ${rows.length} row(s). Review and click Import.`);
    } catch (err) {
      console.error('Excel parse error:', err);
      toast.error('Failed to parse Excel file');
      setBulkFile(null);
      setBulkPayloads([]);
    }
  };

  const buildBulkPayload = (p, catalogueId) => {
    const specifications = Array.isArray(p.specifications) && p.specifications.length > 0
      ? p.specifications
      : undefined;
    const featureDetails = Array.isArray(p.featureDetails) && p.featureDetails.length > 0
      ? p.featureDetails.filter((f) => f.image)
      : undefined;
    return {
      name: (p.name || '').trim(),
      sku: (p.sku || '').trim(),
      price: Number(p.price) || 0,
      discount: Number(p.discount) || 0,
      catalogueId,
      brand: (p.brand || '').trim() || undefined,
      tagline: (p.tagline || '').trim() || undefined,
      description: (p.description || '').trim() || undefined,
      status: p.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
      ...(specifications && { specifications }),
      ...(featureDetails && { featureDetails }),
    };
  };

  const handleBulkImport = async () => {
    const toCreate = bulkPayloads.filter((p) => {
      const hasName = (p.name || '').trim();
      const hasSku = (p.sku || '').trim();
      const hasPrice = p.price != null && Number(p.price) > 0;
      const catalogueId = resolveCatalogueIdByTitle(catalogues, p.catalogueTitle);
      return hasName && hasSku && hasPrice && catalogueId;
    });
    if (toCreate.length === 0) {
      const invalidCount = bulkPayloads.filter((p) => {
        const catalogueId = resolveCatalogueIdByTitle(catalogues, p.catalogueTitle);
        return !catalogueId && (p.catalogueTitle || '').trim();
      }).length;
      if (invalidCount > 0) {
        toast.error(`Catalogue title must match an existing catalogue. ${invalidCount} row(s) have unknown catalogue.`);
      } else {
        toast.error('No valid rows to import. Each row needs Name, SKU, Price, and a matching Catalogue title.');
      }
      return;
    }
    setBulkImporting(true);
    setBulkResult(null);
    let created = 0;
    const errors = [];
    try {
      for (const p of toCreate) {
        const catalogueId = resolveCatalogueIdByTitle(catalogues, p.catalogueTitle);
        const payload = buildBulkPayload(p, catalogueId);
        try {
          await api.post(apiEndpoints.products.create, payload);
          created++;
        } catch (err) {
          errors.push({ row: p._sourceRow || (bulkPayloads.indexOf(p) + 2), message: err.response?.data?.message || err.message || 'Failed' });
        }
      }
      setBulkResult({ created, failed: errors.length, errors });
      if (created > 0) {
        toast.success(`Imported ${created} product(s).`);
        fetchProducts();
      }
      if (errors.length > 0) {
        toast.error(`${errors.length} row(s) failed. See details below.`);
      }
    } finally {
      setBulkImporting(false);
    }
  };

  const getValidBulkCount = () => {
    return bulkPayloads.filter((p) => {
      const hasName = (p.name || '').trim();
      const hasSku = (p.sku || '').trim();
      const hasPrice = p.price != null && Number(p.price) > 0;
      const catalogueId = resolveCatalogueIdByTitle(catalogues, p.catalogueTitle);
      return hasName && hasSku && hasPrice && catalogueId;
    }).length;
  };

  const isBulkRowValid = (p) => {
    const hasName = (p.name || '').trim();
    const hasSku = (p.sku || '').trim();
    const hasPrice = p.price != null && Number(p.price) > 0;
    const catalogueId = resolveCatalogueIdByTitle(catalogues, p.catalogueTitle);
    return hasName && hasSku && hasPrice && catalogueId;
  };

  const filteredProducts = (Array.isArray(products) ? products : []).filter((product) => {
    const matchesSearch =
      !searchTerm ||
      product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCatalogue =
      filterCatalogue === 'all' || product.catalogueId === filterCatalogue;
    const matchesStatus =
      filterStatus === 'all' || product.status === filterStatus;
    return matchesSearch && matchesCatalogue && matchesStatus;
  });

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
            Bulk upload (Excel)
          </Button>
          <Button onClick={() => navigate('/products/new')}>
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
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="w-[160px]">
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
            <div className="w-[140px]">
              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All status</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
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
                <TableHead>Catalogue</TableHead>
                <TableHead>Price</TableHead>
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
                filteredProducts.map((product) => (
                  <TableRow key={product.id}>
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
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell>
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {product.catalogue?.title || '—'}
                      </span>
                    </TableCell>
                    <TableCell>
                      {Number(product.price).toFixed(2)} {Number(product.discount) > 0 && (
                        <span className="text-red-600 line-through text-sm ml-2">
                          {((Number(product.price) * 100) / (100 - Number(product.discount))).toFixed(2)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          product.status === 'PUBLISHED'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                        }`}
                      >
                        {product.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/products/${product.id}`)}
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
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal
        isOpen={bulkUploadOpen}
        onClose={() => setBulkUploadOpen(false)}
        title="Bulk upload products (Excel)"
        size="xl"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Upload an Excel file (.xlsx or .xls). First row = headers. Supported columns: <strong>Name</strong>, <strong>SKU</strong>, <strong>Price</strong>, <strong>Catalogue</strong> (must match existing), Discount, Brand, Tagline, Description, Status. <strong>Specifications</strong>: Label:Value|Label2:Value2. <strong>Feature Details</strong>: image URLs separated by |, or Title||Description||ImageURL||| for next block.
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
                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Name</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300">SKU</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Catalogue</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Price</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Valid</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-600">
                      {bulkPayloads.map((p, idx) => {
                        const valid = isBulkRowValid(p);
                        return (
                          <tr key={`bulk-row-${idx}-${(p.sku || '').slice(0, 20)}`} className={valid ? '' : 'bg-amber-50 dark:bg-amber-900/20'}>
                            <td className="px-3 py-2 text-gray-600 dark:text-gray-400">{idx + 1}</td>
                            <td className="px-3 py-2 font-medium text-gray-900 dark:text-gray-100 max-w-[140px] truncate" title={p.name}>{p.name || '—'}</td>
                            <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{p.sku || '—'}</td>
                            <td className="px-3 py-2 text-gray-600 dark:text-gray-400 max-w-[120px] truncate" title={p.catalogueTitle}>{p.catalogueTitle || '—'}</td>
                            <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{Number(p.price).toFixed(2)}</td>
                            <td className="px-3 py-2">{valid ? '✓' : 'Missing or invalid'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Rows with Name, SKU, Price, and a matching Catalogue title will be imported. Others are skipped.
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
                  disabled={bulkImporting || getValidBulkCount() === 0}
                >
                  Import {getValidBulkCount()} product(s)
                </Button>
              </div>
            </>
          )}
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
