import { Router } from 'express';
import { pool } from '../config/database.js';

const router = Router();

const DEFAULT_JOB_TITLES = [
  'Manager',
  'Cashier',
  'Salesperson',
  'Accountant',
  'Supervisor',
  'Helper',
  'Others'
];

const DEFAULT_JOB_AREAS = [
  'Vandigate',
  'Ammapettai',
  'Omakulam',
  'Anamalai Nagar',
  'Chidambaram Town'
];

const DEFAULT_FORM_OPTIONS = {
  residential: {
    area: ['Vandigate', 'Ammapettai', 'Omakulam', 'Anamalai Nagar', 'Chidambaram Town'],
    busStop: ['Vandigate', 'Main Busstand', 'Kanjithotimunai', 'Depo', 'South Car Street', 'N/A'],
    school: ['Kamraj Matric', 'Kamraj CBSE', 'Raghavendra CBSE', 'Edison', 'Oxford', 'Kamraj Main', 'Venus Matric', 'N/A'],
    shoppingMall: ['National', 'Noothanam', 'Metro Hyper Mall', 'VK Mart', 'Asian', 'N/A'],
    bank: ['Indian', 'HDFC', 'Canara', 'Central', 'SBI', 'N/A']
  },
  business: {
    area: ['Vandigate', 'Ammapettai', 'Omakulam', 'Anamalai Nagar', 'Chidambaram Town'],
    busStop: ['Vandigate', 'Main Busstand', 'Kanjithotimunai', 'Depo', 'South Car Street', 'N/A'],
    bank: ['Indian', 'HDFC', 'Canara', 'Central', 'SBI', 'N/A']
  },
  job: { area: DEFAULT_JOB_AREAS },
  vehicles: { area: ['Vandigate', 'Ammapettai', 'Omakulam', 'Anamalai Nagar', 'Chidambaram Town'] },
  machinery: { area: ['Vandigate', 'Ammapettai', 'Omakulam', 'Anamalai Nagar', 'Chidambaram Town'] }
};

let tablesInitialized = false;

// Ensure tables exist and seed defaults
const ensureTables = async () => {
  if (tablesInitialized) return;
  try {
    // 1. job_titles
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS job_titles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    for (const title of DEFAULT_JOB_TITLES) {
      try {
        await pool.execute('INSERT IGNORE INTO job_titles (title) VALUES (?)', [title]);
      } catch (_) {}
    }

    // 2. job_areas
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS job_areas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    for (const area of DEFAULT_JOB_AREAS) {
      try {
        await pool.execute('INSERT IGNORE INTO job_areas (name) VALUES (?)', [area]);
      } catch (_) {}
    }

    await pool.execute(`
      CREATE TABLE IF NOT EXISTS form_options (
        id INT AUTO_INCREMENT PRIMARY KEY,
        category VARCHAR(50) NOT NULL,
        option_type VARCHAR(50) NOT NULL,
        name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY form_option_unique (category, option_type, name)
      )
    `);

    for (const [category, types] of Object.entries(DEFAULT_FORM_OPTIONS)) {
      for (const [optionType, names] of Object.entries(types)) {
        for (const name of names) {
          try {
            await pool.execute(
              'INSERT IGNORE INTO form_options (category, option_type, name) VALUES (?, ?, ?)',
              [category, optionType, name]
            );
          } catch (_) {}
        }
      }
    }

    tablesInitialized = true;
  } catch (error) {
    console.error('Error initializing job options tables:', error);
  }
};

// GET all job titles
router.get('/job-options/titles', async (req, res) => {
  try {
    await ensureTables();
    const [rows] = await pool.execute('SELECT * FROM job_titles ORDER BY id ASC');
    // If rows are empty, fallback to default titles
    if (!rows || rows.length === 0) {
      return res.status(200).json(DEFAULT_JOB_TITLES.map((t, idx) => ({ id: idx + 1, title: t })));
    }
    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching job titles:', error);
    res.status(200).json(DEFAULT_JOB_TITLES.map((t, idx) => ({ id: idx + 1, title: t })));
  }
});

// POST add new job title
router.post('/job-options/titles', async (req, res) => {
  try {
    await ensureTables();
    const { title } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: 'Job title is required' });
    }

    const trimmedTitle = String(title).trim();

    // Check if already exists
    const [existing] = await pool.execute('SELECT * FROM job_titles WHERE LOWER(title) = LOWER(?)', [trimmedTitle]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Job title already exists', item: existing[0] });
    }

    const [result] = await pool.execute('INSERT INTO job_titles (title) VALUES (?)', [trimmedTitle]);
    res.status(201).json({
      id: result.insertId,
      title: trimmedTitle,
      message: 'Job title added successfully'
    });
  } catch (error) {
    console.error('Error adding job title:', error);
    res.status(500).json({ message: 'Failed to add job title', error: error.message });
  }
});

// DELETE job title
router.delete('/job-options/titles/:id', async (req, res) => {
  try {
    await ensureTables();
    const { id } = req.params;
    await pool.execute('DELETE FROM job_titles WHERE id = ?', [id]);
    res.status(200).json({ message: 'Job title deleted successfully' });
  } catch (error) {
    console.error('Error deleting job title:', error);
    res.status(500).json({ message: 'Failed to delete job title', error: error.message });
  }
});

// GET all job areas
router.get('/job-options/areas', async (req, res) => {
  try {
    await ensureTables();
    const [rows] = await pool.execute('SELECT * FROM job_areas ORDER BY id ASC');
    if (!rows || rows.length === 0) {
      return res.status(200).json(DEFAULT_JOB_AREAS.map((a, idx) => ({ id: idx + 1, name: a })));
    }
    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching job areas:', error);
    res.status(200).json(DEFAULT_JOB_AREAS.map((a, idx) => ({ id: idx + 1, name: a })));
  }
});

// POST add new job area
router.post('/job-options/areas', async (req, res) => {
  try {
    await ensureTables();
    const { name } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Area name is required' });
    }

    const trimmedName = String(name).trim();

    // Check if already exists
    const [existing] = await pool.execute('SELECT * FROM job_areas WHERE LOWER(name) = LOWER(?)', [trimmedName]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Area already exists', item: existing[0] });
    }

    const [result] = await pool.execute('INSERT INTO job_areas (name) VALUES (?)', [trimmedName]);
    await pool.execute(
      'INSERT IGNORE INTO form_options (category, option_type, name) VALUES (?, ?, ?)',
      ['job', 'area', trimmedName]
    );
    res.status(201).json({
      id: result.insertId,
      name: trimmedName,
      message: 'Area added successfully'
    });
  } catch (error) {
    console.error('Error adding job area:', error);
    res.status(500).json({ message: 'Failed to add job area', error: error.message });
  }
});

// DELETE job area
router.delete('/job-options/areas/:id', async (req, res) => {
  try {
    await ensureTables();
    const { id } = req.params;
    const [areaRows] = await pool.execute('SELECT name FROM job_areas WHERE id = ?', [id]);
    await pool.execute('DELETE FROM job_areas WHERE id = ?', [id]);
    if (areaRows[0]?.name) {
      await pool.execute(
        'DELETE FROM form_options WHERE category = ? AND option_type = ? AND name = ?',
        ['job', 'area', areaRows[0].name]
      );
    }
    res.status(200).json({ message: 'Area deleted successfully' });
  } catch (error) {
    console.error('Error deleting job area:', error);
    res.status(500).json({ message: 'Failed to delete area', error: error.message });
  }
});

router.get('/form-options/:category/:optionType', async (req, res) => {
  try {
    await ensureTables();
    const category = String(req.params.category || '').trim().toLowerCase();
    const optionType = String(req.params.optionType || '').trim();
    const [rows] = await pool.execute(
      'SELECT id, name FROM form_options WHERE LOWER(category) = ? AND option_type = ? ORDER BY id ASC',
      [category, optionType]
    );
    if (!rows || rows.length === 0) {
      const defaults = DEFAULT_FORM_OPTIONS[category]?.[optionType] || [];
      return res.status(200).json(defaults.map((name, index) => ({ id: index + 1, name })));
    }
    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching form options:', error);
    res.status(500).json({ message: 'Failed to fetch form options' });
  }
});

router.post('/form-options/:category/:optionType', async (req, res) => {
  try {
    await ensureTables();
    const category = String(req.params.category || '').trim().toLowerCase();
    const optionType = String(req.params.optionType || '').trim();
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ message: 'Option name is required' });

    const [existing] = await pool.execute(
      'SELECT id, name FROM form_options WHERE LOWER(category) = ? AND option_type = ? AND LOWER(name) = LOWER(?)',
      [category, optionType, name]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'This option already exists', item: existing[0] });
    }

    const [result] = await pool.execute(
      'INSERT INTO form_options (category, option_type, name) VALUES (?, ?, ?)',
      [category, optionType, name]
    );
    if (category === 'job' && optionType === 'area') {
      await pool.execute('INSERT IGNORE INTO job_areas (name) VALUES (?)', [name]);
    }
    res.status(201).json({ id: result.insertId, name, category, optionType });
  } catch (error) {
    console.error('Error adding form option:', error);
    res.status(500).json({ message: 'Failed to add form option' });
  }
});

router.delete('/form-options/:category/:optionType/:id', async (req, res) => {
  try {
    await ensureTables();
    const [optionRows] = await pool.execute(
      'SELECT name FROM form_options WHERE id = ?',
      [req.params.id]
    );
    await pool.execute(
      'DELETE FROM form_options WHERE id = ? AND LOWER(category) = ? AND option_type = ?',
      [req.params.id, String(req.params.category).toLowerCase(), req.params.optionType]
    );
    if (String(req.params.category).toLowerCase() === 'job' && req.params.optionType === 'area' && optionRows[0]?.name) {
      await pool.execute('DELETE FROM job_areas WHERE name = ?', [optionRows[0].name]);
    }
    res.status(200).json({ message: 'Form option deleted successfully' });
  } catch (error) {
    console.error('Error deleting form option:', error);
    res.status(500).json({ message: 'Failed to delete form option' });
  }
});

export default router;
