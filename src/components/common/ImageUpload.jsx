import { useState, useRef, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, Loader2, Star } from '../../icons';
import { cn } from '../../utils/cn';
import api from '../../utils/api';
import { apiEndpoints, API_URL } from '../../config/api';
import toast from 'react-hot-toast';
import { deleteMediaOnRemove, isUploadedFile } from '../../utils/mediaUtils';

const getMediaFullUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('blob:')) return path;
  try {
    const base = API_URL || '';
    const origin = base ? new URL(base).origin : (typeof globalThis !== 'undefined' && globalThis.location ? globalThis.location.origin : '');
    return `${origin}${path}`;
  } catch {
    return path;
  }
};

const toItem = (val) => {
  if (!val) return null;
  if (typeof val === 'string') return { id: null, url: val };
  return { id: val.id || null, url: val.url || val };
};

const fromItem = (item) => {
  if (!item) return null;
  return item.id ? { id: item.id, url: item.url } : item.url;
};

const isVideoUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const u = url.toLowerCase();
  return /\.(mp4|webm|ogg|mov)(\?|$)/i.test(u) || u.includes('/video/');
};

const uploadZoneContent = ({ uploading, fileInputRef, maxSize, handleFiles, handleDrag, handleDrop, dragActive, allowVideo }) => (
  <div
    className={cn(
      'border-2 border-dashed rounded-lg p-6 text-center transition-colors min-h-[200px] flex flex-col items-center justify-center',
      dragActive
        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900'
        : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
    )}
    onDragEnter={handleDrag}
    onDragLeave={handleDrag}
    onDragOver={handleDrag}
    onDrop={handleDrop}
  >
    {uploading ? (
      <>
        <Loader2 className="mx-auto h-10 w-10 text-primary-500 animate-spin" />
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">Uploading…</p>
      </>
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
            {allowVideo ? 'PNG, JPG, GIF, MP4, WebM (images 5MB, videos 50MB)' : `PNG, JPG, GIF up to ${maxSize / 1024 / 1024}MB`}
          </p>
        </div>
      </>
    )}
  </div>
);


export const ImageUpload = ({ value, onChange, multiple = false, maxSize = 5 * 1024 * 1024, videoMaxSize = 50 * 1024 * 1024, accept, acceptVideo = false, splitLayout = false, leftSlot = null }) => {
  const resolvedAccept = accept ?? (acceptVideo ? 'image/*,video/*' : 'image/*');
  const effectiveMaxSize = (file) => (acceptVideo && file?.type?.startsWith('video/') ? videoMaxSize : maxSize);
  const normalizeValue = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) {
      return val.map((item) => (typeof item === 'string' ? { id: null, url: item } : { id: item.id || null, url: item.url || item }));
    }
    return [toItem(val)];
  };

  const [previews, setPreviews] = useState(() => normalizeValue(value));
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removingIndex, setRemovingIndex] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setPreviews(normalizeValue(value));
  }, [value]);

  const handleFiles = async (files) => {
    const fileArray = Array.from(files);
    const validFiles = fileArray.filter((file) => {
      const limit = effectiveMaxSize(file);
      if (file.size > limit) {
        toast.error(`File ${file.name} is too large. Max size is ${limit / 1024 / 1024}MB`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setUploading(true);
    try {
      const uploaded = [];
      for (const file of validFiles) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await api.post(apiEndpoints.media.upload, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        const data = res.data?.data ?? res.data;
        const item = Array.isArray(data) ? data[0] : data;
        const id = item?.id ?? null;
        const url = item?.url ?? res.data?.url ?? res.data?.mediaUrl ?? '';
        const fullUrl = getMediaFullUrl(url);
        uploaded.push({ id, url: fullUrl });
      }
      const newPreviews = multiple ? [...previews, ...uploaded] : [uploaded[0]];
      setPreviews(newPreviews);
      onChange(multiple ? newPreviews.map(fromItem) : fromItem(newPreviews[0]));
      toast.success(uploaded.length > 1 ? `${uploaded.length} files uploaded` : 'File uploaded');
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
    if (e.dataTransfer.files?.[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const removeImage = async (index) => {
    const item = previews[index];
    const url = typeof item === 'string' ? item : item?.url;
    const newPreviews = previews.filter((_, i) => i !== index);
    setRemovingIndex(index);
    try {
      if (item?.id || (url && isUploadedFile(url))) {
        await deleteMediaOnRemove(typeof item === 'object' ? item : url);
      } else {
        toast.success('Image removed.');
      }
    } finally {
      setRemovingIndex(null);
    }
    setPreviews(newPreviews);
    onChange(multiple ? newPreviews.map(fromItem) : (newPreviews[0] ? fromItem(newPreviews[0]) : null));
  };

  const setAsFirst = (index) => {
    if (index === 0) return;
    const target = previews[index];
    const newPreviews = [target, ...previews.filter((_, i) => i !== index)];
    setPreviews(newPreviews);
    onChange(multiple ? newPreviews.map(fromItem) : fromItem(newPreviews[0]));
    toast.success('Selected image set as primary');
  };

  const uploadZone = uploadZoneContent({
    uploading,
    fileInputRef,
    maxSize: acceptVideo ? videoMaxSize : maxSize,
    handleFiles,
    handleDrag,
    handleDrop,
    dragActive,
    allowVideo: acceptVideo,
  });

  if (splitLayout && !multiple) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <input
          ref={fileInputRef}
          type="file"
          accept={resolvedAccept}
          multiple={multiple}
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
          className="hidden"
        />
        <div className="space-y-4">
          {leftSlot}
          {uploadZone}
        </div>
        <div className="min-h-[200px]">
          {previews.length > 0 ? (
            <div className="relative group h-full min-h-[200px] border-2 border-dashed rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800">
              {isVideoUrl(typeof previews[0] === 'string' ? previews[0] : previews[0]?.url) ? (
                <video
                  src={typeof previews[0] === 'string' ? previews[0] : previews[0]?.url}
                  className="w-full h-full min-h-[200px] object-contain"
                  controls
                  muted
                  playsInline
                />
              ) : (
                <img
                  src={typeof previews[0] === 'string' ? previews[0] : previews[0]?.url}
                  alt="Preview"
                  className="w-full h-full min-h-[200px] object-contain"
                />
              )}
              <button
                type="button"
                onClick={() => removeImage(0)}
                disabled={removingIndex === 0}
                className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-70"
                title="Remove image"
              >
                {removingIndex === 0 ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={cn(
                'w-full border-2 border-dashed rounded-lg p-6 text-center transition-colors min-h-[200px] flex flex-col items-center justify-center cursor-pointer bg-transparent',
                dragActive
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900'
                  : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
              )}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">No image uploaded</p>
              <p className="mt-1 text-xs text-gray-500">Drop image or video here or upload from left</p>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept={resolvedAccept}
        multiple={multiple}
        onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
        className="hidden"
      />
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
                {acceptVideo ? 'PNG, JPG, GIF, MP4, WebM (images 5MB, videos 50MB)' : `PNG, JPG, GIF up to ${maxSize / 1024 / 1024}MB`}
              </p>
            </div>
          </>
        )}
      </div>

      {previews.length > 0 && (
        <div className={cn('grid gap-4', multiple ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-1')}>
          {previews.map((preview, index) => {
            const url = typeof preview === 'string' ? preview : preview?.url;
            const isRemoving = removingIndex === index;
            const isVideo = isVideoUrl(url);
            const isPrimary = index === 0;
            return (
              <div key={index} className="relative group">
                {isVideo ? (
                  <video
                    src={url}
                    className={cn('w-full h-48 min-h-48 object-contain bg-gray-100 dark:bg-gray-800 rounded-lg', isRemoving && 'opacity-50')}
                    controls
                    muted
                    playsInline
                  />
                ) : (
                  <img
                    src={url}
                    alt={`Preview ${index + 1}`}
                    className={cn('w-full h-48 min-h-48 object-contain bg-gray-100 dark:bg-gray-800 rounded-lg', isRemoving && 'opacity-50')}
                  />
                )}
                {multiple && (
                  isPrimary ? (
                    <div
                      className="absolute top-2 left-2 p-1.5 bg-yellow-500 text-white rounded-full shadow-md z-10 flex items-center justify-center cursor-default"
                      title="Primary image"
                    >
                      <Star className="w-4 h-4 fill-white" />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAsFirst(index)}
                      className="absolute top-2 left-2 p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10 flex items-center justify-center"
                      title="Set as primary image"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  disabled={isRemoving}
                  className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-70 z-10"
                  title="Remove image"
                >
                  {isRemoving ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
