import express from 'express';
import cors from 'cors';
import { pool, checkConnection } from './config/database.js';
import { isCloudinaryConfigured, getMissingCloudinaryVars } from './config/cloudinary.js';
import routes from './routes/index.js';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Get the current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from the uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.get('/', (req, res) => {
  res.send('HouseZone Backend Server is Running!');
});

// Use routes with /api prefix
app.use('/api', routes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  if (err?.name === 'MulterError' || err?.message === 'Only image files are allowed') {
    return res.status(400).json({
      message: err.message || 'Invalid file upload',
      code: err.code,
    });
  }
  res.status(err?.statusCode || 500).json({
    message: err?.message || 'An internal server error occurred',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Auto-migrate: ensure image link columns exist in Aiven MySQL tables (idempotent)
const runImageColumnAutoMigrations = async () => {
  try {
    const alters = [
      `ALTER TABLE resownpay ADD COLUMN images JSON NULL`,
      `ALTER TABLE businessownerrent ADD COLUMN images JSON NULL`,
      `ALTER TABLE vehiclesdet ADD COLUMN vehicle_images JSON NULL`,
      `ALTER TABLE machinarydet ADD COLUMN machinery_images JSON NULL`,
    ];
    for (const sql of alters) {
      try {
        await pool.execute(sql);
      } catch (err) {
        if (err?.code !== 'ER_DUP_FIELDNAME') {
          console.warn('[auto-migrate] Warning for:', sql, err?.message || err?.code);
        }
      }
    }
    console.log('[auto-migrate] Image URL columns verified.');
  } catch (topErr) {
    console.warn('[auto-migrate] Could not verify image columns:', topErr?.message);
  }
};

const runListingApprovalAutoMigrations = async () => {
  const alters = [
    `ALTER TABLE resowndet ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'approved'`,
    `ALTER TABLE businessownerdet ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'approved'`,
    `ALTER TABLE vehiclesowndet ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'approved'`,
    `ALTER TABLE machinaryowndet ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'approved'`,
  ];
  for (const sql of alters) {
    try {
      await pool.execute(sql);
    } catch (error) {
      if (error?.code !== 'ER_DUP_FIELDNAME') {
        console.error('[auto-migrate] Could not add listing approval column:', error?.message || error?.code);
      }
    }
  }
  console.log('[auto-migrate] Listing approval columns verified.');
};

// Auto-migrate: ensure job_seeker_profiles has all latest columns (idempotent, safe on every boot)
const runJobSeekerProfileAutoMigrations = async () => {
  try {
    const alters = [
      `ALTER TABLE job_seeker_profiles ADD COLUMN area VARCHAR(255) NULL AFTER experience_field`,
      `ALTER TABLE job_seeker_profiles ADD COLUMN city VARCHAR(255) NULL AFTER area`,
      `ALTER TABLE job_seeker_profiles ADD COLUMN aadhar VARCHAR(12) NULL AFTER city`,
      `ALTER TABLE job_seeker_profiles ADD COLUMN phone_number VARCHAR(15) NULL AFTER aadhar`,
      `ALTER TABLE job_seeker_profiles ADD COLUMN can_join_immediately VARCHAR(5) NULL AFTER phone_number`,
      `ALTER TABLE job_seeker_profiles ADD COLUMN profile_picture VARCHAR(500) NULL AFTER can_join_immediately`,
    ];
    for (const sql of alters) {
      try {
        await pool.execute(sql);
      } catch (err) {
        // Ignore "Duplicate column name" errors — the column already exists from a previous run
        if (err?.code !== 'ER_DUP_FIELDNAME') {
          console.warn('[auto-migrate] Warning for:', sql, err?.message || err?.code);
        }
      }
    }
    console.log('[auto-migrate] job_seeker_profiles columns verified.');
  } catch (topErr) {
    console.warn('[auto-migrate] Could not run job_seeker_profiles migrations:', topErr?.message);
  }
};

const startServer = async () => {
  try {
    await checkConnection();
    await runListingApprovalAutoMigrations();
    await runJobSeekerProfileAutoMigrations();
    await runImageColumnAutoMigrations();
    if (isCloudinaryConfigured()) {
      console.log('[Cloudinary] Cloudinary image storage configured.');
    } else {
      console.warn('[Cloudinary] Cloudinary is missing env vars:', getMissingCloudinaryVars().join(', '));
    }
  } catch (error) {
    console.error('Database initialization failed:', error);
  }

  // Bind to all interfaces to allow external connections after schema migrations.
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
};

startServer();