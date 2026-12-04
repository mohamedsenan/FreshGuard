export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB default from backend contract

const ALLOWED_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'tif',
  'tiff',
]);

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function validateImageFile(file: File): FileValidationResult {
  if (!file) {
    return { valid: false, error: 'Please select an image file.' };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'The selected file is empty (0 bytes). Please choose a valid image.',
    };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: `Image size (${formatFileSize(file.size)}) exceeds the 10 MiB upload limit.`,
    };
  }

  const hasImageMime = file.type.toLowerCase().startsWith('image/');
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const hasAllowedExtension = ALLOWED_EXTENSIONS.has(ext);

  if (!hasImageMime && !hasAllowedExtension) {
    return {
      valid: false,
      error:
        'Unsupported file format. Please upload a standard image (JPEG, PNG, WebP, BMP, GIF, or TIFF).',
    };
  }

  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
