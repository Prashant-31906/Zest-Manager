const mongoose = require('mongoose');

const RegistrationSchema = new mongoose.Schema({
  coordinatorName: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  collegeName: { type: String, required: true },
  participantsCount: { type: Number, required: true, default: 1 },
  participantsNames: { type: String, required: true },
  
  // Event Link
  event: { 
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  
  // Payment Details (Flexible)
  paymentMode: { 
    type: String, 
    enum: ['razorpay', 'cash', 'prior_screenshot'], 
    required: true 
  },
  paymentId: String, // Razorpay ID or 'CASH' or 'PRIOR'
  orderId: String,
  paymentSignature: String,
  paymentStatus: {
    type: String,
    enum: ['pending', 'success', 'failed'],
    default: 'pending'
  },
  amountPaid: { type: Number, required: true }, // Flexible amount
  
  // Screenshot (For Prior Registration)
  paymentScreenshot: { type: String }, // URL/Path
  
  uniqueEntryId: { type: String, required: true, unique: true },
  isCheckedIn: { type: Boolean, default: false },
  registeredAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Registration', RegistrationSchema);