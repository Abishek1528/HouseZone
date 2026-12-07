import { Router } from 'express';
import { pool } from '../config/database.js';
import upload from '../middleware/upload.js';
import { uploadFilesToCloudinary } from '../config/cloudinary.js';

const router = Router();

// Save vehicles step 2 details into vehiclesdet table
router.post('/vehicles/step2', async (req, res) => {
  const { voNo, vehicles, images, paymentMethod, rentalType, advanceAmount, monthlyRent, leaseAmount } = req.body || {};
  if (!['rental', 'lease'].includes(rentalType)) {
    return res.status(400).json({ message: 'A valid rental type (rental or lease) is required' });
  }

  if (!['cash', 'upi'].includes(paymentMethod)) {
    return res.status(400).json({ message: 'A valid payment method (cash or upi) is required' });
  }

  const paymentStatus = paymentMethod === 'upi' ? 'paid' : 'pending';
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    console.log('Vehicles step2 payload received:', { voNo, vehicleCount: vehicles?.length, imageCount: images?.length });

    if (!voNo) {
      throw new Error("Vehicle owner ID (voNo) is required");
    }

    // Delete existing vehicles for this owner to avoid duplicates
    await connection.execute(`DELETE FROM vehiclesdet WHERE vehiclesowndet_id = ?`, [voNo]);

    // Process vehicles (should be an array)
    const vehicleArray = Array.isArray(vehicles) ? vehicles : [vehicles];
    const validImages = Array.isArray(images)
      ? images.filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
      : [];
    const imagesJson = validImages.length > 0 ? JSON.stringify(validImages) : null;

    for (const vehicle of vehicleArray) {
      const sql = `
        INSERT INTO vehiclesdet (
          vehiclesowndet_id,
          vehicle_type,
          vehicle_name,
          vehicle_model,
          seat_capacity,
          fuel_type,
          ac_charge_per_day,
          ac_charge_per_km,
          ac_waiting_charge_per_hour,
          ac_waiting_charge_per_night,
          ac_fixed,
          nonac_charge_per_day,
          nonac_charge_per_km,
          nonac_waiting_charge_per_hour,
          nonac_waiting_charge_per_night,
          nonac_fixed,
          vehicle_images
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const values = [
        voNo,
        vehicle.type,
        vehicle.name,
        vehicle.model,
        parseInt(vehicle.seatCapacity) || 0,
        vehicle.fuelType,
        // AC Pricing
        parseFloat(vehicle.ac_charge_per_day) || 0,
        parseFloat(vehicle.ac_charge_per_km) || 0,
        parseFloat(vehicle.ac_waiting_charge_per_hour) || 0,
        parseFloat(vehicle.ac_waiting_charge_per_night) || 0,
        vehicle.ac_fixed ? 1 : 0,
        // Non-AC Pricing
        parseFloat(vehicle.nonac_charge_per_day) || 0,
        parseFloat(vehicle.nonac_charge_per_km) || 0,
        parseFloat(vehicle.nonac_waiting_charge_per_hour) || 0,
        parseFloat(vehicle.nonac_waiting_charge_per_night) || 0,
        vehicle.nonac_fixed ? 1 : 0,
        imagesJson
      ];

      console.log('Executing SQL for vehicle:', vehicle.name);
      await connection.execute(sql, values);
    }

    await connection.execute(
      `UPDATE vehiclesowndet
       SET approval_status = 'pending', payment_method = ?, payment_status = ?, rental_type = ?,
           advance_amount = ?, monthly_rent = ?, lease_amount = ?
       WHERE id = ?`,
      [
        paymentMethod,
        paymentStatus,
        rentalType,
        advanceAmount || null,
        monthlyRent || null,
        leaseAmount || null,
        voNo
      ]
    );
    await connection.commit();
    res.status(201).json({ message: 'Vehicles step2 saved successfully' });
  } catch (error) {
    await connection.rollback();
    console.error('Error saving vehicles step2 details:', error);
    res.status(500).json({
      message: 'Error saving vehicles step2 details',
      error: error.message
    });
  } finally {
    connection.release();
  }
});

// Upload vehicle images to Cloudinary and update existing rows if present
router.post('/vehicles/images', upload.array('images', 12), async (req, res) => {
  try {
    const voNo = req.body?.voNo;
    if (!voNo) {
      return res.status(400).json({ message: 'voNo is required to associate images' });
    }

    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ message: 'No images uploaded' });
    }

    const uploaded = await uploadFilesToCloudinary(files, {
      category: 'vehicles',
      entityId: voNo,
    });
    const urls = uploaded.map((item) => item.url);

    // If vehiclesdet rows already exist for this owner, persist the Cloudinary links immediately too
    await pool.execute(
      `UPDATE vehiclesdet SET vehicle_images = ? WHERE vehiclesowndet_id = ?`,
      [JSON.stringify(urls), voNo]
    );

    res.status(201).json({
      message: 'Images uploaded successfully',
      voNo,
      images: urls
    });
  } catch (error) {
    console.error('Error uploading vehicle images:', error);
    res.status(error?.statusCode || 500).json({
      message: error?.message || 'Failed to upload images',
      error: error.message
    });
  }
});

export default router;
