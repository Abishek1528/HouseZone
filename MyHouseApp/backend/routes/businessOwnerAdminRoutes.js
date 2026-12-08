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
const businessUploadsDir = path.join(__dirname, '../uploads', 'business');

// GET all business owners with property and rent details for admin
router.get('/business/owners', async (req, res) => {
  try {
    const dbName = process.env.DB_NAME || 'cdmrental';

    const loadCols = async (table) => {
      const [cols] = await pool.execute(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
        [dbName, table]
      );
      return cols.map(c => c.COLUMN_NAME.toLowerCase());
    };

    const detCols = await loadCols('businessownerdet');
    const proCols = await loadCols('businessownerpro');
    const rentCols = await loadCols('businessownerrent');

    const findCol = (columnNames, candidates, fallback = null) => {
      for (const cand of candidates) {
        const exact = columnNames.find(col => col === cand.toLowerCase());
        if (exact) return exact;
      }
      for (const cand of candidates) {
        const fuzzy = columnNames.find(col => col.includes(cand.toLowerCase()));
        if (fuzzy) return fuzzy;
      }
      return fallback;
    };

    const detPk = findCol(detCols, ['id', 'bo_no', 'bono'], 'id');
    const proFk = findCol(proCols, ['businessownerdet_id', 'bo_no', 'bono', 'owner_id', 'ownerno'], detPk);
    const rentFk = findCol(rentCols, ['businessownerdet_id', 'bo_no', 'bono', 'owner_id', 'ownerno'], detPk);

    const nameCol = findCol(detCols, ['name', 'person', 'owner']);
    const doorNoCol = findCol(detCols, ['door', 'door_no', 'doorno']);
    const streetCol = findCol(detCols, ['street', 'address']);
    const areaCol = findCol(detCols, ['area', 'location']);
    const pincodeCol = findCol(detCols, ['pin', 'pincode', 'postal', 'zipcode']);
    const cityCol = findCol(detCols, ['city']);
    const contactCol = findCol(detCols, ['contact', 'phone', 'phno']);

    const doorFacingCol = findCol(proCols, ['facing', 'door_facing']);
    const propertyTypeCol = findCol(proCols, ['property', 'type']);
    const lengthCol = findCol(proCols, ['length', 'length_feet', 'area_length']);
    const breadthCol = findCol(proCols, ['breadth', 'breadth_feet', 'area_breadth']);
    const restroomCol = findCol(proCols, ['washroom_available', 'restroom_available', 'restroom', 'toilet']);
    const floorCol = findCol(proCols, ['floor', 'number', 'floor_number']);
    const parking2Col = findCol(proCols, ['parking_2wheeler', 'parking2wheeler']);
    const parking4Col = findCol(proCols, ['parking_4wheeler', 'parking4wheeler']);

    const advanceCol = findCol(rentCols, ['advance', 'advance_amount']);
    const monthlyRentCol = findCol(rentCols, ['rent', 'monthly_rent']);
    const leaseAmountCol = findCol(rentCols, ['lease', 'lease_amount']);
    const rentImagesCol = findCol(rentCols, ['images', 'property_images', 'photos']);

    const query = `
      SELECT 
        det.${detPk} as id,
        det.${nameCol} as ownerName,
        det.${doorNoCol} as doorNo,
        det.${streetCol} as street,
        det.${areaCol} as area,
        det.${pincodeCol} as pincode,
        det.${cityCol} as city,
        det.${contactCol} as contactNo,
        det.approval_status as approvalStatus,
        det.payment_method as paymentMethod,
        det.payment_status as paymentStatus,
        det.rental_type as rentalType,
        pro.${doorFacingCol} as doorFacing,
        pro.${propertyTypeCol} as propertyType,
        pro.${lengthCol} as areaLength,
        pro.${breadthCol} as areaBreadth,
        pro.${restroomCol} as restroomAvailable,
        ${parking2Col ? `pro.${parking2Col}` : 'NULL'} as parking2Wheeler,
        ${parking4Col ? `pro.${parking4Col}` : 'NULL'} as parking4Wheeler,
        pro.${floorCol} as floorNumber,
        rent.${advanceCol} as advanceAmount,
        rent.${monthlyRentCol} as monthlyRent,
        rent.${leaseAmountCol} as leaseAmount,
        loc.street_breadth as streetSize,
        loc.bus_stop as nearbyBusStop,
        loc.bus_stop_distance as nearbyBusStopDistance,
        loc.bank as nearbyBank,
        loc.bank_distance as nearbyBankDistance
        ${rentImagesCol ? `, rent.\`${rentImagesCol}\` as rent_images` : ''}
      FROM businessownerdet det
      LEFT JOIN businessownerpro pro ON det.${detPk} = pro.${proFk}
      LEFT JOIN businessownerrent rent ON det.${detPk} = rent.${rentFk}
      LEFT JOIN businesslocation loc ON det.${detPk} = loc.businessownerdet_id
      WHERE det.approval_status != 'draft'
      ORDER BY det.${detPk} DESC
    `;

    const [rows] = await pool.execute(query);

    const results = rows.map(row => {
      const images = collectNormalizedImages([row.rent_images], req, 'business');
      delete row.rent_images;

      if (images.length === 0 && fs.existsSync(businessUploadsDir)) {
        try {
          const files = fs.readdirSync(businessUploadsDir);
          const prefix = `business-${row.id}-`;
          const matching = files
            .filter(f => f.startsWith(prefix))
            .map(f => `${req.protocol}://${req.get('host')}/uploads/business/${f}`);
          images.push(...matching);
        } catch (_) {}
      }
      return { ...row, images };
    });

    res.status(200).json(results);
  } catch (error) {
    console.error('Error fetching business owners:', error);
    res.status(500).json({ message: 'Error fetching business owners', error: error.message });
  }
});

router.post('/business/location-amenities', async (req, res) => {
  try {
    const { businessId, streetSizeBreadth, nearbyBusStop, busStopDistance, nearbyBank, bankDistance } = req.body || {};
    const id = Number(businessId);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'A valid businessId is required' });
    }

    const streetSize = Number(streetSizeBreadth);
    const busStop = typeof nearbyBusStop === 'string' ? nearbyBusStop.trim() : '';
    const bank = typeof nearbyBank === 'string' ? nearbyBank.trim() : '';
    const busStopUnavailable = busStop.toLowerCase() === 'n/a';
    const bankUnavailable = bank.toLowerCase() === 'n/a';
    const busDistance = busStopUnavailable ? null : Number(busStopDistance);
    const bankProximity = bankUnavailable ? null : Number(bankDistance);

    if (!Number.isFinite(streetSize) || streetSize <= 0) {
      return res.status(400).json({ message: 'Street size must be a positive number' });
    }
    if (!busStop) {
      return res.status(400).json({ message: 'Enter a bus stop name or N/A' });
    }
    if (!bank) {
      return res.status(400).json({ message: 'Enter a bank name or N/A' });
    }
    if (!busStopUnavailable && (
      busStopDistance === undefined || busStopDistance === null ||
      String(busStopDistance).trim() === '' || !Number.isFinite(busDistance) || busDistance < 0
    )) {
      return res.status(400).json({ message: 'A valid bus stop distance is required' });
    }
    if (!bankUnavailable && (
      bankDistance === undefined || bankDistance === null ||
      String(bankDistance).trim() === '' || !Number.isFinite(bankProximity) || bankProximity < 0
    )) {
      return res.status(400).json({ message: 'A valid bank distance is required' });
    }

    const [owners] = await pool.execute('SELECT id FROM businessownerdet WHERE id = ?', [id]);
    if (owners.length === 0) return res.status(404).json({ message: 'Business listing not found' });

    await pool.execute(
      `INSERT INTO businesslocation
        (businessownerdet_id, street_breadth, bus_stop, bus_stop_distance, bank, bank_distance)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        street_breadth = VALUES(street_breadth),
        bus_stop = VALUES(bus_stop),
        bus_stop_distance = VALUES(bus_stop_distance),
        bank = VALUES(bank),
        bank_distance = VALUES(bank_distance)`,
      [id, streetSize, busStop, busDistance, bank, bankProximity]
    );

    res.status(200).json({ message: 'Business location details updated successfully' });
  } catch (error) {
    console.error('Error updating business location details:', error);
    res.status(500).json({
      message: error.message || 'Error updating business location details',
      error: error.message,
    });
  }
});

export default router;
