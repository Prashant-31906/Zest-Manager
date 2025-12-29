const express = require('express');
const router = express.Router();
const { ensureAuth, ensureGuest, ensureRole } = require('../middleware/auth');
const { Parser } = require('json2csv'); 
const crypto = require('crypto');
const fs = require('fs'); 
const path = require('path'); 
const Razorpay = require('razorpay'); // Zaroori hai

// Models
const User = require('../models/user');
const Fest = require('../models/fest');
const Event = require('../models/event'); 
const Registration = require('../models/registration'); 
const Track = require('../models/track');
const PublicDocument = require('../models/public-document');
const { uploadDoc } = require('../config/multer-config');

// Razorpay Init
let razorpay;
try {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
} catch (err) { console.error("Razorpay Init Error:", err.message); }

// @desc    Login Page
router.get('/login', ensureGuest, (req, res) => { res.render('login'); });

// @desc    Dashboard
router.get('/dashboard', ensureAuth, async (req, res) => {
  try {
    const fest = await Fest.findOne();
    if (!fest) {
      if (req.user.role === 'student') { return res.redirect('/create-fest'); }
      return res.render('create-fest', { user: req.user });
    }
    res.render('dashboard', { user: req.user, festName: fest.name });
  } catch (err) { console.error("Dashboard Error:", err.message); res.send('Error loading dashboard'); }
});

// @desc    Create Fest Routes
router.get('/create-fest', ensureAuth, async (req, res) => {
  const fest = await Fest.findOne();
  if (fest) { return res.redirect('/dashboard'); }
  res.render('create-fest', { user: req.user });
});
router.post('/create-fest', ensureAuth, async (req, res) => {
  try {
    const existingFest = await Fest.findOne();
    if (existingFest) { return res.redirect('/dashboard'); }
    const newFest = new Fest({ name: req.body.festName, creator: req.user.id });
    await newFest.save();
    const creator = await User.findById(req.user.id);
    creator.role = 'core';
    await creator.save();
    res.redirect('/dashboard');
  } catch (err) { console.error("Create Fest Error:", err.message); res.send('Error creating fest'); }
});

// @desc    Manage Users Routes
router.get('/manage-users', ensureAuth, ensureRole(['core']), async (req, res) => {
  try {
    const fest = await Fest.findOne();
    const users = await User.find({}).sort({ name: 1 }); 
    res.render('admin/manage', {
      currentUser: req.user, users: users,
      roles: ['student', 'registration', 'stage', 'certificate', 'music', 'fashion', 'anchor', 'theatre', 'informals', 'core'],
      festName: fest ? fest.name : 'FestCoord'
    });
  } catch (err) { console.error("Manage Users Error:", err.message); res.redirect('/dashboard'); }
});
router.post('/update-role/:id', ensureAuth, ensureRole(['core']), async (req, res) => {
  try {
    const userId = req.params.id;
    const newRole = req.body.role;
    const validRoles = ['student', 'registration', 'stage', 'certificate', 'music', 'fashion', 'anchor', 'theatre', 'informals', 'core'];
    if (!validRoles.includes(newRole)) { throw new Error('Invalid role'); }
    if (req.user.id === userId && newRole !== 'core') { return res.redirect('/manage-users'); }
    await User.findByIdAndUpdate(userId, { role: newRole });
    res.redirect('/manage-users');
  } catch (err) { console.error("Update Role Error:", err.message); res.redirect('/manage-users'); }
});

// @desc    Manage Events Routes (WAAPAS AA GAYA)
router.get('/manage-events', ensureAuth, ensureRole(['core']), async (req, res) => {
  try {
    const fest = await Fest.findOne(); 
    const events = await Event.find({}).sort({ day: 1, category: 1 }); 
    res.render('admin/manage-events', { 
        currentUser: req.user, 
        events: events,
        festName: fest ? fest.name : 'FestCoord' 
    });
  } catch (err) { console.error("Manage Events Error:", err.message); res.redirect('/dashboard'); }
});
router.post('/events/create', ensureAuth, ensureRole(['core']), async (req, res) => {
  try {
    const { name, category, day, price } = req.body;
    await Event.create({ name, category, day, price: Number(price) });
    res.redirect('/manage-events');
  } catch (err) { console.error("Create Event Error:", err.message); res.redirect('/manage-events'); }
});
router.post('/events/delete/:id', ensureAuth, ensureRole(['core']), async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    res.redirect('/manage-events');
  } catch (err) { console.error("Delete Event Error:", err.message); res.redirect('/manage-events'); }
});

// @desc    Registrations List & Check-in
router.get('/registrations', ensureAuth, ensureRole(['core', 'registration', 'stage', 'certificate', 'music', 'fashion', 'anchor', 'theatre', 'informals']), async (req, res) => {
  try {
    const fest = await Fest.findOne(); 
    
    // --- NAYA FIX: Sirf Prior/Web Registrations dekho ---
    let filterQuery = { 
        paymentStatus: 'success',
        uniqueEntryId: /^FEST-(WEB|PRIOR)-/ // WEB ya PRIOR se shuru hone wale
    };
    
    if (req.query.event && req.query.event !== 'all') {
      filterQuery.event = req.query.event;
    }
    if (req.query.status === 'checkedin') { filterQuery.isCheckedIn = true; } 
    else if (req.query.status === 'pending') { filterQuery.isCheckedIn = false; }
    
    const registrations = await Registration.find(filterQuery)
        .populate('event') 
        .sort({ registeredAt: -1 });
    
    const allEvents = await Event.find({}).sort({name: 1}); 
    const totalRegistrations = registrations.length;
    const totalCheckedIn = registrations.filter(r => r.isCheckedIn).length;

    res.render('registrations', {
      currentUser: req.user, 
      registrations: registrations, 
      allEvents: allEvents, 
      totalRegistrations: totalRegistrations, 
      totalCheckedIn: totalCheckedIn,
      currentFilters: req.query, 
      festName: fest ? fest.name : 'FestCoord' 
    });
  } catch (err) { console.error("Registrations Error:", err.message); res.redirect('/dashboard'); }
});
router.post('/checkin/:id', ensureAuth, ensureRole(['core', 'registration']), async (req, res) => {
  try {
    const registration = await Registration.findById(req.params.id);
    if (!registration) { return res.status(404).send('Registration not found'); }
    registration.isCheckedIn = true; 
    await registration.save();
    
    // Redirect back with query params
    const query = new URLSearchParams(req.query).toString();
    const redirectUrl = query ? `/registrations?${query}` : '/registrations';
    res.redirect(redirectUrl); 
  } catch (err) { console.error("Check-in Error:", err.message); res.redirect('/registrations'); }
});

// @desc    Export All Registrations Excel
router.get('/export-registrations', ensureAuth, ensureRole(['core', 'registration', 'stage', 'certificate', 'music', 'fashion', 'anchor', 'theatre', 'informals']), async (req, res) => {
  try {
    const registrations = await Registration.find({ paymentStatus: 'success' }).populate('event').sort({ registeredAt: 1 });
    let formattedData = [];
    registrations.forEach(reg => {
      formattedData.push({
        "Unique ID": reg.uniqueEntryId,
        "Event": reg.event ? reg.event.name : 'N/A', 
        "Day": reg.event ? reg.event.day : 'N/A', 
        "Coordinator Name": reg.coordinatorName,
        "College": reg.collegeName,
        "Phone": reg.phone,
        "Email": reg.email,
        "Participants Count": reg.participantsCount,
        "Participants Names": reg.participantsNames,
        "Amount Paid": reg.amountPaid,
        "Status": reg.isCheckedIn ? "Checked-in" : "Pending",
        "Payment ID": reg.paymentId,
        "Registered At": reg.registeredAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
      });
    });
    const fields = ["Unique ID", "Event", "Day", "Coordinator Name", "College", "Phone", "Email", "Participants Count", "Participants Names", "Amount Paid", "Status", "Payment ID", "Registered At"];
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(formattedData);
    res.header('Content-Type', 'text/csv');
    res.attachment("ZEST_All_Registrations.csv"); 
    res.send(csv);
  } catch (err) { console.error("Excel Export Error:", err.message); res.redirect('/registrations'); }
});

// @desc    On-Spot Registration Form
router.get('/register-spot', ensureAuth, ensureRole(['core', 'registration']), async (req, res) => {
    try {
        const fest = await Fest.findOne(); 
        const allEvents = await Event.find({}).sort({name: 1}); 
        res.render('spot-register', {
            currentUser: req.user, 
            allEvents: allEvents, 
            razorpayKeyId: process.env.RAZORPAY_KEY_ID,
            festName: fest ? fest.name : 'FestCoord' 
        });
    } catch (err) { console.error("Register Spot Error:", err.message); res.redirect('/registrations'); }
});

// @desc    On-Spot CASH Payment Handler
// @desc    On-Spot CASH Payment Handler (FIXED)
router.post('/register-spot-cash', ensureAuth, ensureRole(['core', 'registration']), async (req, res) => {
    try {
        // Amount Paid is now correctly pulled from the form's final input
        const { coordinatorName, email, phone, collegeName, participantsCount, participantsNames, eventId, amountPaid } = req.body; 

        const event = await Event.findById(eventId);
        if (!event) { return res.redirect('/register-spot'); }

        const uniqueId = `FEST-SPOT-${Math.floor(10000 + Math.random() * 90000)}`;

        const newRegistration = new Registration({
            coordinatorName, email, phone, collegeName, 
            participantsCount: parseInt(participantsCount), participantsNames, 
            event: eventId, 
            paymentMode: 'cash', 
            paymentId: 'ON_SPOT_CASH',
            orderId: 'N/A',
            paymentStatus: 'success',
            amountPaid: parseFloat(amountPaid), // Amount must be parsed
            uniqueEntryId: uniqueId,
            isCheckedIn: true 
        });

        await newRegistration.save();
        console.log(`New CASH Registration: ${coordinatorName} for ${event.name}`);

        // Redirect to success page
        res.redirect(`/spot-success/${newRegistration._id}`);

    } catch (err) {
        console.error("On-Spot Cash Error:", err.message);
        res.redirect('/register-spot');
    }
});

// --- NAYA ROUTE: ON-THE-SPOT DIGITAL (RAZORPAY) ORDER ---
router.post('/create-spot-order', ensureAuth, ensureRole(['core', 'registration']), async (req, res) => {
    if (!razorpay) { return res.status(500).json({ error: 'Razorpay is not configured.' }); }
    try {
      const { amount, eventId } = req.body; // Custom amount frontend se
      const event = await Event.findById(eventId);

      const options = {
        amount: amount * 100, // Paise
        currency: 'INR',
        receipt: `spot_${Date.now()}`,
        notes: {
            source: 'On-Spot Desk',
            event: event ? event.name : 'Unknown'
        }
      };
      const order = await razorpay.orders.create(options);
      res.json(order);
    } catch (err) {
      console.error("Spot Order Error:", err);
      res.status(500).json({ error: 'Order creation failed' });
    }
});

// --- NAYA ROUTE: ON-THE-SPOT DIGITAL (RAZORPAY) VERIFY ---
router.post('/verify-spot-payment', ensureAuth, ensureRole(['core', 'registration']), async (req, res) => {
    // Logic similar to public verify but ensureAuth and isCheckedIn=true
    try {
        const {
          coordinatorName, email, phone, collegeName, participantsCount, participantsNames, eventId, amount,
          razorpay_payment_id, razorpay_order_id, razorpay_signature,
          source // Yeh on-spot ke liye hai
        } = req.body;
        
        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(body.toString()).digest('hex');
    
        if (expectedSignature !== razorpay_signature) {
          return res.status(400).json({ success: false, message: 'Payment verification failed' });
        }
        
        const uniqueId = `FEST-SPOT-${Math.floor(10000 + Math.random() * 90000)}`;
    
        const newRegistration = new Registration({
          coordinatorName, email, phone, collegeName, 
          participantsCount: parseInt(participantsCount), participantsNames, 
          event: eventId,
          paymentMode: 'razorpay', 
          paymentId: razorpay_payment_id,
          orderId: razorpay_order_id,
          paymentSignature: razorpay_signature,
          paymentStatus: 'success',
          amountPaid: amount,
          uniqueEntryId: uniqueId,
          isCheckedIn: true 
        });
    
        await newRegistration.save();
        
        res.json({
            success: true,
            registrationId: newRegistration._id,
            uniqueId: uniqueId
        });
        
      } catch (err) {
        console.error("Verify Spot Payment Error:", err.message);
        res.status(500).json({ success: false, message: 'Server Error' });
      }
});


// @desc    On-Spot Success Page
router.get('/spot-success/:id', ensureAuth, ensureRole(['core', 'registration']), async (req, res) => {
    try {
        const fest = await Fest.findOne(); 
        const registration = await Registration.findById(req.params.id).populate('event');
        if(!registration) { return res.send('Registration not found'); }
        
        res.render('spot-success', { 
            registration: registration,
            currentUser: req.user,
            festName: fest ? fest.name : 'FestCoord'
        });
    } catch (err) {
        console.error("Spot Success Page Error:", err.message);
        res.redirect('/register-spot');
    }
});

// @desc    On-Spot List Panel
router.get('/spot-registrations', ensureAuth, ensureRole(['core', 'registration', 'stage', 'certificate', 'music', 'fashion', 'anchor', 'theatre', 'informals']), async (req, res) => {
  try {
    const fest = await Fest.findOne(); 
    let filterQuery = { 
        paymentStatus: 'success',
        uniqueEntryId: /^FEST-SPOT-/ 
    };
    if (req.query.event && req.query.event !== 'all') {
      filterQuery.event = req.query.event;
    }
    const registrations = await Registration.find(filterQuery).populate('event').sort({ registeredAt: -1 });
    const allEvents = await Event.find({}).sort({name: 1}); 
    
    res.render('spot-registrations-list', { 
      currentUser: req.user, 
      registrations: registrations, 
      allEvents: allEvents, 
      totalRegistrations: registrations.length,
      totalCheckedIn: registrations.length, 
      currentFilters: req.query, 
      festName: fest ? fest.name : 'FestCoord' 
    });
  } catch (err) { console.error("Spot Registrations Error:", err.message); res.redirect('/dashboard'); }
});

// @desc    Export On-Spot Excel
router.get('/export-spot-registrations', ensureAuth, ensureRole(['core', 'registration', 'stage', 'certificate', 'music', 'fashion', 'anchor', 'theatre', 'informals']), async (req, res) => {
  try {
    const registrations = await Registration.find({ paymentStatus: 'success', uniqueEntryId: /^FEST-SPOT-/ }).populate('event').sort({ registeredAt: 1 });
    let formattedData = [];
    registrations.forEach(reg => {
      formattedData.push({
        "Unique ID": reg.uniqueEntryId,
        "Event": reg.event ? reg.event.name : 'N/A', 
        "Day": reg.event ? reg.event.day : 'N/A', 
        "Coordinator Name": reg.coordinatorName, "College": reg.collegeName, "Phone": reg.phone, "Email": reg.email,
        "Participants Count": reg.participantsCount, "Participants Names": reg.participantsNames,
        "Amount Paid": reg.amountPaid, "Payment Type": reg.paymentId === 'ON_SPOT_CASH' ? 'Cash' : 'Digital', "Payment ID": reg.paymentId,
      });
    });
    const fields = ["Unique ID", "Event", "Day", "Coordinator Name", "College", "Phone", "Email", "Participants Count", "Participants Names", "Amount Paid", "Payment Type", "Payment ID"];
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(formattedData);
    res.header('Content-Type', 'text/csv');
    res.attachment("ZEST_OnSpot_Registrations.csv"); 
    res.send(csv);
  } catch (err) { console.error("Spot Excel Export Error:", err.message); res.redirect('/spot-registrations'); }
});

// @desc    Uploaded Tracks List
router.get('/uploaded-tracks', ensureAuth, ensureRole(['core', 'stage', 'music', 'fashion', 'theatre']), async (req, res) => {
    try {
        const fest = await Fest.findOne(); 
        const tracks = await Track.find({}).populate({ path: 'registration', select: 'coordinatorName collegeName uniqueEntryId event', populate: { path: 'event', select: 'name' } }).sort({ uploadedAt: -1 });
        res.render('tracks-list', { currentUser: req.user, tracks: tracks, festName: fest ? fest.name : 'FestCoord' });
    } catch (err) { console.error("Fetch Tracks Error:", err.message); res.redirect('/dashboard'); }
});

// @desc    Public Documents & Manage Docs
router.get('/public-documents', ensureAuth, async (req, res) => {
    try {
        const fest = await Fest.findOne();
        const documents = await PublicDocument.find({}).populate('uploadedBy', 'name').sort({ uploadedAt: -1 });
        res.render('public-documents', { currentUser: req.user, documents: documents, festName: fest ? fest.name : 'FestCoord' });
    } catch (err) { console.error("Public Docs Error:", err.message); res.redirect('/dashboard'); }
});
router.get('/manage-documents', ensureAuth, ensureRole(['core']), async (req, res) => {
    try {
        const fest = await Fest.findOne(); 
        const documents = await PublicDocument.find({}).populate('uploadedBy', 'name').sort({ uploadedAt: -1 });
        res.render('admin/manage-documents', { currentUser: req.user, documents: documents, festName: fest ? fest.name : 'FestCoord' });
    } catch (err) { console.error("Manage Docs Error:", err.message); res.redirect('/dashboard'); }
});
router.post('/upload-document', ensureAuth, ensureRole(['core']), (req, res, next) => {
    // Naya: Multer ko wrapper mein daalo
    uploadDoc.single('documentFile')(req, res, async (err) => {
        
        // 1. Agar Multer ne error diya (e.g., File Size Limit)
        if (err) {
            console.error("Multer Error:", err.message);
            // Frontend ko JSON error bhejo
            return res.status(400).json({ success: false, error: "Upload failed: File is too large or invalid type." });
        }
        
        // 2. Agar koi Multer error nahi hai, toh aage ka logic chalao
        try {
            if (!req.file) { 
                return res.status(400).json({ success: false, error: 'No file selected.' }); 
            }
            const fileUrl = '/' + req.file.path.replace(/\\/g, '/').replace('public/', '');
            const { title } = req.body;
            
            await PublicDocument.create({ 
                title: title, 
                fileUrl: fileUrl, 
                fileName: req.file.originalname, 
                filePath: req.file.path, 
                uploadedBy: req.user.id 
            });
            
            return res.json({ success: true, message: "Document uploaded successfully!" });

        } catch (dbError) {
            console.error("DB Error after upload:", dbError.message);
            // Agar DB mein error aaye, toh upload hui file ko delete kar do
            if (req.file) { 
                fs.unlink(req.file.path, (e) => { 
                    if(e) console.error("Cleanup unlink error:", e.message); 
                });
            }
            return res.status(500).json({ success: false, error: 'Database error. File deleted from server.' });
        }
    });

});
router.post('/delete-document/:id', ensureAuth, ensureRole(['core']), async (req, res) => {
    try {
        const doc = await PublicDocument.findById(req.params.id);
        if (doc && doc.filePath) {
            const fullPath = path.join(__dirname, '..', doc.filePath);
            fs.unlink(fullPath, (err) => { if (err) console.error("File delete error:", err.message); });
            await PublicDocument.deleteOne({ _id: req.params.id }); 
        }
        res.redirect('/manage-documents');
    } catch (err) { console.error("Delete Document Error:", err.message); res.redirect('/manage-documents'); }
});

module.exports = router;