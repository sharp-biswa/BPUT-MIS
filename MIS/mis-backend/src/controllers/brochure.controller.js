const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { eq, desc } = require('drizzle-orm');
const db = require('../config/drizzle');
const { brochures } = require('../schema');
const { logAudit } = require('../utils/auditLogger');

const uploadDir = path.resolve(__dirname, '../../uploads/brochures');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${safeName}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF documents (.pdf) are permitted for institutional placement brochures.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 60 * 1024 * 1024 }, // 60MB maximum
}).single('brochure');

// GET /api/brochures/active (Public)
exports.getActiveBrochure = async (req, res) => {
  try {
    const [active] = await db
      .select()
      .from(brochures)
      .where(eq(brochures.isActive, true))
      .orderBy(desc(brochures.id))
      .limit(1);

    if (!active) {
      return res.json({
        title: 'CUPGS, BPUT, Odisha - Institutional Placement Brochure',
        fileName: 'CUPGS_Placement_Brochure.pdf',
        downloadUrl: '/data/brochures/CUPGS_Placement_Brochure.pdf',
        fileSize: 34576509,
        formattedSize: '32.97 MB',
        academicYear: '2026-2027',
        updatedAt: new Date().toISOString(),
      });
    }

    const formattedSize = active.fileSize
      ? `${(active.fileSize / (1024 * 1024)).toFixed(2)} MB`
      : '32.97 MB';

    res.json({
      ...active,
      formattedSize,
      downloadUrl: `/api/brochures/download`,
    });
  } catch (err) {
    console.error('[brochure.controller] getActiveBrochure error:', err);
    res.status(500).json({ error: 'Failed to retrieve brochure metadata.' });
  }
};

// GET /api/brochures (Main Admin - List all brochures including archives)
exports.getAllBrochures = async (req, res) => {
  try {
    const list = await db
      .select()
      .from(brochures)
      .orderBy(desc(brochures.isActive), desc(brochures.id));

    const formatted = list.map(b => ({
      ...b,
      formattedSize: b.fileSize ? `${(b.fileSize / (1024 * 1024)).toFixed(2)} MB` : '32.97 MB',
      downloadUrl: `/api/brochures/${b.id}/download`,
    }));

    res.json(formatted);
  } catch (err) {
    console.error('[brochure.controller] getAllBrochures error:', err);
    res.status(500).json({ error: 'Failed to retrieve brochures list.' });
  }
};

// GET /api/brochures/download (Public - Downloads active brochure)
exports.downloadBrochure = async (req, res) => {
  try {
    const [active] = await db
      .select()
      .from(brochures)
      .where(eq(brochures.isActive, true))
      .orderBy(desc(brochures.id))
      .limit(1);

    let filePath;
    let fileName = 'CUPGS_Placement_Brochure.pdf';

    if (active && active.filePath) {
      filePath = path.resolve(__dirname, '../..', active.filePath.replace(/^\//, ''));
      fileName = active.fileName || fileName;
    }

    if (!filePath || !fs.existsSync(filePath)) {
      filePath = path.resolve(uploadDir, 'CUPGS_Placement_Brochure.pdf');
    }
    if (!fs.existsSync(filePath)) {
      filePath = path.resolve(__dirname, '../../../react-app/public/data/brochures/CUPGS_Placement_Brochure.pdf');
    }
    if (!fs.existsSync(filePath)) {
      filePath = path.resolve(__dirname, '../../../DATA/CUPGS, BPUT, Odisha - Brochure.pdf');
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Placement brochure file not found on server.' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.sendFile(filePath);
  } catch (err) {
    console.error('[brochure.controller] downloadBrochure error:', err);
    res.status(500).json({ error: 'Failed to download placement brochure.' });
  }
};

// GET /api/brochures/:id/download (Downloads specific brochure by ID)
exports.downloadBrochureById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [item] = await db.select().from(brochures).where(eq(brochures.id, id)).limit(1);
    if (!item) {
      return res.status(404).json({ error: 'Brochure not found.' });
    }

    let filePath = path.resolve(__dirname, '../..', item.filePath.replace(/^\//, ''));
    if (!fs.existsSync(filePath)) {
      filePath = path.resolve(uploadDir, 'CUPGS_Placement_Brochure.pdf');
    }
    if (!fs.existsSync(filePath)) {
      filePath = path.resolve(__dirname, '../../../react-app/public/data/brochures/CUPGS_Placement_Brochure.pdf');
    }
    if (!fs.existsSync(filePath)) {
      filePath = path.resolve(__dirname, '../../../DATA/CUPGS, BPUT, Odisha - Brochure.pdf');
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Brochure file not found.' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${item.fileName || 'CUPGS_Placement_Brochure.pdf'}"`);
    return res.sendFile(filePath);
  } catch (err) {
    console.error('[brochure.controller] downloadBrochureById error:', err);
    res.status(500).json({ error: 'Failed to download brochure.' });
  }
};

// POST /api/brochures/upload (Main Admin only)
exports.uploadBrochure = (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'File upload failed.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Please select a valid PDF brochure file to upload.' });
    }

    try {
      const { title, academicYear, description } = req.body;
      const relativePath = `/uploads/brochures/${req.file.filename}`;
      const fileSize = req.file.size;
      const originalName = req.file.originalname;

      // Deactivate all previous brochures (they become archived)
      await db.update(brochures).set({ isActive: false });

      // Insert new active brochure
      const [newBrochure] = await db
        .insert(brochures)
        .values({
          title: title ? title.trim() : 'CUPGS, BPUT, Odisha - Institutional Placement Brochure',
          fileName: originalName,
          filePath: relativePath,
          fileSize,
          academicYear: academicYear ? academicYear.trim() : '2026-2027',
          description: description ? description.trim() : 'Official institutional placement brochure for CUPGS BPUT Rourkela.',
          isActive: true,
          uploadedBy: req.user?.id || null,
        })
        .returning();

      // Mirror to react-app/public/data/brochures for immediate static access
      try {
        const publicBrochureDir = path.resolve(__dirname, '../../../react-app/public/data/brochures');
        if (!fs.existsSync(publicBrochureDir)) {
          fs.mkdirSync(publicBrochureDir, { recursive: true });
        }
        const publicDest = path.join(publicBrochureDir, 'CUPGS_Placement_Brochure.pdf');
        fs.copyFileSync(req.file.path, publicDest);

        // Update JSON descriptor
        const jsonDescriptor = path.join(publicBrochureDir, 'brochure.json');
        fs.writeFileSync(
          jsonDescriptor,
          JSON.stringify(
            {
              title: newBrochure.title,
              fileName: newBrochure.fileName,
              filePath: '/data/brochures/CUPGS_Placement_Brochure.pdf',
              fileSize: newBrochure.fileSize,
              formattedSize: `${(newBrochure.fileSize / (1024 * 1024)).toFixed(2)} MB`,
              academicYear: newBrochure.academicYear,
              lastUpdated: new Date().toISOString(),
              description: newBrochure.description,
            },
            null,
            2
          )
        );
      } catch (copyErr) {
        console.warn('[brochure.controller] Mirror copy warning:', copyErr);
      }

      await logAudit(
        req.user?.id,
        'UPLOAD_BROCHURE',
        `Uploaded and published new placement brochure: ${originalName} (${(fileSize / (1024 * 1024)).toFixed(2)} MB)`
      );

      res.status(201).json({
        message: 'Placement brochure successfully uploaded and published.',
        brochure: {
          ...newBrochure,
          formattedSize: `${(newBrochure.fileSize / (1024 * 1024)).toFixed(2)} MB`,
          downloadUrl: `/api/brochures/${newBrochure.id}/download`,
        },
      });
    } catch (dbErr) {
      console.error('[brochure.controller] uploadBrochure DB error:', dbErr);
      res.status(500).json({ error: 'Failed to record brochure update in database.' });
    }
  });
};

// PUT /api/brochures/:id/activate (Main Admin - Set as active/published)
exports.setActiveBrochure = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [target] = await db.select().from(brochures).where(eq(brochures.id, id)).limit(1);
    if (!target) {
      return res.status(404).json({ error: 'Brochure not found.' });
    }

    // Deactivate all
    await db.update(brochures).set({ isActive: false });

    // Activate selected
    const [updated] = await db
      .update(brochures)
      .set({ isActive: true, updatedAt: new Date() })
      .where(eq(brochures.id, id))
      .returning();

    // Mirror to static public folder
    try {
      const sourcePath = path.resolve(__dirname, '../..', target.filePath.replace(/^\//, ''));
      if (fs.existsSync(sourcePath)) {
        const publicDest = path.resolve(__dirname, '../../../react-app/public/data/brochures/CUPGS_Placement_Brochure.pdf');
        fs.copyFileSync(sourcePath, publicDest);
      }
    } catch (syncErr) {
      console.warn('[brochure.controller] Mirror sync warning:', syncErr);
    }

    await logAudit(req.user?.id, 'ACTIVATE_BROCHURE', `Restored brochure #${id} (${target.fileName}) as active published brochure`);
    res.json({ message: 'Brochure successfully published as active on portal.', brochure: updated });
  } catch (err) {
    console.error('[brochure.controller] setActiveBrochure error:', err);
    res.status(500).json({ error: 'Failed to activate brochure.' });
  }
};

// PUT /api/brochures/:id/archive (Main Admin - Archive brochure)
exports.archiveBrochure = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [target] = await db.select().from(brochures).where(eq(brochures.id, id)).limit(1);
    if (!target) {
      return res.status(404).json({ error: 'Brochure not found.' });
    }

    const [updated] = await db
      .update(brochures)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(brochures.id, id))
      .returning();

    await logAudit(req.user?.id, 'ARCHIVE_BROCHURE', `Archived brochure #${id} (${target.fileName})`);
    res.json({ message: 'Brochure moved to archives.', brochure: updated });
  } catch (err) {
    console.error('[brochure.controller] archiveBrochure error:', err);
    res.status(500).json({ error: 'Failed to archive brochure.' });
  }
};

// PUT /api/brochures/:id (Main Admin - Update metadata)
exports.updateBrochure = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { title, academicYear, description } = req.body;
    const [updated] = await db
      .update(brochures)
      .set({
        title: title ? title.trim() : undefined,
        academicYear: academicYear ? academicYear.trim() : undefined,
        description: description ? description.trim() : undefined,
        updatedAt: new Date(),
      })
      .where(eq(brochures.id, id))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Brochure not found.' });
    }

    await logAudit(req.user?.id, 'UPDATE_BROCHURE', `Updated metadata for brochure #${id}`);
    res.json({ message: 'Brochure details updated successfully.', brochure: updated });
  } catch (err) {
    console.error('[brochure.controller] updateBrochure error:', err);
    res.status(500).json({ error: 'Failed to update brochure.' });
  }
};

// DELETE /api/brochures/:id (Main Admin - Delete brochure)
exports.deleteBrochure = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [target] = await db.select().from(brochures).where(eq(brochures.id, id)).limit(1);
    if (!target) {
      return res.status(404).json({ error: 'Brochure not found.' });
    }

    // Delete record from DB
    await db.delete(brochures).where(eq(brochures.id, id));

    // Delete physical file if custom upload and not the base fallback
    try {
      const filePath = path.resolve(__dirname, '../..', target.filePath.replace(/^\//, ''));
      if (fs.existsSync(filePath) && filePath.includes('uploads') && !filePath.endsWith('CUPGS_Placement_Brochure.pdf')) {
        fs.unlinkSync(filePath);
      }
    } catch (fErr) {
      console.warn('[brochure.controller] File unlink warning:', fErr);
    }

    // If deleted was active, activate next most recent
    if (target.isActive) {
      const [nextActive] = await db.select().from(brochures).orderBy(desc(brochures.id)).limit(1);
      if (nextActive) {
        await db.update(brochures).set({ isActive: true }).where(eq(brochures.id, nextActive.id));
      }
    }

    await logAudit(req.user?.id, 'DELETE_BROCHURE', `Deleted brochure #${id} (${target.fileName})`);
    res.json({ message: 'Brochure successfully deleted from system.' });
  } catch (err) {
    console.error('[brochure.controller] deleteBrochure error:', err);
    res.status(500).json({ error: 'Failed to delete brochure.' });
  }
};
