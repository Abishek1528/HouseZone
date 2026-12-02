import { Platform } from 'react-native';

const EXT_TO_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
  heif: 'image/heif',
};

const inferFileMeta = (uri, fallbackName = 'image.jpg') => {
  const cleanUri = String(uri || '').split('?')[0];
  const rawName = cleanUri.split('/').pop() || fallbackName;
  const extMatch = /\.([a-zA-Z0-9]+)$/.exec(rawName);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
  const mime = EXT_TO_MIME[ext] || 'image/jpeg';
  const name = extMatch ? rawName : `${fallbackName.replace(/\.[^.]+$/, '')}.${ext}`;
  return { name, type: mime };
};

/**
 * Append a local image URI (native file:// / content:// or web blob: / data:)
 * to a FormData instance in a cross-platform way.
 */
export const appendImageToFormData = async (formData, fieldName, uri, fallbackName = 'image.jpg') => {
  if (!uri || typeof uri !== 'string') return;
  const { name, type } = inferFileMeta(uri, fallbackName);

  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    const blob = await res.blob();
    const resolvedType = blob.type && blob.type.startsWith('image/') ? blob.type : type;
    formData.append(fieldName, new File([blob], name, { type: resolvedType }));
  } else {
    formData.append(fieldName, { uri, name, type });
  }
};

/**
 * Send a multipart FormData request to the backend image upload endpoint.
 *
 * Uses XMLHttpRequest on native (Android/iOS) because Expo SDK 58's global `fetch`
 * (`expo/fetch`) does not support React Native `{ uri, name, type }` FormData parts
 * and throws `Unsupported FormDataPart implementation`.
 */
export const sendMultipartRequest = async (url, formData) => {
  if (Platform.OS === 'web') {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
      },
      body: formData,
    });

    const contentType = response.headers.get('content-type') || '';
    let result;
    if (contentType.includes('application/json')) {
      result = await response.json();
    } else {
      const text = await response.text();
      result = { message: text || 'Success', data: text };
    }

    if (!response.ok) {
      throw new Error(result?.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    return result;
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.timeout = 60000;

    xhr.onload = () => {
      const responseText = xhr.responseText || '';
      let parsed = null;
      try {
        parsed = responseText ? JSON.parse(responseText) : {};
      } catch (_) {
        parsed = { message: responseText || 'Success', data: responseText };
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed);
      } else {
        reject(new Error(parsed?.message || `HTTP ${xhr.status}: ${responseText || 'Upload failed'}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading images'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Image upload timed out. Please try again.'));
    };

    xhr.send(formData);
  });
};
