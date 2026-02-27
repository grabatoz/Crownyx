import api from './api';
import { apiEndpoints } from '../config/api';
import toast from 'react-hot-toast';

/**
 * Check if a URL is an uploaded file (under uploads/)
 */
export function isUploadedFile(url) {
  if (!url || typeof url !== 'string') return false;
  const normalized = url.replace(/^https?:\/\/[^/]+/, '');
  return normalized.includes('/uploads/');
}

/**
 * Delete media from backend when user removes an image.
 * Call before clearing the image from form state.
 * @param {string|{ id?: string, url: string }} urlOrItem - URL string or { id, url }
 * @returns {Promise<boolean>} true if deleted (or skipped), false on error
 */
export async function deleteMediaOnRemove(urlOrItem) {
  const url = typeof urlOrItem === 'string' ? urlOrItem : urlOrItem?.url;
  const id = typeof urlOrItem === 'object' ? urlOrItem?.id : null;

  if (!url || !isUploadedFile(url)) return true;

  try {
    if (id) {
      await api.delete(apiEndpoints.media.delete(id));
    } else {
      await api.delete(apiEndpoints.media.deleteByUrl, { params: { url } });
    }
    toast.success('Image removed and deleted from storage.');
    return true;
  } catch (error) {
    console.error('Media delete error:', error);
    toast.error(error.response?.data?.message || 'Could not delete from storage.');
    return false;
  }
}
