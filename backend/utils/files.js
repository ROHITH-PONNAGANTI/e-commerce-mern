const fs = require('fs');
const path = require('path');

const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

// Deletes an uploaded product image from disk (never touches seed images or remote URLs).
const removeLocalImage = (imagePath) => {
  if (typeof imagePath !== 'string') return;
  if (!imagePath.startsWith('/uploads/') || imagePath.startsWith('/uploads/seed/')) return;
  const file = path.join(uploadsDir, path.basename(imagePath));
  fs.unlink(file, () => {});
};

module.exports = { uploadsDir, removeLocalImage };
