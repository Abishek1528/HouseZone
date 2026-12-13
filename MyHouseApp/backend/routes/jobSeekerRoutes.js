import { Router } from 'express';
import { pool } from '../config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import upload from '../middleware/upload.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';
import { normalizeImageUrl as normalizeHelperImageUrl } from '../utils/imageHelpers.js';

const router = Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const jobGiverUploadsDir = path.join(__dirname, '../uploads', 'jobgiver');

if (!fs.existsSync(jobGiverUploadsDir)) {
  try { fs.mkdirSync(jobGiverUploadsDir, { recursive: true }); } catch (_) {}
}

const normalizeImageUrl = (url, req) => {
  if (!url) return null;
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http')) return trimmed;
  const host = req.get('host');
  const protocol = req.protocol;
  const basename = path.basename(trimmed);
  if (!basename) return null;
  return `${protocol}://${host}/uploads/jobgiver/${basename}`;
};

// Columns that Add My Profile form expects on job_seeker_profiles.
// Maps snake_case column name → full ALTER TABLE fragment.
const JOB_SEEKER_PROFILE_EXPECTED_COLUMNS = [
  {
    name: 'street',
    alter: 'ALTER TABLE job_seeker_profiles ADD COLUMN street VARCHAR(255) NULL AFTER gender'
  },
  {
    name: 'area',
    alter: 'ALTER TABLE job_seeker_profiles ADD COLUMN area VARCHAR(255) NULL AFTER street'
  },
  {
    name: 'city',
    alter: 'ALTER TABLE job_seeker_profiles ADD COLUMN city VARCHAR(255) NULL AFTER area'
  },
  {
    name: 'aadhar',
    alter: 'ALTER TABLE job_seeker_profiles ADD COLUMN aadhar VARCHAR(12) NULL AFTER city'
  },
  {
    name: 'phone_number',
    alter: 'ALTER TABLE job_seeker_profiles ADD COLUMN phone_number VARCHAR(15) NULL AFTER aadhar'
  },
  {
    name: 'can_join_immediately',
    alter: 'ALTER TABLE job_seeker_profiles ADD COLUMN can_join_immediately VARCHAR(5) NULL AFTER phone_number'
  },
  {
    name: 'profile_picture',
    alter: 'ALTER TABLE job_seeker_profiles ADD COLUMN profile_picture VARCHAR(500) NULL AFTER can_join_immediately'
  },
  {
    name: 'payment_method',
    alter: 'ALTER TABLE job_seeker_profiles ADD COLUMN payment_method VARCHAR(20) NULL'
  },
  {
    name: 'payment_status',
    alter: 'ALTER TABLE job_seeker_profiles ADD COLUMN payment_status VARCHAR(20) NULL'
  },
];

// The Add My Profile form submits age RANGES (e.g. '18-30'). If the live column
// is still INT (created before the range-based form), strict mode rejects the
// INSERT with "Data truncated for column 'age'". This repair widens it to VARCHAR.
let profileAgeColumnRepaired = false;
const repairJobSeekerProfileAgeColumn = async () => {
  if (profileAgeColumnRepaired) return;
  try {
    await pool.execute('ALTER TABLE job_seeker_profiles MODIFY COLUMN age VARCHAR(50) NOT NULL');
    console.log('[jobSeekerProfile][repair] age column widened to VARCHAR(50).');
  } catch (err) {
    console.warn('[jobSeekerProfile][repair] Could not widen age column:', err.message);
  }
  profileAgeColumnRepaired = true;
};

const isAgeTruncationError = (err) => {
  if (!err) return false;
  const code = err.code || '';
  if (code === 'WARN_DATA_TRUNCATED' || code === 'ER_TRUNCATED_WRONG_VALUE' || code === 'ER_WARN_DATA_OUT_OF_RANGE') {
    return true;
  }
  return typeof err.message === 'string' && err.message.includes('Data truncated') && err.message.includes('age');
};

let profileColumnsRepaired = false;
const repairJobSeekerProfileColumns = async () => {
  if (profileColumnsRepaired) return;
  let doneSomething = false;
  for (const col of JOB_SEEKER_PROFILE_EXPECTED_COLUMNS) {
    try {
      await pool.execute(col.alter);
      console.log(`[jobSeekerProfile][repair] Added missing column: ${col.name}`);
      doneSomething = true;
    } catch (err) {
      if (err?.code === 'ER_DUP_FIELDNAME') {
        // already present; do nothing
      } else {
        console.warn(`[jobSeekerProfile][repair] Could not ensure column ${col.name}:`, err.message);
      }
    }
  }
  profileColumnsRepaired = true;
  if (doneSomething) {
    console.log('[jobSeekerProfile][repair] Column repair finished.');
  }
};

const JOB_SEEKER_EXPECTED_COLUMNS = [
  {
    name: 'street',
    alter: 'ALTER TABLE jobseeker ADD COLUMN street VARCHAR(255) NULL AFTER gender'
  },
  {
    name: 'area',
    alter: 'ALTER TABLE jobseeker ADD COLUMN area VARCHAR(255) NULL AFTER street'
  },
  {
    name: 'city',
    alter: 'ALTER TABLE jobseeker ADD COLUMN city VARCHAR(255) NULL AFTER area'
  },
  {
    name: 'contact_no',
    alter: 'ALTER TABLE jobseeker ADD COLUMN contact_no VARCHAR(15) NULL AFTER city'
  },
];

let jobSeekerColumnsRepaired = false;
const repairJobSeekerColumns = async () => {
  if (jobSeekerColumnsRepaired) return;
  let doneSomething = false;
  for (const col of JOB_SEEKER_EXPECTED_COLUMNS) {
    try {
      await pool.execute(col.alter);
      console.log(`[jobseeker][repair] Added missing column: ${col.name}`);
      doneSomething = true;
    } catch (err) {
      if (err?.code === 'ER_DUP_FIELDNAME') {
        // already present
      } else {
        console.warn(`[jobseeker][repair] Could not ensure column ${col.name}:`, err.message);
      }
    }
  }
  jobSeekerColumnsRepaired = true;
  if (doneSomething) {
    console.log('[jobseeker][repair] Column repair finished.');
  }
};

// Helper function to convert snake_case to camelCase
const toCamelCase = (str) => str.replace(/_([a-z])/g, (g) => g[1].toUpperCase());

// Helper function to convert object keys from snake_case to camelCase
const convertKeysToCamelCase = (obj) => {
  if (Array.isArray(obj)) {
    return obj.map(convertKeysToCamelCase);
  } else if (obj !== null && obj.constructor === Object) {
    return Object.keys(obj).reduce((result, key) => {
      result[toCamelCase(key)] = obj[key];
      return result;
    }, {});
  }
  return obj;
};

// Parse a salary value (could be "10000", "upto_10k", "10k_to_20k", etc.)
// into its representative numeric value for comparison purposes.
// Returns null if unparseable.
const parseSalaryToNumber = (raw) => {
  if (raw == null) return null;
  const str = String(raw).trim();
  if (!str) return null;
  const lower = str.toLowerCase().replace(/\s+/g, '_');

  // Handle categorical salary keys stored by the JobGiver form
  const categoryMap = {
    'upto_10k': 5000,      // representative midpoint for ≤10K range
    '10k_to_20k': 15000,   // representative midpoint for 10K–20K range
    'above_20k': 25000,    // representative value for >20K range
  };
  if (categoryMap.hasOwnProperty(lower)) return categoryMap[lower];
  // work_based has no numeric value — exclude from numeric filters
  if (lower === 'work_based') return null;

  // Handle numeric strings with k/lakh suffix
  const kMatch = lower.match(/([\d][\d.,]*)\s*k/);
  if (kMatch) {
    const base = parseFloat(kMatch[1].replace(/,/g, ''));
    if (!isNaN(base)) return Math.round(base * 1000);
  }
  const lakhMatch = lower.match(/([\d][\d.,]*)\s*lakh/);
  if (lakhMatch) {
    const base = parseFloat(lakhMatch[1].replace(/,/g, ''));
    if (!isNaN(base)) return Math.round(base * 100000);
  }
  const numMatch = str.match(/([\d][\d.,]*)/);
  if (numMatch) {
    const base = parseFloat(numMatch[1].replace(/,/g, ''));
    if (!isNaN(base)) return Math.round(base);
  }
  return null;
};

// POST save job seeker form data (with optional profilePicture upload to Cloudinary)
router.post('/jobseeker', upload.single('profilePicture'), async (req, res) => {
  try {
    console.log('Job seeker req.body:', req.body);
    const {
      fullName,
      mobileNumber,
      age,
      gender,
      street,
      area,
      city,
      contactNo,
      aadharNumber,
      profilePicture,
      experience,
      education,
      experienceYears,
      lastWorkingShop,
      addExperience,
      canJoinImmediately,
      preferredEmploymentType,
      jobGiverJobId
    } = req.body || {};

    let profilePictureUrl = null;
    if (req.file) {
      const uploaded = await uploadBufferToCloudinary({
        buffer: req.file.buffer,
        category: 'jobseeker',
        entityId: mobileNumber || 'applicant',
        fieldName: 'profilePicture',
      });
      profilePictureUrl = uploaded.url;
    } else if (typeof profilePicture === 'string' && /^https?:\/\//i.test(profilePicture.trim())) {
      profilePictureUrl = profilePicture.trim();
    }

    // Convert undefined to null
    const values = [
      fullName,
      mobileNumber,
      age,
      gender,
      street !== undefined ? street : null,
      area !== undefined ? area : null,
      city !== undefined ? city : null,
      contactNo !== undefined ? contactNo : null,
      aadharNumber !== undefined ? aadharNumber : null,
      profilePictureUrl,
      experience,
      education,
      experienceYears !== undefined ? experienceYears : null,
      lastWorkingShop !== undefined ? lastWorkingShop : null,
      addExperience !== undefined ? addExperience : null,
      canJoinImmediately,
      preferredEmploymentType !== undefined ? preferredEmploymentType : null,
      jobGiverJobId !== undefined ? jobGiverJobId : null
    ];

    console.log('Inserting into jobseeker with values:', values);
    const insertSql = `INSERT INTO jobseeker (full_name, mobile_number, age, gender, street, area, city, contact_no, aadhar_number, profile_picture, experience, education, experience_years, last_working_shop, add_experience, can_join_immediately, preferred_employment_type, job_giver_job_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    let insertResult;
    try {
      [insertResult] = await pool.execute(insertSql, values);
    } catch (insertErr) {
      if (insertErr?.code === 'ER_BAD_FIELD_ERROR') {
        console.warn('[jobseeker] Missing columns detected. Running on-demand repair...');
        await repairJobSeekerColumns();
        console.log('[jobseeker] Retrying INSERT after repair...');
        [insertResult] = await pool.execute(insertSql, values);
      } else {
        throw insertErr;
      }
    }
    console.log('Insert result:', insertResult);

    res.status(201).json({
      jobSeekerId: insertResult.insertId,
      profilePicture: profilePictureUrl,
      message: 'Job seeker data saved successfully'
    });
  } catch (error) {
    console.error('Error saving job seeker data:', error);
    console.error('Error stack:', error.stack);
    res.status(error?.statusCode || 500).json({
      message: error?.message || 'Error saving job seeker data',
      error: error.message
    });
  }
});

// Get all job listings for job seeker
router.get('/jobseeker/jobs', async (req, res) => {
  try {
    let query = `SELECT 
      jd.id,
      jd.shop_name,
      jd.shop_type,
      jd.area,
      jd.city,
      jd.created_at,
      jj.job_title,
      jj.employment_type,
      jj.age,
      jj.gender,
      jj.education,
      jj.experience_year,
      jj.experience_field,
      jj.working_time_start,
      jj.working_time_end,
      js.salary_offering,
      js.shop_photo1,
      js.shop_photo2,
      js.shop_photo3
    FROM jobgiverdet jd
    LEFT JOIN jobgiverjob jj ON jd.id = jj.jobgiverdet_id
    LEFT JOIN jobgiversalary js ON jd.id = js.jobgiverdet_id`;

    const params = [];
    const conditions = [`jd.approval_status = 'approved'`];

    const { jobTitle, area, minSalary, maxSalary, employmentType } = req.query;

    if (jobTitle) {
      conditions.push(`jj.job_title LIKE ?`);
      params.push(`%${jobTitle}%`);
    }

    if (area) {
      conditions.push(`jd.area LIKE ?`);
      params.push(`%${area}%`);
    }

    if (employmentType) {
      conditions.push(`jj.employment_type = ?`);
      params.push(employmentType);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ` ORDER BY jd.id DESC`;

    const [rows] = await pool.execute(query, params);

    // Apply salary filter in JavaScript to handle non-numeric salary strings
    // (e.g. "10k to 20k/month", "15,000 Rs", etc.)
    if (minSalary || maxSalary) {
      const minNum = minSalary ? parseFloat(minSalary) : null;
      const maxNum = maxSalary ? parseFloat(maxSalary) : null;
      rows = rows.filter((row) => {
        const numeric = parseSalaryToNumber(row?.salary_offering);
        if (numeric == null) return false;
        if (minNum != null && numeric < minNum) return false;
        if (maxNum != null && numeric > maxNum) return false;
        return true;
      });
    }

    let filenames = [];
    try {
      filenames = fs.existsSync(jobGiverUploadsDir) ? fs.readdirSync(jobGiverUploadsDir) : [];
    } catch (_) {
      filenames = [];
    }

    const hostHeader = req.get('host');
    const protocol = req.protocol || 'http';
    const origin = hostHeader ? `${protocol}://${hostHeader}` : '';

    const withImages = rows
      .filter(row => row && typeof row === 'object')
      .map(row => {
        const id = row.id;
        let images = [];

        const dbImg1 = normalizeImageUrl(row.shop_photo1, req);
        const dbImg2 = normalizeImageUrl(row.shop_photo2, req);
        const dbImg3 = normalizeImageUrl(row.shop_photo3, req);
        if (dbImg1) images.push(dbImg1);
        if (dbImg2) images.push(dbImg2);
        if (dbImg3) images.push(dbImg3);

        if (images.length === 0 && id != null && origin && filenames.length > 0) {
          const prefix = `jobgiver-${id}-`;
          images = filenames
            .filter(fn => typeof fn === 'string' && fn.startsWith(prefix))
            .map(fn => `${origin}/uploads/jobgiver/${fn}`);
        }

        const firstImage = images.find(url => url.includes('shopPhoto1')) || images[0] || null;

        delete row.shop_photo1;
        delete row.shop_photo2;
        delete row.shop_photo3;

        try {
          const camelCaseRow = convertKeysToCamelCase(row);
          return { ...camelCaseRow, shopPhoto1: firstImage, images: images };
        } catch (mapErr) {
          console.error('[jobseeker/jobs] Row transform failed for id=', id, mapErr.message);
          return null;
        }
      })
      .filter(item => item !== null && item !== undefined);

    res.status(200).json(withImages);
  } catch (error) {
    console.error('Error fetching job listings:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Error fetching job listings', error: error.message });
  }
});

// GET detailed job information
router.get('/jobseeker/jobs/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      `SELECT 
        jd.id,
        jd.name,
        jd.shop_name,
        jd.shop_type,
        jd.area,
        jd.city,
        jd.landmark,
        jd.contact,
        jd.created_at,
        jj.job_title,
        jj.employment_type,
        jj.age,
        jj.gender,
        jj.education,
        jj.experience_year,
        jj.experience_field,
        jj.working_time_start,
        jj.working_time_end,
        js.salary_offering,
        js.other_skills,
        js.shop_photo1,
        js.shop_photo2,
        js.shop_photo3
      FROM jobgiverdet jd
      LEFT JOIN jobgiverjob jj ON jd.id = jj.jobgiverdet_id
      LEFT JOIN jobgiversalary js ON jd.id = js.jobgiverdet_id
      WHERE jd.id = ? AND jd.approval_status = 'approved'`,
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Job not found' });

    const job = rows[0];

    let images = [];

    const dbImg1 = normalizeImageUrl(job.shop_photo1, req);
    const dbImg2 = normalizeImageUrl(job.shop_photo2, req);
    const dbImg3 = normalizeImageUrl(job.shop_photo3, req);
    if (dbImg1) images.push(dbImg1);
    if (dbImg2) images.push(dbImg2);
    if (dbImg3) images.push(dbImg3);

    if (images.length === 0) {
      let filenames = [];
      try {
        filenames = fs.existsSync(jobGiverUploadsDir) ? fs.readdirSync(jobGiverUploadsDir) : [];
      } catch (_) {
        filenames = [];
      }
      const origin = `${req.protocol}://${req.get('host')}`;
      const prefix = `jobgiver-${id}-`;
      images = filenames
        .filter(fn => fn.startsWith(prefix))
        .map(fn => `${origin}/uploads/jobgiver/${fn}`);
    }

    const shopPhoto1 = images.find(url => url.includes('shopPhoto1')) || images[0] || null;
    const shopPhoto2 = images.find(url => url.includes('shopPhoto2')) || images[1] || null;
    const shopPhoto3 = images.find(url => url.includes('shopPhoto3')) || images[2] || null;

    delete job.shop_photo1;
    delete job.shop_photo2;
    delete job.shop_photo3;

    const camelCaseJob = convertKeysToCamelCase(job);
    const structuredData = {
      ...camelCaseJob,
      shopPhoto1,
      shopPhoto2,
      shopPhoto3,
      images: images
    };

    res.status(200).json(structuredData);
  } catch (error) {
    console.error('Error fetching job details:', error);
    res.status(500).json({ message: 'Error fetching job details', error: error.message });
  }
});

// GET job seeker applications by mobile number
router.get('/jobseeker/applications/:mobileNumber', async (req, res) => {
  try {
    const { mobileNumber } = req.params;

    const [rows] = await pool.execute(
      `SELECT js.*, jd.shop_name, jd.shop_type, jd.area, jd.city, jsal.salary_offering, jj.working_time_start, jj.working_time_end 
       FROM jobseeker js 
       LEFT JOIN jobgiverdet jd ON js.job_giver_job_id = jd.id 
       LEFT JOIN jobgiverjob jj ON jd.id = jj.jobgiverdet_id
       LEFT JOIN jobgiversalary jsal ON jd.id = jsal.jobgiverdet_id 
       WHERE js.mobile_number = ? 
       ORDER BY js.created_at DESC`,
      [mobileNumber]
    );

    // Convert snake_case to camelCase
    const camelCaseRows = rows.map(convertKeysToCamelCase);
    res.status(200).json(camelCaseRows);
  } catch (error) {
    console.error('Error fetching job seeker applications:', error);
    res.status(500).json({ message: 'Error fetching applications', error: error.message });
  }
});

// GET in-app notifications for a job seeker
router.get('/jobseeker/notifications/:mobileNumber', async (req, res) => {
  try {
    const { mobileNumber } = req.params;
    const unreadOnly = String(req.query.unread || '').toLowerCase() === 'true';
    try {
      await pool.execute(
        `ALTER TABLE jobseeker_notifications
         ADD COLUMN IF NOT EXISTS is_read TINYINT(1) NOT NULL DEFAULT 0`
      );
    } catch (_) {
      const [columns] = await pool.execute(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'jobseeker_notifications' AND COLUMN_NAME = 'is_read'`
      );
      if (columns.length === 0) {
        await pool.execute(
          `ALTER TABLE jobseeker_notifications ADD COLUMN is_read TINYINT(1) NOT NULL DEFAULT 0`
        );
      }
    }
    const readFilter = unreadOnly ? ' AND is_read = 0' : '';
    const [rows] = await pool.execute(
      `SELECT id, type, title, message, company_name AS companyName, is_read AS isRead, created_at AS createdAt
       FROM jobseeker_notifications
       WHERE recipient_mobile = ?${readFilter}
       ORDER BY created_at DESC`,
      [mobileNumber]
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching job seeker notifications:', error);
    res.status(500).json({ message: 'Error fetching notifications', error: error.message });
  }
});

router.post('/jobseeker/notifications/:mobileNumber/read', async (req, res) => {
  try {
    const { mobileNumber } = req.params;
    await pool.execute(
      `UPDATE jobseeker_notifications SET is_read = 1 WHERE recipient_mobile = ?`,
      [mobileNumber]
    );
    res.status(200).json({ message: 'Notifications marked as read' });
  } catch (error) {
    console.error('Error marking job seeker notifications as read:', error);
    res.status(500).json({ message: 'Error marking notifications as read' });
  }
});

// POST save job seeker profile (Add My Profile form) — ALWAYS inserts a new row.
// The button is "Add My Profile" so each click creates a brand new card in the list.
// No upsert / no matching — every save becomes a 4th, 5th, 6th… new card.
//
// Self-healing: if INSERT fails with ER_BAD_FIELD_ERROR because of missing columns
// (e.g. migration hasn't been applied yet), we automatically run the ALTER TABLEs
// and retry the INSERT ONCE. This means a backend restart is NOT required to fix
// the "Unknown column 'area' in 'field list'" error — saving a profile repairs
// the database on demand.
router.post('/jobseeker/profile', upload.single('profilePicture'), async (req, res) => {
  try {
    console.log('[jobSeekerProfile] req.body:', req.body);
    const {
      signupId,
      name,
      age,
      gender,
      education,
      experienceStatus,
      experienceYears,
      experienceField,
      street,
      area,
      city,
      aadhar,
      phoneNumber,
      canJoinImmediately,
      profilePicture,
      paymentMethod
    } = req.body || {};

    // Basic validation
    if (!name || !age || !gender || !education || !experienceStatus) {
      return res.status(400).json({ message: 'All required fields must be provided.' });
    }
    if (!['cash', 'upi'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'A valid payment method is required.' });
    }
    if (experienceStatus === 'experienced') {
      if (!experienceYears || !experienceField) {
        return res.status(400).json({ message: 'Experience years and field are required for experienced.' });
      }
    }

    let profilePictureUrl = null;
    if (req.file) {
      const uploaded = await uploadBufferToCloudinary({
        buffer: req.file.buffer,
        category: 'jobseeker-profile',
        entityId: signupId || phoneNumber || 'profile',
        fieldName: 'profilePicture',
      });
      profilePictureUrl = uploaded.url;
    } else if (typeof profilePicture === 'string' && /^https?:\/\//i.test(profilePicture.trim())) {
      profilePictureUrl = profilePicture.trim();
    }

    const insertSql = `
      INSERT INTO job_seeker_profiles (
        signup_id, name, age, gender, education, experience_status, experience_years, experience_field,
        street, area, city, aadhar, phone_number, can_join_immediately, profile_picture,
        payment_method, payment_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const insertValues = [
      signupId !== undefined && signupId !== '' && signupId !== 'null' ? signupId : null,
      name,
      age,
      gender,
      education,
      experienceStatus,
      experienceStatus === 'experienced' ? (experienceYears || null) : null,
      experienceStatus === 'experienced' ? (experienceField || null) : null,
      street !== undefined && street !== '' ? street : null,
      area !== undefined && area !== '' ? area : null,
      city !== undefined && city !== '' ? city : null,
      aadhar !== undefined && aadhar !== '' ? aadhar : null,
      phoneNumber !== undefined && phoneNumber !== '' ? phoneNumber : null,
      canJoinImmediately !== undefined && canJoinImmediately !== '' ? canJoinImmediately : null,
      profilePictureUrl,
      paymentMethod,
      paymentMethod === 'upi' ? 'paid' : 'pending'
    ];

    let insertResult;
    try {
      [insertResult] = await pool.execute(insertSql, insertValues);
    } catch (insertErr) {
      if (insertErr?.code === 'ER_BAD_FIELD_ERROR') {
        console.warn('[jobSeekerProfile] Missing columns detected. Running on-demand repair...');
        await repairJobSeekerProfileColumns();
        console.log('[jobSeekerProfile] Retrying INSERT after repair...');
        [insertResult] = await pool.execute(insertSql, insertValues);
      } else if (isAgeTruncationError(insertErr)) {
        console.warn('[jobSeekerProfile] age column type mismatch detected. Widening age column...');
        await repairJobSeekerProfileAgeColumn();
        console.log('[jobSeekerProfile] Retrying INSERT after age repair...');
        [insertResult] = await pool.execute(insertSql, insertValues);
      } else {
        throw insertErr;
      }
    }

    const profileId = insertResult.insertId;
    res.status(201).json({
      profileId,
      profilePicture: profilePictureUrl,
      message: 'Profile saved successfully'
    });
  } catch (error) {
    console.error('[jobSeekerProfile] Error saving profile:', error);
    console.error('[jobSeekerProfile] Error stack:', error.stack);
    res.status(error?.statusCode || 500).json({
      message: error?.message || 'Error saving profile',
      error: error.message
    });
  }
});

// GET job seeker profile (by signupId only)
router.get('/jobseeker/profile', async (req, res) => {
  try {
    const { signupId } = req.query;
    let row = null;

    if (signupId) {
      const [rows] = await pool.execute(
        'SELECT * FROM job_seeker_profiles WHERE signup_id = ? LIMIT 1',
        [signupId]
      );
      row = rows[0];
    }

    if (!row) {
      return res.status(200).json(null);
    }

    const profile = convertKeysToCamelCase(row);
    profile.profilePicture = normalizeHelperImageUrl(profile.profilePicture, req, 'jobseeker');
    res.status(200).json(profile);
  } catch (error) {
    console.error('[jobSeekerProfile] Error fetching profile:', error);
    res.status(500).json({ message: 'Error fetching profile', error: error.message });
  }
});

// GET all job seeker profiles (browse)
router.get('/jobseeker/profiles/all', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM job_seeker_profiles ORDER BY created_at DESC'
    );
    const profiles = convertKeysToCamelCase(rows).map((p) => ({
      ...p,
      profilePicture: normalizeHelperImageUrl(p.profilePicture, req, 'jobseeker'),
    }));
    res.status(200).json(profiles);
  } catch (error) {
    console.error('[jobSeekerProfile] Error fetching all profiles:', error);
    res.status(500).json({ message: 'Error fetching profiles', error: error.message });
  }
});

// GET job seeker profile by ID
router.get('/jobseeker/profiles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      'SELECT * FROM job_seeker_profiles WHERE id = ? LIMIT 1',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Profile not found' });
    }
    const profile = convertKeysToCamelCase(rows[0]);
    profile.profilePicture = normalizeHelperImageUrl(profile.profilePicture, req, 'jobseeker');
    res.status(200).json(profile);
  } catch (error) {
    console.error('[jobSeekerProfile] Error fetching profile by id:', error);
    res.status(500).json({ message: 'Error fetching profile', error: error.message });
  }
});

// DELETE a job application (jobseeker row) by ID
router.delete('/jobseeker/applications/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    const [result] = await pool.execute(
      'DELETE FROM jobseeker WHERE id = ?',
      [numericId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Application not found' });
    }
    res.status(200).json({ message: 'Application deleted successfully' });
  } catch (error) {
    console.error('[jobSeeker] Error deleting application:', error);
    res.status(500).json({ message: 'Error deleting application', error: error.message });
  }
});

// GET all job seekers (applications) for admin view with linked company/job details
const toPublicProfilePicture = (profilePicture, origin) => {
  if (!profilePicture) return null;
  if (/^https?:\/\//i.test(profilePicture)) return profilePicture;
  if (/^file:/i.test(profilePicture)) return null;

  const imagePath = profilePicture.startsWith('/')
    ? profilePicture
    : `/uploads/jobseeker/${profilePicture}`;
  return `${origin}${imagePath}`;
};

const handleGetAllJobSeekersAdmin = async (req, res) => {
  try {
    const sql = `
      SELECT 
        js.id AS id,
        js.id AS tenantId,
        js.full_name AS fullName,
        js.full_name AS tenantName,
        js.mobile_number AS mobileNumber,
        js.mobile_number AS phone,
        js.age,
        js.gender,
        js.street,
        js.area,
        js.city,
        js.contact_no AS contactNo,
        js.aadhar_number AS aadharNumber,
        js.profile_picture AS profilePicture,
        js.experience,
        js.education,
        js.experience_years AS experienceYears,
        js.last_working_shop AS lastWorkingShop,
        js.add_experience AS addExperience,
        js.can_join_immediately AS canJoinImmediately,
        js.preferred_employment_type AS preferredEmploymentType,
        js.job_giver_job_id AS jobGiverJobId,
        js.job_giver_job_id AS propertyId,
        js.status,
        js.created_at AS createdAt,
        jd.name AS ownerName,
        jd.shop_name AS shopName,
        jd.shop_type AS shopType,
        jd.area AS shopArea,
        jd.city AS shopCity,
        jd.contact AS shopContact,
        jj.job_title AS jobTitle,
        jj.employment_type AS employmentType,
        jsal.salary_offering AS salaryOffering,
        jj.working_time_start AS workingTimeStart,
        jj.working_time_end AS workingTimeEnd
      FROM jobseeker js
      LEFT JOIN jobgiverdet jd ON js.job_giver_job_id = jd.id
      LEFT JOIN jobgiverjob jj ON jd.id = jj.jobgiverdet_id
      LEFT JOIN jobgiversalary jsal ON jd.id = jsal.jobgiverdet_id
      ORDER BY js.id DESC
    `;

    const [rows] = await pool.execute(sql);
    const origin = `${req.protocol}://${req.get('host')}`;
    res.status(200).json(rows.map(row => ({
      ...row,
      profilePicture: toPublicProfilePicture(row.profilePicture, origin),
    })));
  } catch (error) {
    console.error('[jobSeekerAdmin] Error fetching all job seekers:', error);
    res.status(500).json({ message: 'Error fetching job seekers', error: error.message });
  }
};

router.get('/admin/jobseeker/all', handleGetAllJobSeekersAdmin);
router.get('/admin/jobseeker/tenants-with-properties', handleGetAllJobSeekersAdmin);
router.get('/jobseeker/admin/all', handleGetAllJobSeekersAdmin);

export default router;
