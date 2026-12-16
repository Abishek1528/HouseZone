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
    `ALTER TABLE resowndet ADD COLUMN payment_method VARCHAR(20) NULL`,
    `ALTER TABLE resowndet ADD COLUMN payment_status VARCHAR(20) NULL`,
    `ALTER TABLE resowndet ADD COLUMN rental_type VARCHAR(20) NULL`,
    `ALTER TABLE businessownerdet ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'approved'`,
    `ALTER TABLE businessownerdet ADD COLUMN payment_method VARCHAR(20) NULL`,
    `ALTER TABLE businessownerdet ADD COLUMN payment_status VARCHAR(20) NULL`,
    `ALTER TABLE businessownerdet ADD COLUMN rental_type VARCHAR(20) NULL`,
    `ALTER TABLE vehiclesowndet ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'approved'`,
    `ALTER TABLE vehiclesowndet ADD COLUMN payment_method VARCHAR(20) NULL`,
    `ALTER TABLE vehiclesowndet ADD COLUMN payment_status VARCHAR(20) NULL`,
    `ALTER TABLE vehiclesowndet ADD COLUMN rental_type VARCHAR(20) NULL`,
    `ALTER TABLE vehiclesowndet ADD COLUMN advance_amount DECIMAL(10,2) NULL`,
    `ALTER TABLE vehiclesowndet ADD COLUMN monthly_rent DECIMAL(10,2) NULL`,
    `ALTER TABLE vehiclesowndet ADD COLUMN lease_amount DECIMAL(10,2) NULL`,
    `ALTER TABLE machinaryowndet ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'approved'`,
    `ALTER TABLE machinaryowndet ADD COLUMN payment_method VARCHAR(20) NULL`,
    `ALTER TABLE machinaryowndet ADD COLUMN payment_status VARCHAR(20) NULL`,
    `ALTER TABLE machinaryowndet ADD COLUMN rental_type VARCHAR(20) NULL`,
    `ALTER TABLE machinaryowndet ADD COLUMN advance_amount DECIMAL(10,2) NULL`,
    `ALTER TABLE machinaryowndet ADD COLUMN monthly_rent DECIMAL(10,2) NULL`,
    `ALTER TABLE machinaryowndet ADD COLUMN lease_amount DECIMAL(10,2) NULL`,
    `ALTER TABLE jobgiverdet ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'approved'`,
    `ALTER TABLE jobgiverdet ADD COLUMN payment_method VARCHAR(20) NULL`,
    `ALTER TABLE jobgiverdet ADD COLUMN payment_status VARCHAR(20) NULL`,
    `ALTER TABLE jobgiverdet ADD COLUMN alternate_number VARCHAR(20) NULL`,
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

const runResidentialParkingAutoMigrations = async () => {
  const statements = [
    `ALTER TABLE resownho MODIFY COLUMN parking_2wheeler VARCHAR(10) NULL DEFAULT 'No'`,
    `ALTER TABLE resownho MODIFY COLUMN parking_4wheeler VARCHAR(10) NULL DEFAULT 'No'`,
    `UPDATE resownho SET parking_2wheeler = 'No' WHERE parking_2wheeler = '0'`,
    `UPDATE resownho SET parking_4wheeler = 'No' WHERE parking_4wheeler = '0'`,
  ];

  for (const sql of statements) {
    try {
      await pool.execute(sql);
    } catch (error) {
      console.error('[auto-migrate] Could not update residential parking choices:', error?.message || error?.code);
    }
  }
};

const runBusinessLocationAutoMigration = async () => {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS businesslocation (
        id INT AUTO_INCREMENT PRIMARY KEY,
        businessownerdet_id INT NOT NULL,
        street_breadth DECIMAL(10,2) NULL,
        bus_stop VARCHAR(255) NULL,
        bus_stop_distance DECIMAL(10,2) NULL,
        bank VARCHAR(255) NULL,
        bank_distance DECIMAL(10,2) NULL,
        UNIQUE KEY uq_businesslocation_businessownerdet_id (businessownerdet_id),
        FOREIGN KEY (businessownerdet_id) REFERENCES businessownerdet(id) ON DELETE CASCADE
      )
    `);
    console.log('[auto-migrate] Business location table verified.');
  } catch (error) {
    console.error('[auto-migrate] Could not create business location table:', error?.message || error?.code);
  }

  for (const sql of [
    `ALTER TABLE businessownerpro ADD COLUMN parking_2wheeler BOOLEAN NULL DEFAULT FALSE`,
    `ALTER TABLE businessownerpro ADD COLUMN parking_4wheeler BOOLEAN NULL DEFAULT FALSE`,
  ]) {
    try {
      await pool.execute(sql);
    } catch (error) {
      if (error?.code !== 'ER_DUP_FIELDNAME') {
        console.error('[auto-migrate] Could not add business parking field:', error?.message || error?.code);
      }
    }
  }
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
      `ALTER TABLE job_seeker_profiles ADD COLUMN payment_method VARCHAR(20) NULL`,
      `ALTER TABLE job_seeker_profiles ADD COLUMN payment_status VARCHAR(20) NULL`,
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

const runJobSeekerNotificationsAutoMigration = async () => {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS jobseeker_notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        recipient_mobile VARCHAR(20) NOT NULL,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        company_name VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_jobseeker_notifications_recipient_created (recipient_mobile, created_at)
      )
    `);
    await pool.execute(
      `ALTER TABLE jobseeker_notifications
       ADD COLUMN IF NOT EXISTS is_read TINYINT(1) NOT NULL DEFAULT 0`
    ).catch(async () => {
      const [columns] = await pool.execute(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'jobseeker_notifications' AND COLUMN_NAME = 'is_read'`
      );
      if (columns.length === 0) {
        await pool.execute(
          `ALTER TABLE jobseeker_notifications ADD COLUMN is_read TINYINT(1) NOT NULL DEFAULT 0`
        );
      }
    });
    console.log('[auto-migrate] Job seeker notifications table verified.');
  } catch (error) {
    console.error('[auto-migrate] Could not create job seeker notifications table:', error?.message || error?.code);
  }
};

const startServer = async () => {
  try {
    await checkConnection();
    await runListingApprovalAutoMigrations();
    await runResidentialParkingAutoMigrations();
    await runBusinessLocationAutoMigration();
    await runJobSeekerProfileAutoMigrations();
    await runJobSeekerNotificationsAutoMigration();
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