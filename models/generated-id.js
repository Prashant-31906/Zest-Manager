const mongoose = require('mongoose');

// Yeh har individual participant ka record rakhega
const GeneratedIdSchema = new mongoose.Schema({
  // Team ki main registration ID
  registration: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Registration',
    required: true
  },
  // Team ki Fest ID
  festId: {
    type: String,
    required: true
  },
  // Individual participant ka naam
  participantName: {
    type: String,
    required: true
  },
  // Individual participant ki photo
  photoUrl: {
    type: String, // Public URL (e.g., /uploads/id_photos/photo.jpg)
    required: true
  },
  filePath: {
    type: String, // CRITICAL: Server ke andar ki path (delete karne ke liye)
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('GeneratedID', GeneratedIdSchema);