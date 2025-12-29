const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    enum: ['Literary', 'Music & Theatre', 'Informalz Day 1', 'Fashion Show', 'Dance', 'Informalz Day 2', 'Star Night'],
    required: true
  },
  day: {
    type: String,
    enum: ['Day 1', 'Day 2'],
    required: true
  },
  price: {
    type: Number,
    required: true,
    default: 150 
  }
});

module.exports = mongoose.model('Event', EventSchema);