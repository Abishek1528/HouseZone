import { Router } from 'express';
import { pool } from '../config/database.js';

const router = Router();

// API endpoint for saving residential step 1 details to existing resowndet table
router.post('/residential/step1', async (req, res) => {
  try {
    const {
      name,
      doorNo,
      street,
      pincode,
      area,
      city,
      contactNo
    } = req.body;

    const requiredColumns = [
      `ALTER TABLE resowndet ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'approved'`,
      `ALTER TABLE resowndet ADD COLUMN payment_method VARCHAR(20) NULL`,
      `ALTER TABLE resowndet ADD COLUMN payment_status VARCHAR(20) NULL`,
      `ALTER TABLE resowndet ADD COLUMN rental_type VARCHAR(20) NULL`
    ];
    for (const sql of requiredColumns) {
      try {
        await pool.execute(sql);
      } catch (migrationError) {
        if (migrationError?.code !== 'ER_DUP_FIELDNAME') throw migrationError;
      }
    }

    // Insert residential step 1 details into existing resowndet table
    const [result] = await pool.execute(
      `INSERT INTO resowndet (
        roName, roDoor, roStreet, roArea, roPin, roCity, roPhNo, approval_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'draft')`,
      [
        name,
        doorNo,
        street,
        area,
        pincode,
        city,
        contactNo
      ]
    );

    res.status(201).json({
      roNo: result.insertId, // Changed from 'id' to 'roNo' for consistency
      message: 'Step 1 saved successfully'
    });
  } catch (error) {
    console.error('Error saving residential step 1 details:', error);
    res.status(500).json({ message: 'Error saving step 1 details', error: error.message });
  }
});

// API endpoint for getting residential step 1 details from existing resowndet table
router.get('/residential/step1/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      `SELECT 
        roNo as id, roName as name, roDoor as doorNo, roStreet as street, 
        roArea as area, roPin as pincode, roCity as city, roPhNo as contactNo
      FROM resowndet 
      WHERE roNo = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'No residential details found' });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.error('Error fetching residential step 1 details:', error);
    res.status(500).json({ message: 'Error fetching step 1 details', error: error.message });
  }
});

export default router;