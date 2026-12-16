import { Router } from 'express';
import { pool } from '../config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const router = Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const residentialUploadsDir = path.join(__dirname, '../uploads', 'residential');

const normalizeImageUrl = (url, req) => {
  if (!url) return null;
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http')) return trimmed;
  const host = req.get('host');
  const protocol = req.protocol;
  const basename = path.basename(trimmed);
  if (!basename) return null;
  return `${protocol}://${host}/uploads/residential/${basename}`;
};

const loadImageColumns = async (tableName) => {
  try {
    const dbName = process.env.DB_NAME || 'cdmrental';
    const [cols] = await pool.execute(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
      [dbName, tableName]
    );
    const names = cols.map(c => c.COLUMN_NAME.toLowerCase());
    const found = [];
    const imagesCol = names.find(n => n === 'images' || n.includes('images') || n.includes('photos'));
    if (imagesCol) found.push({ col: imagesCol, type: 'json', tableAlias: null });
    for (let i = 1; i <= 7; i++) {
      const c = names.find(n => n === `image${i}` || n === `shop_photo${i}` || n === `photo${i}`);
      if (c) found.push({ col: c, type: 'single', idx: i, tableAlias: null });
    }
    return found;
  } catch (_) {
    return [];
  }
};

// API endpoint for getting all residential properties for tenant view
router.get('/residential/properties', async (req, res) => {
  try {
    // Extract filter parameters from query
    const { rent, bedrooms, area } = req.query;

    const payImgCols = (await loadImageColumns('resownpay')).map(c => ({ ...c, tableAlias: 'rp' }));
    const hoImgCols = (await loadImageColumns('resownho')).map(c => ({ ...c, tableAlias: 'rh' }));
    const allImgCols = [...payImgCols, ...hoImgCols];

    const imageSelectParts = allImgCols.map(c => `${c.tableAlias}.\`${c.col}\` as ${c.tableAlias}_${c.col}`);
    const imageSelectSql = imageSelectParts.length > 0 ? ', ' + imageSelectParts.join(', ') : '';

    // Build dynamic query with filters
    let query = `
      SELECT 
        rd.roNo as id,
        rd.roArea as area,
        rh.number_of_bedrooms as bedrooms,
        rp.monthly_rent as rent,
        rp.lease_amount as leaseAmount,
        rd.created_at as createdAt
        ${imageSelectSql}
      FROM resowndet rd
      INNER JOIN resownho rh ON rd.roNo = rh.roNo
      INNER JOIN resownpay rp ON rd.roNo = rp.roNo
    `;

    // Build WHERE conditions
    const conditions = ["rd.approval_status = 'approved'"];
    const params = [];

    if (rent) {
      if (rent.endsWith('-plus')) {
        const minRent = Number(rent.replace('-plus', ''));
        conditions.push('(rp.monthly_rent >= ? OR rp.lease_amount >= ?)');
        params.push(minRent, minRent);
      } else if (rent.includes('-')) {
        const [minRent, maxRent] = rent.split('-').map(Number);
        conditions.push('(rp.monthly_rent BETWEEN ? AND ? OR rp.lease_amount BETWEEN ? AND ?)');
        params.push(minRent, maxRent, minRent, maxRent);
      } else {
        // Handle exact rent value
        conditions.push('(rp.monthly_rent = ? OR rp.lease_amount = ?)');
        params.push(Number(rent), Number(rent));
      }
    }

    if (bedrooms) {
      // Handle bedroom filter
      if (bedrooms === '4') { // 3+ BHK
        conditions.push('rh.number_of_bedrooms >= 3');
      } else {
        conditions.push('rh.number_of_bedrooms = ?');
        params.push(Number(bedrooms));
      }
    }

    if (area && area !== '') {
      conditions.push('rd.roArea = ?');
      params.push(area);
    }

    // Add WHERE clause if there are conditions
    query += ' WHERE ' + conditions.join(' AND ');

    query += ' ORDER BY rd.roNo DESC';

    const [rows] = await pool.execute(query, params);

    let filenames = [];
    try {
      filenames = fs.existsSync(residentialUploadsDir) ? fs.readdirSync(residentialUploadsDir) : [];
    } catch (_) {
      filenames = [];
    }

    const origin = `${req.protocol}://${req.get('host')}`;
    const withImages = rows.map(row => {
      const id = row.id ?? row.roNo;
      const images = [];

      for (const imgCol of allImgCols) {
        const raw = row[`${imgCol.tableAlias}_${imgCol.col}`];
        if (imgCol.type === 'json' && raw) {
          try {
            const arr = typeof raw === 'string' ? JSON.parse(raw) : (Array.isArray(raw) ? raw : []);
            for (const item of arr) {
              const n = normalizeImageUrl(item, req);
              if (n) images.push(n);
            }
          } catch (_) {}
        } else if (imgCol.type === 'single' && raw) {
          const n = normalizeImageUrl(raw, req);
          if (n) images.push(n);
        }
        delete row[`${imgCol.tableAlias}_${imgCol.col}`];
      }

      if (images.length === 0 && filenames.length > 0) {
        const prefix = `residential-${id}-`;
        const urls = filenames
          .filter(fn => fn.startsWith(prefix))
          .map(fn => `${origin}/uploads/residential/${fn}`);
        images.push(...urls);
      }

      return { ...row, images };
    });

    res.status(200).json(withImages);
  } catch (error) {
    console.error('Error fetching residential properties:', error);
    res.status(500).json({ message: 'Error fetching properties', error: error.message });
  }
});

// API endpoint for saving tenant details
router.post('/residential/tenant-details', async (req, res) => {
  try {
    const {
      tenant_name,
      job,
      salary,
      native_place,
      current_address,
      mobile_number,
      alternate_number
    } = req.body;
    
    const [result] = await pool.execute(
      `INSERT INTO tenant_details (
        tenant_name, job, salary, native_place, current_address, mobile_number, alternate_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        tenant_name,
        job,
        parseFloat(salary),
        native_place,
        current_address,
        mobile_number,
        alternate_number
      ]
    );
    
    res.status(201).json({
      message: 'Tenant details saved successfully',
      id: result.insertId
    });
  } catch (error) {
    console.error('Error saving tenant details:', error);
    res.status(500).json({ message: 'Error saving tenant details', error: error.message });
  }
});


// GET distinct areas from residential owner listings (for tenant filter)
router.get('/residential/properties/areas', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT DISTINCT rd.roArea as area
       FROM resowndet rd
       WHERE rd.approval_status = 'approved'
         AND rd.roArea IS NOT NULL AND TRIM(rd.roArea) != ''
       ORDER BY rd.roArea ASC`
    );
    const areas = rows
      .map((row) => (row.area != null ? String(row.area).trim() : ''))
      .filter(Boolean);
    res.status(200).json(areas);
  } catch (error) {
    console.error('Error fetching residential property areas:', error);
    res.status(500).json({ message: 'Error fetching residential property areas', error: error.message });
  }
});

router.get('/residential/properties/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const payImgCols = (await loadImageColumns('resownpay')).map(c => ({ ...c, tableAlias: 'rp' }));
    const hoImgCols = (await loadImageColumns('resownho')).map(c => ({ ...c, tableAlias: 'rh' }));
    const allImgCols = [...payImgCols, ...hoImgCols];

    const payImgSelect = payImgCols.map(c => `rp.\`${c.col}\` as rp_${c.col}`).join(', ');
    const payImgSelectSql = payImgSelect ? ', ' + payImgSelect : '';

    const hoImgSelect = hoImgCols.map(c => `rh.\`${c.col}\` as rh_${c.col}`).join(', ');
    const hoImgSelectSql = hoImgSelect ? ', ' + hoImgSelect : '';

    // Get step 1 details (address information), location details, and conditions
    let step1Rows = [];
    try {
      [step1Rows] = await pool.execute(
        `SELECT 
          rd.roNo as id,
          rd.roName as ownerName,
          rd.roDoor as doorNo,
          rd.roStreet as street,
          rd.roArea as area,
          rd.roPin as pincode,
          rd.roCity as city,
          rd.roPhNo as contactNo,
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
        FROM resowndet rd
        LEFT JOIN location l ON rd.roNo = l.roNo
        LEFT JOIN conditions c ON rd.roNo = c.roNo
        WHERE rd.roNo = ? AND rd.approval_status = 'approved'`,
        [id]
      );
    } catch (error) {
      console.error('Error fetching step 1 details:', error);
      return res.status(500).json({ message: 'Error fetching property details', error: error.message });
    }

    if (step1Rows.length === 0) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const propertyDetails = step1Rows[0];

    // Get step 2 details (house details)
    let step2Rows = [];
    try {
      [step2Rows] = await pool.execute(
        `SELECT 
          roNo,
          facing_direction as facingDirection,
          hall_length as hallLength,
          hall_breadth as hallBreadth,
          number_of_bedrooms as numberOfBedrooms,
          kitchen_length as kitchenLength,
          kitchen_breadth as kitchenBreadth,
          number_of_bathrooms as numberOfBathrooms,
          bathroom1_type as bathroom1Type,
          bathroom2_type as bathroom2Type,
          bathroom3_type as bathroom3Type,
          bathroom1_access as bathroom1Access,
          bathroom2_access as bathroom2Access,
          bathroom3_access as bathroom3Access,
          floor_number as floorNumber,
          parking_2wheeler as parking2Wheeler,
          parking_4wheeler as parking4Wheeler
          ${hoImgSelectSql}
        FROM resownho rh
        WHERE rh.roNo = ?`,
        [id]
      );
    } catch (queryError) {
      console.error('Error executing step 2 query:', queryError);
      step2Rows = [];
    }

    const images = [];

    if (step2Rows.length > 0) {
      // Calculate total square feet for hall, kitchen, and bedrooms
      const step2Data = step2Rows[0];

      for (const imgCol of hoImgCols) {
        const raw = step2Data[`rh_${imgCol.col}`];
        if (imgCol.type === 'json' && raw) {
          try {
            const arr = typeof raw === 'string' ? JSON.parse(raw) : (Array.isArray(raw) ? raw : []);
            for (const item of arr) {
              const n = normalizeImageUrl(item, req);
              if (n) images.push(n);
            }
          } catch (_) {}
        } else if (imgCol.type === 'single' && raw) {
          const n = normalizeImageUrl(raw, req);
          if (n) images.push(n);
        }
        delete step2Data[`rh_${imgCol.col}`];
      }

      // Hall total area
      if (step2Data.hallLength && step2Data.hallBreadth) {
        step2Data.hallTotalArea = (step2Data.hallLength * step2Data.hallBreadth).toFixed(2);
      }

      // Kitchen total area
      if (step2Data.kitchenLength && step2Data.kitchenBreadth) {
        step2Data.kitchenTotalArea = (step2Data.kitchenLength * step2Data.kitchenBreadth).toFixed(2);
      }

      // Get bedroom sizes
      const [bedroomRows] = await pool.execute(
        `SELECT 
          bedroom_number as bedroomNumber,
          length,
          breadth
        FROM bedroom_sizes 
        WHERE roNo = ?
        ORDER BY bedroom_number`,
        [id]
      );

      // Calculate bedroom total areas
      step2Data.bedrooms = bedroomRows.map(bedroom => ({
        ...bedroom,
        totalArea: (bedroom.length * bedroom.breadth).toFixed(2)
      }));

      propertyDetails.houseDetails = step2Data;
    }

  // Get step 3 details (payment information)
    const [step3Rows] = await pool.execute(
      `SELECT 
        roNo,
        advance_amount as advanceAmount,
        monthly_rent as monthlyRent,
        lease_amount as leaseAmount
        ${payImgSelectSql}
      FROM resownpay rp
      WHERE rp.roNo = ?`,

      [id]
    );

    if (step3Rows.length > 0) {
      const payData = step3Rows[0];
      for (const imgCol of payImgCols) {
        const raw = payData[`rp_${imgCol.col}`];
        if (imgCol.type === 'json' && raw) {
          try {
            const arr = typeof raw === 'string' ? JSON.parse(raw) : (Array.isArray(raw) ? raw : []);
            for (const item of arr) {
              const n = normalizeImageUrl(item, req);
              if (n) images.push(n);
            }
          } catch (_) {}
        } else if (imgCol.type === 'single' && raw) {
          const n = normalizeImageUrl(raw, req);
          if (n) images.push(n);
        }
        delete payData[`rp_${imgCol.col}`];
      }
      propertyDetails.paymentDetails = payData;
    }

    if (images.length === 0) {
      let filenames = [];
      try {
        filenames = fs.existsSync(residentialUploadsDir) ? fs.readdirSync(residentialUploadsDir) : [];
      } catch (_) {
        filenames = [];
      }
      const prefix = `residential-${id}-`;
      const origin = `${req.protocol}://${req.get('host')}`;
      images.push(...filenames
        .filter(fn => fn.startsWith(prefix))
        .map(fn => `${origin}/uploads/residential/${fn}`));
    }

    propertyDetails.images = images;

    res.status(200).json(propertyDetails);
  } catch (error) {
    console.error('Error fetching residential property details:', error);
    res.status(500).json({ message: 'Error fetching property details', error: error.message });
  }
});

export default router;
