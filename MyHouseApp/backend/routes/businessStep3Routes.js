import { Router } from 'express';
import { pool } from '../config/database.js';
import upload from '../middleware/upload.js';
import { uploadFilesToCloudinary } from '../config/cloudinary.js';

const router = Router();

const getBusinessRentMeta = async () => {
  const dbName = process.env.DB_NAME || 'cdmrental';
  const tableName = 'businessownerrent';
  const [cols] = await pool.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
    [dbName, tableName]
  );
  const columnNames = cols.map((c) => c.COLUMN_NAME.toLowerCase());
  const findCol = (candidates) => {
    for (const cand of candidates) {
      const exact = columnNames.find((col) => col === cand.toLowerCase());
      if (exact) return exact;
    }
    for (const cand of candidates) {
      const fuzzy = columnNames.find((col) => col.includes(cand.toLowerCase()));
      if (fuzzy) return fuzzy;
    }
    return null;
  };
  return { tableName, columnNames, findCol };
};

// Save business step 3 details into existing businessownerrent table
router.post('/business/step3', async (req, res) => {
  try {
    const { tableName, findCol } = await getBusinessRentMeta();
    const payload = req.body || {};
    if (!['rental', 'lease'].includes(payload.rentalType)) {
      return res.status(400).json({ message: 'A valid rental type (rental or lease) is required' });
    }

    if (!['cash', 'upi'].includes(payload.paymentMethod)) {
      return res.status(400).json({ message: 'A valid payment method (cash or upi) is required' });
    }

    const paymentStatus = payload.paymentMethod === 'upi' ? 'paid' : 'pending';

    const mappings = {
      boNo: findCol(['businessownerdet_id', 'businessownerdet', 'ownerdet_id', 'ownerdet', 'bo_no', 'bono', 'owner_id', 'ownerno']),
      advanceAmount: findCol(['advance', 'advance_amount', 'adv_amount']),
      monthlyRent: findCol(['rent', 'monthly_rent', 'rent_amount']),
      leaseAmount: findCol(['lease', 'lease_amount']),
      images: findCol(['images', 'property_images', 'photos']),
    };

    const insertCols = [];
    const insertVals = [];

    for (const [key, col] of Object.entries(mappings)) {
      if (!col) continue;
      if (key === 'images') {
        const validImages = Array.isArray(payload.images)
          ? payload.images.filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
          : [];
        if (validImages.length > 0) {
          insertCols.push(col);
          insertVals.push(JSON.stringify(validImages));
        }
      } else if (payload[key] !== undefined && payload[key] !== null && payload[key] !== '') {
        insertCols.push(col);
        insertVals.push(payload[key]);
      }
    }

    if (insertCols.length === 0) {
      return res.status(400).json({ message: 'No valid fields found for insertion into businessownerrent' });
    }

    const ownerCol = mappings.boNo;
    const placeholders = insertCols.map(() => '?').join(', ');
    let existingRows = [];
    if (ownerCol && insertCols.includes(ownerCol) && payload.boNo !== undefined && payload.boNo !== null) {
      const [found] = await pool.execute(
        `SELECT id FROM ${tableName} WHERE ${ownerCol} = ? LIMIT 1`,
        [payload.boNo]
      );
      existingRows = found;
    }

    if (existingRows.length > 0) {
      const setPart = insertCols.map((col) => `${col} = ?`).join(', ');
      await pool.execute(`UPDATE ${tableName} SET ${setPart} WHERE id = ?`, [...insertVals, existingRows[0].id]);
    } else {
      await pool.execute(`INSERT INTO ${tableName} (${insertCols.join(', ')}) VALUES (${placeholders})`, insertVals);
    }

    await pool.execute(
      `UPDATE businessownerdet
       SET approval_status = 'pending', payment_method = ?, payment_status = ?, rental_type = ?
       WHERE id = ?`,
      [payload.paymentMethod, paymentStatus, payload.rentalType, payload.boNo]
    );

    res.status(201).json({ message: 'Business step3 saved successfully' });
  } catch (error) {
    console.error('Error saving business step3 details:', error);
    res.status(500).json({ message: 'Error saving business step3 details', error: error.message });
  }
});

// Upload business property images to Cloudinary and save Cloudinary URLs in Aiven (businessownerrent.images)
router.post('/business/images', upload.array('images', 7), async (req, res) => {
  try {
    const boNo = req.body?.boNo;
    if (!boNo) {
      return res.status(400).json({ message: 'boNo is required to associate images' });
    }

    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ message: 'No images uploaded' });
    }

    const uploaded = await uploadFilesToCloudinary(files, {
      category: 'business',
      entityId: boNo,
    });
    const urls = uploaded.map((item) => item.url);

    const { tableName, findCol } = await getBusinessRentMeta();
    const ownerCol = findCol(['businessownerdet_id', 'businessownerdet', 'ownerdet_id', 'ownerdet', 'bo_no', 'bono', 'owner_id', 'ownerno']);
    const imagesCol = findCol(['images', 'property_images', 'photos']);

    if (ownerCol && imagesCol) {
      const [existingRows] = await pool.execute(
        `SELECT id FROM ${tableName} WHERE ${ownerCol} = ? LIMIT 1`,
        [boNo]
      );
      const imagesJson = JSON.stringify(urls);
      if (existingRows.length > 0) {
        await pool.execute(`UPDATE ${tableName} SET ${imagesCol} = ? WHERE id = ?`, [imagesJson, existingRows[0].id]);
      } else {
        await pool.execute(
          `INSERT INTO ${tableName} (${ownerCol}, ${imagesCol}) VALUES (?, ?)`,
          [boNo, imagesJson]
        );
      }
    }

    res.status(201).json({
      message: 'Images uploaded successfully',
      boNo,
      images: urls
    });
  } catch (error) {
    console.error('Error uploading business images:', error);
    res.status(error?.statusCode || 500).json({
      message: error?.message || 'Failed to upload images',
      error: error.message
    });
  }
});

export default router;
