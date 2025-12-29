const multer = require('multer');
const path = require('path');

// Tracks ke liye (Audio/Video)
const trackStorage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'public/uploads/tracks'); },
  filename: (req, file, cb) => { cb(null, Date.now() + '-' + file.originalname); }
});
const uploadTrack = multer({ 
  storage: trackStorage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('audio/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio/video files allowed!'), false);
    }
  }
});

// Public Docs ke liye
const docStorage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'public/uploads/docs'); },
  filename: (req, file, cb) => { cb(null, Date.now() + '-' + file.originalname); }
});
const uploadDoc = multer({ storage: docStorage });

// Payment Screenshots ke liye (NAYA)
const screenshotStorage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'public/uploads/screenshots'); },
  filename: (req, file, cb) => { cb(null, Date.now() + '-' + file.originalname); }
});
const uploadScreenshot = multer({ 
  storage: screenshotStorage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only Images/PDF allowed for screenshot!'), false);
    }
  }
});

// ID Photos ke liye
const idPhotoStorage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'public/uploads/id_photos'); },
  filename: (req, file, cb) => { cb(null, Date.now() + '-' + file.originalname); }
});
const uploadIdPhoto = multer({ storage: idPhotoStorage });

module.exports = { uploadTrack, uploadDoc, uploadScreenshot, uploadIdPhoto };