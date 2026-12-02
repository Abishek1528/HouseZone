import { appendImageToFormData, sendMultipartRequest } from '../../../shared/utils/imageUpload';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';

const handleFetchRequest = async (url, options) => {
  try {
    const response = await fetch(url, options);
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.indexOf('application/json') !== -1) {
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || `HTTP ${response.status}`);
      return result;
    } else {
      const text = await response.text();
      if (!response.ok) throw new Error(text || `HTTP ${response.status}`);
      return { message: 'Success', data: text };
    }
  } catch (error) {
    console.error('Fetch error:', error);
    throw error;
  }
};

export const saveVehiclesStep1 = async (data) => {
  console.log('Sending vehicles step1 data:', data);
  return handleFetchRequest(`${API_BASE_URL}/vehicles/step1`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
};

export const saveVehiclesStep2 = async (data) => {
  console.log('Sending vehicles step2 data:', data);
  return handleFetchRequest(`${API_BASE_URL}/vehicles/step2`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
};

export const uploadVehiclesImages = async (voNo, imageUris = []) => {
  try {
    const form = new FormData();
    form.append('voNo', String(voNo));
    for (let idx = 0; idx < imageUris.length; idx++) {
      await appendImageToFormData(form, 'images', imageUris[idx], `vehicle_${idx + 1}.jpg`);
    }
    return await sendMultipartRequest(`${API_BASE_URL}/vehicles/images`, form);
  } catch (error) {
    console.error('Error uploading vehicle images:', error);
    throw new Error(`Failed to upload images: ${error.message || 'Network error'}`);
  }
};

export default {
  saveVehiclesStep1,
  saveVehiclesStep2,
  uploadVehiclesImages
};
