const mongoose = require('mongoose');

const PublicDocumentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  fileUrl: {
    type: String, // Local URL (e.g., /uploads/docs/file.pdf)
    required: true
  },
  fileName: {
    type: String, 
    required: true
  },
  filePath: {
    type: String, // Local path (e.g., public\uploads\docs\file.pdf)
    required: true
  },
  // cloudinaryId: {  <-- YEH HUMNE HATA DIYA
  //   type: String, 
  //   required: true
  // },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', 
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('PublicDocument', PublicDocumentSchema);