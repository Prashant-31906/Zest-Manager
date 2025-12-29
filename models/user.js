const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  googleId: {
    type: String,
    unique: true,
    sparse: true // Allows multiple null values for a unique field
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
  },
  role: {
    type: String,
    
    // --- YEH HAI MAIN FIX ---
    // Is 'enum' (allowed list) mein 'student' add karna zaroori tha
    enum: [
        'core', 
        'registration', 
        'stage', 
        'certificate', 
        'music', 
        'fashion', 
        'anchor', 
        'theatre', 
        'informals', 
        'student' // <--- YEH LINE ADD KI GAYI HAI
    ],
    default: 'student' // Har naya user 'student' banega
  }
});

module.exports = mongoose.model('User', UserSchema);