import { Router } from 'express';
import { pool } from '../config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { collectNormalizedImages } from '../utils/imageHelpers.js';

const router = Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const residentialUploadsDir = path.join(__dirname, '../uploads', 'residential');

// API endpoint for getting all residential owners for admin view
router.get('/residential/owners', async (req, res) => {
  try {
    const dbName = process.env.DB_NAME || 'cdmrental';
    const [payCols] = await pool.execute(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'resownpay'`,
      [dbName]
    );
    const hasPayImagesCol = payCols.some((c) => c.COLUMN_NAME.toLowerCase() === 'images');
    const payImagesSelect = hasPayImagesCol ? ', rp.images as rp_images' : '';

    // Join all relevant tables to get owner details
    const query = `
      SELECT 
        rd.roNo as id,
        rd.roName as ownerName,
        rd.roDoor as doorNo,
        rd.roStreet as street,
        rd.roArea as area,
        rd.roPin as pincode,
        rd.roCity as city,
        rd.roPhNo as contactNo,
        rd.approval_status as approvalStatus,
        rd.payment_method as paymentMethod,
        rd.payment_status as paymentStatus,
        rd.rental_type as rentalType,
        rh.facing_direction as facingDirection,
        rh.hall_length as hallLength,
        rh.hall_breadth as hallBreadth,
        rh.number_of_bedrooms as numberOfBedrooms,
        rh.kitchen_length as kitchenLength,
        rh.kitchen_breadth as kitchenBreadth,
        rh.number_of_bathrooms as numberOfBathrooms,
        rh.bathroom1_type as bathroom1Type,
        rh.bathroom2_type as bathroom2Type,
        rh.bathroom3_type as bathroom3Type,
        rh.bathroom1_access as bathroom1Access,
        rh.bathroom2_access as bathroom2Access,
        rh.bathroom3_access as bathroom3Access,
        rh.floor_number as floorNumber,
        rh.parking_2wheeler as parking2Wheeler,
        rh.parking_4wheeler as parking4Wheeler,
        rp.advance_amount as advanceAmount,
        rp.monthly_rent as monthlyRent,
        rp.lease_amount as leaseAmount,
        l.street_breadth as streetSize,
        l.bus_stop as nearbyBusStop,
        l.bus_stop_distance as nearbyBusStopDistance,
        l.school as nearbySchool,
        l.school_distance as nearbySchoolDistance,
        l.shopping_mall as nearbyShoppingMall,
        l.shopping_mall_distance as nearbyShoppingMallDistance,
        l.bank as nearbyBank,
        l.bank_distance as nearbyBankDistance,
        c.condition_numbers as conditionNumbers
        ${payImagesSelect}
      FROM resowndet rd
      LEFT JOIN resownho rh ON rd.roNo = rh.roNo
      LEFT JOIN resownpay rp ON rd.roNo = rp.roNo
      LEFT JOIN location l ON rd.roNo = l.roNo
      LEFT JOIN conditions c ON rd.roNo = c.roNo
      WHERE rd.approval_status != 'draft'
      ORDER BY rd.roNo DESC
    `;
    
    const [rows] = await pool.execute(query);
    const bedroomSizesByOwner = new Map();
    if (rows.length > 0) {
      const ownerIds = rows.map((row) => row.id);
      const placeholders = ownerIds.map(() => '?').join(', ');
      const [bedroomRows] = await pool.execute(
        `SELECT roNo, bedroom_number AS bedroomNumber, length, breadth
         FROM bedroom_sizes
         WHERE roNo IN (${placeholders})
         ORDER BY roNo, bedroom_number`,
        ownerIds
      );
      for (const bedroom of bedroomRows) {
        const sizes = bedroomSizesByOwner.get(bedroom.roNo) || [];
        sizes.push(bedroom);
        bedroomSizesByOwner.set(bedroom.roNo, sizes);
      }
    }

    const results = rows.map(row => {
      const images = collectNormalizedImages([row.rp_images], req, 'residential');
      delete row.rp_images;

      if (images.length === 0 && fs.existsSync(residentialUploadsDir)) {
        try {
          const files = fs.readdirSync(residentialUploadsDir);
          const prefix = `residential-${row.id}-`;
          const matching = files
            .filter(f => f.startsWith(prefix))
            .map(f => `${req.protocol}://${req.get('host')}/uploads/residential/${f}`);
          images.push(...matching);
        } catch (_) {}
      }
      return { ...row, images, bedroomSizes: bedroomSizesByOwner.get(row.id) || [] };
    });
    
    res.status(200).json(results);
  } catch (error) {
    console.error('Error fetching residential owners:', error);
    res.status(500).json({ message: 'Error fetching owners', error: error.message });
  }
});

// API endpoint for updating location & amenities details
router.post('/residential/location-amenities', async (req, res) => {
  try {
    const {
      roNo,
      streetSizeBreadth,
      nearbyBusStop,
      busStopDistance,
      nearbySchool,
      schoolDistance,
      nearbyShoppingMall,
      shoppingMallDistance,
      nearbyBank,
      bankDistance
    } = req.body;
    
    console.log('Received location data:', { roNo, streetSizeBreadth, nearbyBusStop, busStopDistance, nearbySchool, schoolDistance, nearbyShoppingMall, shoppingMallDistance, nearbyBank, bankDistance });
    
    const amenityValues = [
      ['Bus stop', nearbyBusStop, busStopDistance],
      ['School', nearbySchool, schoolDistance],
      ['Shopping mall', nearbyShoppingMall, shoppingMallDistance],
      ['Bank', nearbyBank, bankDistance],
    ];
    const normalizedAmenities = [];
    for (const [label, rawName, rawDistance] of amenityValues) {
      const name = typeof rawName === 'string' ? rawName.trim() : '';
      if (!name) {
        return res.status(400).json({ message: `Select ${label} or N/A` });
      }
      if (name.toLowerCase() === 'n/a') {
        normalizedAmenities.push({ name, distance: null });
        continue;
      }
      const distance = Number(rawDistance);
      if (rawDistance === undefined || rawDistance === null || String(rawDistance).trim() === '' ||
          !Number.isFinite(distance) || distance < 0) {
        return res.status(400).json({ message: `A valid distance is required for ${label}` });
      }
      normalizedAmenities.push({ name, distance });
    }

    const streetSize = Number(streetSizeBreadth);
    if (!Number.isFinite(streetSize) || streetSize <= 0) {
      return res.status(400).json({ message: 'Street size must be a positive number' });
    }
    const [busStop, school, shoppingMall, bank] = normalizedAmenities;
    
    // Check if location record already exists for this roNo
    let existingRows = [];
    try {
      [existingRows] = await pool.execute(
        'SELECT roNo FROM location WHERE roNo = ?',
        [roNo]
      );
      console.log('Found existing records:', existingRows.length);
    } catch (queryError) {
      console.error('Error checking existing records:', queryError);
      throw queryError;
    }
    
    if (existingRows.length > 0) {
      // Update existing record
      try {
        await pool.execute(
          `UPDATE location SET
            street_breadth = ?,
            bus_stop = ?,
            bus_stop_distance = ?,
            school = ?,
            school_distance = ?,
            shopping_mall = ?,
            shopping_mall_distance = ?,
            bank = ?,
            bank_distance = ?
          WHERE roNo = ?`,
          [
            streetSize,
            busStop.name,
            busStop.distance,
            school.name,
            school.distance,
            shoppingMall.name,
            shoppingMall.distance,
            bank.name,
            bank.distance,
            roNo
          ]
        );
        console.log('Updated existing location record');
      } catch (updateError) {
        console.error('Error updating location record:', updateError);
        throw updateError;
      }
    } else {
      // Insert new record
      try {
        await pool.execute(
          `INSERT INTO location (
            roNo, street_breadth, bus_stop, bus_stop_distance, school, school_distance,
            shopping_mall, shopping_mall_distance, bank, bank_distance
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            roNo,
            streetSize,
            busStop.name,
            busStop.distance,
            school.name,
            school.distance,
            shoppingMall.name,
            shoppingMall.distance,
            bank.name,
            bank.distance
          ]
        );
        console.log('Inserted new location record');
      } catch (insertError) {
        console.error('Error inserting location record:', insertError);
        throw insertError;
      }
    }
    
    res.status(201).json({
      message: 'Location & amenities details updated successfully'
    });
  } catch (error) {
    console.error('Error updating location & amenities details:', error);
    res.status(500).json({ message: 'Error updating location & amenities details', error: error.message });
  }
});

// API endpoint for saving conditions
router.post('/residential/conditions', async (req, res) => {
  try {
    const { roNo, conditionNumbers } = req.body;
    
    console.log('Received conditions data:', { roNo, conditionNumbers });
    
    // Convert conditionNumbers to JSON string if it's an array
    const conditionNumbersJson = Array.isArray(conditionNumbers) ? JSON.stringify(conditionNumbers) : conditionNumbers;
    
    // Check if conditions record already exists for this roNo
    let existingRows = [];
    try {
      [existingRows] = await pool.execute(
        'SELECT roNo FROM conditions WHERE roNo = ?',
        [roNo]
      );
      console.log('Found existing conditions records:', existingRows.length);
    } catch (queryError) {
      console.error('Error checking existing conditions records:', queryError);
      throw queryError;
    }
    
    if (existingRows.length > 0) {
      // Update existing record
      try {
        await pool.execute(
          `UPDATE conditions SET
            condition_numbers = ?
          WHERE roNo = ?`,
          [conditionNumbersJson, roNo]
        );
        console.log('Updated existing conditions record');
      } catch (updateError) {
        console.error('Error updating conditions record:', updateError);
        throw updateError;
      }
    } else {
      // Insert new record
      try {
        await pool.execute(
          `INSERT INTO conditions (roNo, condition_numbers) VALUES (?, ?)`,
          [roNo, conditionNumbersJson]
        );
        console.log('Inserted new conditions record');
      } catch (insertError) {
        console.error('Error inserting conditions record:', insertError);
        throw insertError;
      }
    }
    
    res.status(201).json({
      message: 'Conditions updated successfully'
    });
  } catch (error) {
    console.error('Error updating conditions:', error);
    res.status(500).json({ message: 'Error updating conditions', error: error.message });
  }
});

export default router;