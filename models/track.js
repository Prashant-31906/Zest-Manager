const mongoose = require('mongoose');

// Is file mein 'event' field waapas add kar diya hai
const TrackSchema = new mongoose.Schema({
  registration: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Registration',
    required: true
  },
  // --- YEH FIELD WAPAS AA GAYA HAI ---
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  fileUrl: {
    type: String, // Local URL
    required: true
  },
  fileName: {
    type: String, 
    required: true
  },
  filePath: {
    type: String, // Local path
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Track', TrackSchema);