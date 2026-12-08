import { Router } from 'express';
import { pool } from '../config/database.js';

const router = Router();

const listingTables = {
  residential: { table: 'resowndet', idColumn: 'roNo' },
  business: { table: 'businessownerdet', idColumn: 'id' },
  vehicles: { table: 'vehiclesowndet', idColumn: 'id' },
  machinery: { table: 'machinaryowndet', idColumn: 'id' },
  jobgiver: { table: 'jobgiverdet', idColumn: 'id' },
};

const tenantTables = {
  residential: 'restenant',
  business: 'buitenant',
  vehicles: 'vehtenant',
  machinery: 'mactenant',
};

const isNotAvailable = (value) => String(value || '').trim().toLowerCase() === 'n/a';

const isAmenityComplete = (name, distance) => {
  const amenityName = String(name || '').trim();
  if (!amenityName) return false;
  if (isNotAvailable(amenityName)) return true;
  const parsedDistance = Number(distance);
  return distance !== null && distance !== undefined &&
    String(distance).trim() !== '' && Number.isFinite(parsedDistance) && parsedDistance >= 0;
};

const hasConditions = (value) => {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
};

router.get('/admin/listings/pending-counts', async (req, res) => {
  try {
    const counts = {};
    for (const [category, { table }] of Object.entries(listingTables)) {
      const [rows] = await pool.execute(
        `SELECT COUNT(*) AS count FROM ${table} WHERE approval_status = 'pending'`
      );
      counts[category] = Number(rows[0].count);
    }
    res.status(200).json(counts);
  } catch (error) {
    console.error('Error fetching pending listing counts:', error);
    res.status(500).json({ message: 'Error fetching pending listing counts', error: error.message });
  }
});

router.get('/admin/tenants/application-counts', async (req, res) => {
  try {
    const counts = {};
    for (const [category, table] of Object.entries(tenantTables)) {
      const [rows] = await pool.execute(`SELECT COUNT(*) AS count FROM ${table}`);
      counts[category] = Number(rows[0].count);
    }
    res.status(200).json(counts);
  } catch (error) {
    console.error('Error fetching tenant application counts:', error);
    res.status(500).json({ message: 'Error fetching tenant application counts', error: error.message });
  }
});

router.patch('/admin/listings/:category/:id/approve', async (req, res) => {
  try {
    const listing = Object.prototype.hasOwnProperty.call(listingTables, req.params.category)
      ? listingTables[req.params.category]
      : null;
    const id = Number(req.params.id);
    if (!listing || !Number.isInteger(id) || id < 1) {
      return res.status(400).json({ message: 'A valid listing category and ID are required' });
    }

    if (req.params.category === 'residential') {
      const [rows] = await pool.execute(
        `SELECT l.street_breadth, l.bus_stop, l.bus_stop_distance,
                l.school, l.school_distance, l.shopping_mall, l.shopping_mall_distance,
                l.bank, l.bank_distance, c.condition_numbers
         FROM location l
         LEFT JOIN conditions c ON c.roNo = l.roNo
         WHERE l.roNo = ?`,
        [id]
      );
      const details = rows[0];
      const locationComplete = details &&
        Number.isFinite(Number(details.street_breadth)) && Number(details.street_breadth) > 0 &&
        isAmenityComplete(details.bus_stop, details.bus_stop_distance) &&
        isAmenityComplete(details.school, details.school_distance) &&
        isAmenityComplete(details.shopping_mall, details.shopping_mall_distance) &&
        isAmenityComplete(details.bank, details.bank_distance);
      if (!locationComplete || !hasConditions(details?.condition_numbers)) {
        return res.status(409).json({ message: 'Update residential location amenities and conditions before approval' });
      }
    }

    if (req.params.category === 'business') {
      const [rows] = await pool.execute(
        `SELECT street_breadth, bus_stop, bus_stop_distance, bank, bank_distance
         FROM businesslocation
         WHERE businessownerdet_id = ?`,
        [id]
      );
      const details = rows[0];
      const locationComplete = details &&
        Number.isFinite(Number(details.street_breadth)) && Number(details.street_breadth) > 0 &&
        isAmenityComplete(details.bus_stop, details.bus_stop_distance) &&
        isAmenityComplete(details.bank, details.bank_distance);
      if (!locationComplete) {
        return res.status(409).json({ message: 'Update business location amenities before approval' });
      }
    }

    const [result] = await pool.execute(
      `UPDATE ${listing.table} SET approval_status = 'approved' WHERE ${listing.idColumn} = ?`,
      [id]
    );
    if (result.affectedRows === 0) {
      const [rows] = await pool.execute(
        `SELECT ${listing.idColumn} FROM ${listing.table} WHERE ${listing.idColumn} = ?`,
        [id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ message: 'Listing not found' });
      }
    }
    res.status(200).json({ message: 'Listing approved successfully' });
  } catch (error) {
    console.error('Error approving listing:', error);
    res.status(500).json({ message: 'Error approving listing', error: error.message });
  }
});

export default router;
