import { appendImageToFormData, sendMultipartRequest } from '../../../shared/utils/imageUpload';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';

const handleFetchRequest = async (url, options) => {
  try {
    const response = await fetch(url, options);
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.indexOf('application/json') !== -1) {
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || `HTTP ${response.status}`);
      }
      return result;
    } else {
      const text = await response.text();
      if (!response.ok) {
        throw new Error(text || `HTTP ${response.status}`);
      }
      return { message: 'Success', data: text };
    }
  } catch (error) {
    console.error('Fetch error:', error);
    throw error;
  }
};

export const getJobListings = async (filters = {}) => {
  const queryParams = new URLSearchParams();
  if (filters.jobTitle) queryParams.append('jobTitle', filters.jobTitle);
  if (filters.area) queryParams.append('area', filters.area);
  if (filters.minSalary) queryParams.append('minSalary', filters.minSalary);
  if (filters.maxSalary) queryParams.append('maxSalary', filters.maxSalary);
  const url = `${API_BASE_URL}/jobseeker/jobs${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
  return handleFetchRequest(url);
};

export const getJobDetails = async (jobId) => {
  return handleFetchRequest(`${API_BASE_URL}/jobseeker/jobs/${jobId}`);
};

export const getJobSeekerById = async (jobSeekerId) => {
  // Use the same endpoint as job giver since it returns all details
  return handleFetchRequest(`${API_BASE_URL}/jobgiver/jobseekers/${jobSeekerId}`);
};

export const getJobSeekerApplications = async (mobileNumber) => {
  return handleFetchRequest(`${API_BASE_URL}/jobseeker/applications/${mobileNumber}`);
};

export const getJobSeekerNotifications = async (mobileNumber, unreadOnly = false) => {
  const suffix = unreadOnly ? '?unread=true' : '';
  return handleFetchRequest(`${API_BASE_URL}/jobseeker/notifications/${mobileNumber}${suffix}`);
};

export const markJobSeekerNotificationsRead = async (mobileNumber) => {
  return handleFetchRequest(`${API_BASE_URL}/jobseeker/notifications/${mobileNumber}/read`, {
    method: 'POST',
  });
};

export const saveJobSeeker = async (data) => {
  const pic = data?.profilePicture;
  const hasPhotoFile = typeof pic === 'string' && pic.trim() && !/^https?:\/\//i.test(pic.trim());

  if (!hasPhotoFile) {
    return handleFetchRequest(`${API_BASE_URL}/jobseeker`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  }

  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (key === 'profilePicture') return;
    if (value !== undefined && value !== null) {
      form.append(key, String(value));
    }
  });
  await appendImageToFormData(form, 'profilePicture', pic.trim(), 'profile_picture.jpg');
  return sendMultipartRequest(`${API_BASE_URL}/jobseeker`, form);
};

export const saveJobSeekerProfile = async (data) => {
  const pic = data?.profilePicture;
  const hasPhotoFile = typeof pic === 'string' && pic.trim() && !/^https?:\/\//i.test(pic.trim());

  if (!hasPhotoFile) {
    return handleFetchRequest(`${API_BASE_URL}/jobseeker/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  }

  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (key === 'profilePicture') return;
    if (value !== undefined && value !== null) {
      form.append(key, String(value));
    }
  });
  await appendImageToFormData(form, 'profilePicture', pic.trim(), 'profile_picture.jpg');
  return sendMultipartRequest(`${API_BASE_URL}/jobseeker/profile`, form);
};

export const getJobSeekerProfile = async (query = {}) => {
  const queryParams = new URLSearchParams();
  if (query.signupId) queryParams.append('signupId', String(query.signupId));
  const url = `${API_BASE_URL}/jobseeker/profile${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
  return handleFetchRequest(url);
};

export const getAllJobSeekerProfiles = async () => {
  return handleFetchRequest(`${API_BASE_URL}/jobseeker/profiles/all`);
};

export const getJobSeekerProfileById = async (profileId) => {
  return handleFetchRequest(`${API_BASE_URL}/jobseeker/profiles/${profileId}`);
};

export const deleteJobSeekerApplication = async (applicationId) => {
  return handleFetchRequest(`${API_BASE_URL}/jobseeker/applications/${applicationId}`, {
    method: 'DELETE'
  });
};

export default {
  getJobListings,
  getJobDetails,
  getJobSeekerById,
  getJobSeekerApplications,
  getJobSeekerNotifications,
  markJobSeekerNotificationsRead,
  saveJobSeeker,
  saveJobSeekerProfile,
  getJobSeekerProfile,
  getAllJobSeekerProfiles,
  getJobSeekerProfileById,
  deleteJobSeekerApplication
};