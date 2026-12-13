import { Router } from 'express';
import { pool } from '../config/database.js';

const router = Router();

const findOwnerContactColumn = async (tableName) => {
  const dbName = process.env.DB_NAME || 'cdmrental';
  const [columns] = await pool.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
    [dbName, tableName]
  );
  const names = columns.map((column) => column.COLUMN_NAME);
  const lowerNames = names.map((name) => name.toLower());
  const candidates = ['contact', 'phone', 'phno', 'ph_no', 'mobile'];
  for (const candidate of candidates) {
    const index = lowerNames.findIndex((name) => name.includes(candidate));
    if (index >= 0) return names[index];
  }
  return null;
};

const getTableColumns = async (tableName) => {
  const [columns] = await pool.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [tableName]
  );
  return columns.map((column) => column.COLUMN_NAME);
};

const findColumn = (columns, candidates) => {
  const lowerNames = columns.map((column) => String(column).toLowerCase());
  for (const candidate of candidates) {
    const index = lowerNames.findIndex((name) =>
      name === candidate.toLowerCase() || name.includes(candidate.toLowerCase())
    );
    if (index >= 0) return columns[index];
  }
  return null;
};

const getRowById = async (tableName, idColumn, id) => {
  const columns = await getTableColumns(tableName);
  const column = findColumn(columns, [idColumn]);
  if (!column) return null;
  const [rows] = await pool.execute(
    `SELECT * FROM \`${tableName}\` WHERE \`${column}\` = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
};

// API endpoint for saving new tenant details to the category-specific tenant tables
router.post('/residential/new-tenant-details', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const {
      roNo,
      category,
      tenant_name,
      job,
      salary,
      native_place,
      current_address,
      mobile_number,
      alternate_number
    } = req.body;

    // Map categories to table names and ID column names
    const categoryConfig = {
      residential: { table: 'restenant', idCol: 'roNo' },
      business: { table: 'buitenant', idCol: 'boNo' },
      machinery: { table: 'mactenant', idCol: 'machineryId' },
      vehicles: { table: 'vehtenant', idCol: 'vehicleId' }
    };

    const config = categoryConfig[category];
    if (!config) {
      await connection.rollback();
      return res.status(400).json({ message: 'A valid tenant category is required' });
    }
    if (!roNo) {
      await connection.rollback();
      return res.status(400).json({ message: 'A listing ID is required' });
    }
    const salaryAmount = Number(salary);
    if (!tenant_name?.trim() || !job?.trim() || !native_place?.trim() ||
        !mobile_number?.trim() || !Number.isFinite(salaryAmount) || salaryAmount <= 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Required tenant details are missing or invalid' });
    }

    // Insert tenant details into the appropriate table
    const sql = `INSERT INTO ${config.table} (
        ${config.idCol}, name, job, salary_per_month, native_place, current_address, mobile_number, alternate_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

    const [result] = await connection.execute(sql, [
        roNo,
        tenant_name,
        job,
        salaryAmount,
        native_place,
        current_address,
        mobile_number,
        alternate_number || null
      ]
    );

    await connection.commit();

    res.status(201).json({
      id: result.insertId,
      message: `${category.charAt(0).toUpperCase() + category.slice(1)} tenant details saved successfully`
    });
  } catch (error) {
    await connection.rollback();
    console.error(`Error saving new ${req.body.category || 'tenant'} details:`, error);
    res.status(500).json({ message: 'Error saving tenant details', error: error.message });
  } finally {
    connection.release();
  }
});

// API endpoint for admin to get all tenants with their associated property details
router.get('/admin/residential/tenants-with-properties', async (req, res) => {
  try {
    const [tenants] = await pool.execute('SELECT * FROM restenant ORDER BY id DESC');
    const ownerColumns = await getTableColumns('resowndet');
    const houseColumns = await getTableColumns('resownho');
    const rentColumns = await getTableColumns('resownpay');

    const results = [];
    for (const tenant of tenants) {
      const propertyId = tenant.roNo;
      const owner = await getRowById(
        'resowndet',
        findColumn(ownerColumns, ['rono', 'id']) || 'roNo',
        propertyId
      );
      const house = await getRowById(
        'resownho',
        findColumn(houseColumns, ['rono', 'id']) || 'roNo',
        propertyId
      );
      const rent = await getRowById(
        'resownpay',
        findColumn(rentColumns, ['rono', 'id']) || 'roNo',
        propertyId
      );

      results.push({
        tenantId: tenant.id,
        tenantName: tenant.name,
        job: tenant.job,
        salary: tenant.salary_per_month,
        nativePlace: tenant.native_place,
        currentAddress: tenant.current_address,
        mobileNumber: tenant.mobile_number,
        alternateNumber: tenant.alternate_number,
        propertyId,
        area: owner?.roArea || owner?.area || null,
        city: owner?.roCity || owner?.city || null,
        street: owner?.roStreet || owner?.street || null,
        doorNo: owner?.roDoor || owner?.door_no || null,
        bedrooms: house?.number_of_bedrooms || house?.bedrooms || null,
        facingDirection: house?.facing_direction || house?.facingDirection || null,
        rent: rent?.monthly_rent || rent?.rent_amount || null,
        advance: rent?.advance_amount || rent?.advanceAmount || null,
        ownerName: owner?.roName || owner?.name_of_person || owner?.name || null,
        ownerPhone: owner?.roPhNo || owner?.contact_no || owner?.contact || owner?.phone || null,
      });
    }

    res.status(200).json(results);
  } catch (error) {
    console.error('Error fetching tenants with properties:', error);
    res.status(500).json({ message: 'Error fetching details', error: error.message });
  }
});

// API endpoint for admin to get all business tenants with their associated property details
router.get('/admin/business/tenants-with-properties', async (req, res) => {
  try {
    const [tenants] = await pool.execute('SELECT * FROM buitenant ORDER BY id DESC');
    const ownerColumns = await getTableColumns('businessownerdet');
    const propertyColumns = await getTableColumns('businessownerpro');
    const rentColumns = await getTableColumns('businessownerrent');

    const results = [];
    for (const tenant of tenants) {
      const propertyId = tenant.boNo;
      const owner = await getRowById(
        'businessownerdet',
        findColumn(ownerColumns, ['id']) || 'id',
        propertyId
      );
      const property = await getRowById(
        'businessownerpro',
        findColumn(propertyColumns, ['businessownerdet_id', 'owner', 'bono']) || 'businessownerdet_id',
        propertyId
      );
      const rent = await getRowById(
        'businessownerrent',
        findColumn(rentColumns, ['businessownerdet_id', 'owner', 'bono']) || 'businessownerdet_id',
        propertyId
      );

      results.push({
        tenantId: tenant.id,
        tenantName: tenant.name,
        job: tenant.job,
        salary: tenant.salary_per_month,
        nativePlace: tenant.native_place,
        currentAddress: tenant.current_address,
        mobileNumber: tenant.mobile_number,
        alternateNumber: tenant.alternate_number,
        propertyId,
        area: owner?.area || null,
        city: owner?.city || null,
        street: owner?.street || null,
        doorNo: owner?.door_no || owner?.doorNo || null,
        propertyType: property?.property_type || property?.propertyType || null,
        facingDirection: property?.door_facing || property?.facing_direction || null,
        rent: rent?.monthly_rent || rent?.rent_amount || null,
        advance: rent?.advance_amount || rent?.advanceAmount || null,
        ownerName: owner?.name_of_person || owner?.name || owner?.owner_name || null,
        ownerPhone: owner?.contact_no || owner?.contact || owner?.phone || owner?.phno || null,
      });
    }

    res.status(200).json(results);
  } catch (error) {
    console.error('Error fetching business tenants:', error);
    res.status(500).json({ message: 'Error fetching business details', error: error.message });
  }
});

// API endpoint for admin to get all machinery tenants with their associated item details
router.get('/admin/machinery/tenants-with-items', async (req, res) => {
  try {
    const contactColumn = await findOwnerContactColumn('machinaryowndet');
    const ownerPhoneSelect = contactColumn
      ? `mo.\`${contactColumn}\` as ownerPhone`
      : `NULL as ownerPhone`;
    const [rows] = await pool.execute(`
      SELECT 
        mt.id as tenantId,
        mt.name as tenantName,
        mt.job,
        mt.salary_per_month as salary,
        mt.native_place as nativePlace,
        mt.current_address as currentAddress,
        mt.mobile_number as mobileNumber,
        mt.alternate_number as alternateNumber,
        md.id as propertyId,
        md.machinery_name as itemName,
        md.machinery_type as itemType,
        md.machinery_model as model,
        md.charge_per_day as rent,
        mo.name_of_person as ownerName,
        ${ownerPhoneSelect}
      FROM mactenant mt
      LEFT JOIN machinarydet md ON mt.machineryId = md.id
      LEFT JOIN machinaryowndet mo ON md.machinaryowndet_id = mo.id
      ORDER BY mt.id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching machinery tenants:', error);
    res.status(500).json({ message: 'Error fetching machinery details', error: error.message });
  }
});

// API endpoint for admin to get all vehicle tenants with their associated item details
router.get('/admin/vehicles/tenants-with-items', async (req, res) => {
  try {
    const contactColumn = await findOwnerContactColumn('vehiclesowndet');
    const ownerPhoneSelect = contactColumn
      ? `vo.\`${contactColumn}\` as ownerPhone`
      : `NULL as ownerPhone`;
    const [rows] = await pool.execute(`
      SELECT 
        vt.id as tenantId,
        vt.name as tenantName,
        vt.job,
        vt.salary_per_month as salary,
        vt.native_place as nativePlace,
        vt.current_address as currentAddress,
        vt.mobile_number as mobileNumber,
        vt.alternate_number as alternateNumber,
        vd.id as propertyId,
        vd.vehicle_name as itemName,
        vd.vehicle_type as itemType,
        vd.vehicle_model as model,
        vd.ac_charge_per_day as rent,
        vo.name_of_person as ownerName,
        ${ownerPhoneSelect}
      FROM vehtenant vt
      LEFT JOIN vehiclesdet vd ON vt.vehicleId = vd.id
      LEFT JOIN vehiclesowndet vo ON vd.vehiclesowndet_id = vo.id
      ORDER BY vt.id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching vehicle tenants:', error);
    res.status(500).json({ message: 'Error fetching vehicle details', error: error.message });
  }
});

export default router;
