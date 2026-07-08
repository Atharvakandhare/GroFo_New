import path from 'path';

/**
 * Generic image upload handler that returns the public URL.
 * Works with any module (products, stores, restaurants, etc.)
 * as long as the file is saved under /public/uploads/
 */
export const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    // Determine the public path based on the destination folder
    // destination will be something like ".../public/uploads/products"
    const dest = req.file.destination.replace(/\\/g, '/');
    const uploadIndex = dest.indexOf('/public/uploads/');
    
    if (uploadIndex === -1) {
        return res.status(500).json({ success: false, message: 'Invalid upload destination.' });
    }

    const publicPath = dest.substring(uploadIndex) + '/' + req.file.filename;
    const fullUrl = `${req.protocol}://${req.get('host')}${publicPath}`;

    return res.status(200).json({
      success: true,
      message: 'Image uploaded successfully.',
      imageUrl: fullUrl,
      filename: req.file.filename
    });
  } catch (err) {
    console.error('[uploadImage Controller]', err);
    return res.status(500).json({ success: false, message: 'Image upload failed.', error: err.message });
  }
};
