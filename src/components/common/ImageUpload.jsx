import { useState, useRef, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';
import api from '../../utils/api';
import { apiEndpoints, API_URL } from '../../config/api';
import toast from 'react-hot-toast';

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

export const ImageUpload = ({ value, onChange, multiple = false, maxSize = 5 * 1024 * 1024, accept = 'image/*' }) => {
  const normalizeValue = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) {
      return val.map(item => typeof item === 'string' ? item : (item.url || item));
    }
    return [typeof val === 'string' ? val : (val.url || val)];
  };

  const [previews, setPreviews] = useState(() => normalizeValue(value));
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setPreviews(normalizeValue(value));
  }, [value]);

  const handleFiles = async (files) => {
    const fileArray = Array.from(files);
    const validFiles = fileArray.filter(file => {
      if (file.size > maxSize) {
        toast.error(`File ${file.name} is too large. Max size is ${maxSize / 1024 / 1024}MB`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of validFiles) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await api.post(apiEndpoints.media.upload, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        const url = res.data?.url ?? res.data?.mediaUrl ?? '';
        const fullUrl = getMediaFullUrl(url);
        uploadedUrls.push(fullUrl);
      }
      const newPreviews = multiple ? [...previews, ...uploadedUrls] : [uploadedUrls[0]];
      setPreviews(newPreviews);
      onChange(multiple ? newPreviews : newPreviews[0]);
      toast.success(uploadedUrls.length > 1 ? `${uploadedUrls.length} files uploaded` : 'File uploaded');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const removeImage = (index) => {
    const newPreviews = previews.filter((_, i) => i !== index);
    setPreviews(newPreviews);
    onChange(multiple ? newPreviews : newPreviews[0] || null);
  };

  return (
    <div className="space-y-4">
      <div
        className={cn(
          'border-2 border-dashed rounded-lg p-8 text-center transition-colors',
          dragActive
            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900'
            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
          className="hidden"
        />
        {uploading ? (
          <div className="py-4">
            <Loader2 className="mx-auto h-10 w-10 text-primary-500 animate-spin" />
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">Uploading…</p>
          </div>
        ) : (
          <>
            <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
            <div className="mt-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn btn-primary"
              >
                <Upload className="w-4 h-4" />
                Choose Files
              </button>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                or drag and drop
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                PNG, JPG, GIF up to {maxSize / 1024 / 1024}MB
              </p>
            </div>
          </>
        )}
      </div>

      {previews.length > 0 && (
        <div className={cn('grid gap-4', multiple ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-1')}>
          {previews.map((preview, index) => (
            <div key={index} className="relative group">
              <img
                src={preview}
                alt={`Preview ${index + 1}`}
                className="w-full h-32 object-cover rounded-lg"
              />
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
