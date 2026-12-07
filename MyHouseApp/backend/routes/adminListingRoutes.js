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

router.patch('/admin/listings/:category/:id/approve', async (req, res) => {
  try {
    const listing = Object.prototype.hasOwnProperty.call(listingTables, req.params.category)
      ? listingTables[req.params.category]
      : null;
    const id = Number(req.params.id);
    if (!listing || !Number.isInteger(id) || id < 1) {
      return res.status(400).json({ message: 'A valid listing category and ID are required' });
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
