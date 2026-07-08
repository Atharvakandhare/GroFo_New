import multer from 'multer';
import path from 'path';

// Use memory storage — file bytes land in req.file.buffer, no disk writes needed
const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const allowed = ['.xlsx', '.xls', '.csv'];
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Only Excel / CSV files are allowed. Got: ${ext}`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

/**
 * Middleware to accept a single file in the `file` field.
 * Usage: router.post('/route', uploadFile, handler)
 */
export const uploadFile = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
    }
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded. Send an xlsx/csv in the "file" field.' });
    }
    next();
  });
};
