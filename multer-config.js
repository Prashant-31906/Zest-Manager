const multer = require('multer');
const path = require('path');

// Tracks ke liye (Audio/Video)
const trackStorage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'public/uploads/tracks'); },
  filename: (req, file, cb) => { cb(null, Date.now() + '-' + file.originalname); }
});
const uploadTrack = multer({ 
  storage: trackStorage,
  limits: { fileSize: 200 * 1024 * 1024 }, // 200MB Limit for tracks
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('audio/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio/video files allowed!'), false);
    }
  }
});

// Public Docs ke liye (NAYA FIX: Limit 50MB)
const docStorage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'public/uploads/docs'); },
  filename: (req, file, cb) => { cb(null, Date.now() + '-' + file.originalname); }
});
const uploadDoc = multer({ 
    storage: docStorage,
    limits: { fileSize: 100 * 1024 * 1024 } // 100MB Limit
});

// Payment Screenshots ke liye
const screenshotStorage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'public/uploads/screenshots'); },
  filename: (req, file, cb) => { cb(null, Date.now() + '-' + file.originalname); }
});
const uploadScreenshot = multer({ storage: screenshotStorage });

// ID Photos ke liye
const idPhotoStorage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'public/uploads/id-photos'); },
  filename: (req, file, cb) => { cb(null, Date.now() + '-' + file.originalname); }
});
const uploadIdPhoto = multer({ 
  storage: idPhotoStorage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB Limit for ID photos
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPG, PNG) are allowed!'), false);
    }
  },
});

module.exports = { uploadTrack, uploadDoc, uploadScreenshot, uploadIdPhoto };