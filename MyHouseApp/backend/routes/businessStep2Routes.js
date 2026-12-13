import { Router } from 'express';
import { pool } from '../config/database.js';

const router = Router();

// Save business step 2 details into existing businessownerpro table
router.post('/business/step2', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const dbName = process.env.DB_NAME || 'cdmrental';
    const tableName = 'businessownerpro';

    const payload = req.body || {};

    // Fetch columns for the target table
    const [cols] = await pool.execute(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
      [dbName, tableName]
    );

    const columnNames = cols.map(c => c.COLUMN_NAME.toLowerCase());

    const findCol = (candidates) => {
      for (const cand of candidates) {
        const found = columnNames.find(col => col.includes(cand.toLowerCase()));
        if (found) return found;
      }
      return null;
    };

    const mappings = {
      boNo: findCol(['businessownerdet_id', 'businessownerdet', 'ownerdet_id', 'ownerdet', 'bo_no', 'bono', 'owner_id', 'ownerno']),
      doorFacing: findCol(['facing', 'door_facing', 'doorfacing']),
      propertyType: findCol(['property', 'property_type', 'ptype']),
      areaLength: findCol(['length', 'area_length', 'arealength']),
      areaBreadth: findCol(['breadth', 'area_breadth', 'areabreadth']),
      restroomAvailable: findCol(['restroom', 'toilet', 'washroom']),
      parking2Wheeler: findCol(['parking_2wheeler', 'parking2wheeler']),
      parking4Wheeler: findCol(['parking_4wheeler', 'parking4wheeler']),
      floorNumber: findCol(['floor', 'floor_number', 'fno'])
    };

    const insertCols = [];
    const insertVals = [];

    for (const [key, col] of Object.entries(mappings)) {
      if (col && payload[key] !== undefined && payload[key] !== null && payload[key] !== '') {
        insertCols.push(col);
        if (key === 'floorNumber') {
          const floorValue = String(payload[key]).trim().toLowerCase();
          const floorNumber = floorValue === 'ground' || floorValue === 'ground floor'
            ? 0
            : /^\d+$/.test(floorValue)
              ? Number(floorValue)
              : NaN;

          if (!Number.isInteger(floorNumber) || floorNumber < 0) {
            await connection.rollback();
            return res.status(400).json({ message: 'A valid floor number is required' });
          }

          insertVals.push(floorNumber);
        } else if (['restroomAvailable', 'parking2Wheeler', 'parking4Wheeler'].includes(key)) {
          const value = payload[key];
          const normalized = value === true || value === 1 || String(value).toLowerCase() === 'yes' || String(value) === '1'
            ? 1
            : value === false || value === 0 || String(value).toLowerCase() === 'no' || String(value) === '0'
              ? 0
              : null;
          if (normalized === null) {
            await connection.rollback();
            return res.status(400).json({ message: `A valid yes/no value is required for ${key}` });
          }
          insertVals.push(normalized);
        } else {
          insertVals.push(payload[key]);
        }
      }
    }

    if (insertCols.length === 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'No valid fields found for insertion into businessownerpro' });
    }

    // businessownerpro has no unique key on the owner column, so upsert manually
    // (update when a row already exists) to avoid duplicate rows per owner.
    const ownerCol = mappings.boNo;
    const placeholders = insertCols.map(() => '?').join(', ');
    let existingRows = [];
    if (ownerCol && insertCols.includes(ownerCol) && payload.boNo !== undefined && payload.boNo !== null) {
      const [found] = await connection.execute(
        `SELECT id FROM ${tableName} WHERE ${ownerCol} = ? LIMIT 1`,
        [payload.boNo]
      );
      existingRows = found;
    }

    if (existingRows.length > 0) {
      const setPart = insertCols.map(col => `${col} = ?`).join(', ');
      await connection.execute(`UPDATE ${tableName} SET ${setPart} WHERE id = ?`, [...insertVals, existingRows[0].id]);
    } else {
      const sql = `INSERT INTO ${tableName} (${insertCols.join(', ')}) VALUES (${placeholders})`;
      await connection.execute(sql, insertVals);
    }

    if (payload.streetSizeBreadth !== undefined) {
      const streetSize = Number(payload.streetSizeBreadth);
      const busUnavailable = String(payload.nearbyBusStop || '').trim().toLowerCase() === 'n/a';
      const bankUnavailable = String(payload.nearbyBank || '').trim().toLowerCase() === 'n/a';
      await connection.execute(
        `INSERT INTO businesslocation
          (businessownerdet_id, street_breadth, bus_stop, bus_stop_distance, bank, bank_distance)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          street_breadth = VALUES(street_breadth),
          bus_stop = VALUES(bus_stop),
          bus_stop_distance = VALUES(bus_stop_distance),
          bank = VALUES(bank),
          bank_distance = VALUES(bank_distance)`,
        [
          payload.boNo,
          streetSize,
          payload.nearbyBusStop || null,
          busUnavailable ? null : Number(payload.busStopDistance),
          payload.nearbyBank || null,
          bankUnavailable ? null : Number(payload.bankDistance),
        ]
      );
    }

    await connection.commit();

    res.status(201).json({ message: 'Business step2 saved successfully' });
  } catch (error) {
    await connection.rollback();
    console.error('Error saving business step2 details:', error);
    res.status(500).json({ message: 'Error saving business step2 details', error: error.message });
  } finally {
    connection.release();
  }
});

export default router;
