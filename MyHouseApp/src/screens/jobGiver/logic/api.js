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

export const saveJobGiverStep1 = async (data) => {
  return handleFetchRequest(`${API_BASE_URL}/jobgiver/step1`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
};

export const saveJobGiverStep2 = async (data) => {
  return handleFetchRequest(`${API_BASE_URL}/jobgiver/step2`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
};

export const saveJobGiverStep3 = async (data) => {
  const hasPhotoFile = [data.shopPhoto1, data.shopPhoto2, data.shopPhoto3]
    .some((uri) => typeof uri === 'string' && uri.trim() && !/^https?:\/\//i.test(uri.trim()));

  if (!hasPhotoFile) {
    return handleFetchRequest(`${API_BASE_URL}/jobgiver/step3`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  }

  const form = new FormData();
  form.append('jobGiverId', String(data.jobGiverId));
  form.append('salaryOffering', String(data.salaryOffering || ''));
  form.append('paymentMethod', String(data.paymentMethod || ''));
  if (data.otherSkills) {
    form.append('otherSkills', String(data.otherSkills));
  }

  for (const [slot, fallback] of [
    ['shopPhoto1', 'shop_photo_1.jpg'],
    ['shopPhoto2', 'shop_photo_2.jpg'],
    ['shopPhoto3', 'shop_photo_3.jpg'],
  ]) {
    const val = data[slot];
    if (typeof val === 'string' && val.trim()) {
      if (/^https?:\/\//i.test(val.trim())) {
        form.append(slot, val.trim());
      } else {
        await appendImageToFormData(form, slot, val.trim(), fallback);
      }
    }
  }

  return sendMultipartRequest(`${API_BASE_URL}/jobgiver/step3`, form);
};

export const getJobSeekers = async (jobGiverId = null) => {
  const url = jobGiverId
    ? `${API_BASE_URL}/jobgiver/jobseekers?jobGiverId=${encodeURIComponent(jobGiverId)}`
    : `${API_BASE_URL}/jobgiver/jobseekers`;
  return handleFetchRequest(url);
};

export const getJobSeekerDetails = async (jobSeekerId) => {
  return handleFetchRequest(`${API_BASE_URL}/jobgiver/jobseekers/${jobSeekerId}`);
};

export const acceptJobSeeker = async (jobSeekerId) => {
  return handleFetchRequest(`${API_BASE_URL}/jobgiver/jobseekers/${jobSeekerId}/accept`, {
    method: 'PUT',
  });
};

export const declineJobSeeker = async (jobSeekerId) => {
  return handleFetchRequest(`${API_BASE_URL}/jobgiver/jobseekers/${jobSeekerId}/decline`, {
    method: 'PUT',
  });
};

export const notifyJobSeekerInterview = async (profileId) => {
  return handleFetchRequest(`${API_BASE_URL}/jobgiver/jobseeker-profiles/${profileId}/interview`, {
    method: 'POST',
  });
};

export default {
  saveJobGiverStep1,
  saveJobGiverStep2,
  saveJobGiverStep3,
  getJobSeekers,
  getJobSeekerDetails,
  acceptJobSeeker,
  declineJobSeeker,
  notifyJobSeekerInterview
};
