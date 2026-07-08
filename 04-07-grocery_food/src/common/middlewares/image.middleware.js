import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload directories exist
const productUploadDir = path.join(__dirname, '../../../public/uploads/products');
const storeUploadDir = path.join(__dirname, '../../../public/uploads/stores');
const dishUploadDir = path.join(__dirname, '../../../public/uploads/dishes');
const restaurantUploadDir = path.join(__dirname, '../../../public/uploads/restaurants');

[productUploadDir, storeUploadDir, dishUploadDir, restaurantUploadDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = (type) => multer.diskStorage({
  destination: (_req, file, cb) => {
    switch (type) {
        case 'product': cb(null, productUploadDir); break;
        case 'store': cb(null, storeUploadDir); break;
        case 'dish': cb(null, dishUploadDir); break;
        case 'restaurant': cb(null, restaurantUploadDir); break;
        default: cb(null, productUploadDir);
    }
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, type + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (_req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only images (.jpg, .jpeg, .png, .webp) are allowed!'));
  }
};

const uploadProduct = multer({ storage: storage('product'), fileFilter, limits: { fileSize: 5 * 1024 * 1024, fieldSize: 10 * 1024 * 1024 } });
const uploadStore = multer({ storage: storage('store'), fileFilter, limits: { fileSize: 5 * 1024 * 1024, fieldSize: 10 * 1024 * 1024 } });
const uploadDish = multer({ storage: storage('dish'), fileFilter, limits: { fileSize: 5 * 1024 * 1024, fieldSize: 10 * 1024 * 1024 } });
const uploadRestaurant = multer({ storage: storage('restaurant'), fileFilter, limits: { fileSize: 5 * 1024 * 1024, fieldSize: 10 * 1024 * 1024 } });

const uploadMemory = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, fieldSize: 10 * 1024 * 1024 } });
export const uploadFile = (req, res, next) => {
  uploadMemory.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    next();
  });
};

export { uploadProduct, uploadStore, uploadDish, uploadRestaurant };

// Helper middlewares
export const uploadProductImage = (req, res, next) => {
  uploadProduct.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.file) return res.status(400).json({ success: false, message: 'No image file uploaded.' });
    next();
  });
};

export const uploadStoreImage = (req, res, next) => {
  uploadStore.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.file) return res.status(400).json({ success: false, message: 'No image file uploaded.' });
    next();
  });
};
