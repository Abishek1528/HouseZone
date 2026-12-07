import { Router } from 'express';
import { pool } from '../config/database.js';
import upload from '../middleware/upload.js';
import { uploadFilesToCloudinary } from '../config/cloudinary.js';

const router = Router();

// API endpoint for saving residential step 3 details to existing resownpay table
router.post('/residential/step3', async (req, res) => {
  try {
    const {
      roNo,
      advanceAmount,
      monthlyRent,
      leaseAmount,
      images,
      rentalType,
      paymentMethod
    } = req.body;

    if (!['rental', 'lease'].includes(rentalType)) {
      return res.status(400).json({ message: 'A valid rental type (rental or lease) is required' });
    }

    if (!['cash', 'upi'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'A valid payment method (cash or upi) is required' });
    }

    const paymentStatus = paymentMethod === 'upi' ? 'paid' : 'pending';
    const validImages = Array.isArray(images)
      ? images.filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
      : null;
    const imagesJson = validImages && validImages.length > 0 ? JSON.stringify(validImages) : null;

    // Use INSERT ... ON DUPLICATE KEY UPDATE for resownpay and preserve existing images if not supplied
    await pool.execute(
      `INSERT INTO resownpay (
        roNo, advance_amount, monthly_rent, lease_amount, images
      ) VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        advance_amount = VALUES(advance_amount),
        monthly_rent = VALUES(monthly_rent),
        lease_amount = VALUES(lease_amount),
        images = COALESCE(VALUES(images), images)`,
      [
        roNo,
        advanceAmount ? parseFloat(advanceAmount) || 0 : null,
        monthlyRent ? parseFloat(monthlyRent) || 0 : null,
        leaseAmount ? parseFloat(leaseAmount) || null : null,
        imagesJson
      ]
    );

    await pool.execute(
      `UPDATE resowndet
       SET approval_status = 'pending', payment_method = ?, payment_status = ?, rental_type = ?
       WHERE roNo = ?`,
      [paymentMethod, paymentStatus, rentalType, roNo]
    );

    res.status(201).json({
      message: 'Step 3 saved successfully'
    });
  } catch (error) {
    console.error('Error saving residential step 3 details:', error);
    res.status(500).json({ message: 'Error saving step 3 details', error: error.message });
  }
});

// Upload residential images to Cloudinary and persist Cloudinary URLs in Aiven (resownpay.images)
router.post('/residential/images', upload.array('images', 7), async (req, res) => {
  try {
    const roNo = req.body?.roNo;
    if (!roNo) {
      return res.status(400).json({ message: 'roNo is required to associate images' });
    }

    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ message: 'No images uploaded' });
    }

    const uploaded = await uploadFilesToCloudinary(files, {
      category: 'residential',
      entityId: roNo,
    });
    const urls = uploaded.map((item) => item.url);

    await pool.execute(
      `INSERT INTO resownpay (roNo, images) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE images = VALUES(images)`,
      [roNo, JSON.stringify(urls)]
    );

    res.status(201).json({
      message: 'Images uploaded successfully',
      roNo,
      images: urls
    });
  } catch (error) {
    console.error('Error uploading residential images:', error);
    res.status(error?.statusCode || 500).json({
      message: error?.message || 'Failed to upload images',
      error: error.message
    });
  }
});

export default router;
