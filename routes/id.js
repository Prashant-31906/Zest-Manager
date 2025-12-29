const express = require('express');
const router = express.Router();
const Registration = require('../models/registration');
const GeneratedID = require('../models/generated-id');
const { uploadIdPhoto } = require('../config/multer-config'); // Naya photo uploader
const fs = require('fs');

// @desc    Show Step 1: Enter Fest ID
// @route   GET /generate-id
router.get('/generate-id', (req, res) => {
    res.render('public/generate-id-step1', {
        error: null,
        message: null
    });
});

// @desc    Handle Step 1: Verify Fest ID & Check Limit
// @route   POST /generate-id
router.post('/generate-id', async (req, res) => {
    try {
        const { festId } = req.body;
        
        // 1. Fest ID dhoondo (case-insensitive aur space hata kar)
        const teamRegistration = await Registration.findOne({
            uniqueEntryId: new RegExp('^' + festId.trim() + '$', 'i')
        }).populate('event');

        if (!teamRegistration) {
            return res.render('public/generate-id-step1', {
                error: 'Invalid Fest ID. Please check your receipt.',
                message: null
            });
        }
        
        // 2. Limit Check (Aapka main logic)
        const teamLimit = teamRegistration.participantsCount;
        const currentIdCount = await GeneratedID.countDocuments({
            registration: teamRegistration._id
        });

        if (currentIdCount >= teamLimit) {
            return res.render('public/generate-id-step1', {
                error: `ID Card generation limit reached for this Fest ID (${currentIdCount} / ${teamLimit}).`,
                message: null
            });
        }

        // 3. Sab theek hai, Step 2 (Photo Upload) page dikhao
        res.render('public/generate-id-step2', {
            error: null,
            team: teamRegistration,
            remaining: teamLimit - currentIdCount
        });

    } catch (err) {
        console.error("ID Gen Step 1 Error:", err.message);
        res.render('public/generate-id-step1', {
            error: 'Server error. Please try again.',
            message: null
        });
    }
});

// @desc    Handle Step 2: Create ID Card
// @route   POST /create-id-card
router.post('/create-id-card', uploadIdPhoto.single('participantPhoto'), async (req, res) => {
    try {
        const { registrationId, participantName } = req.body;
        
        if (!req.file) {
            // Yeh error tab aayega agar file type galat (e.g., PDF) ho
            return res.render('public/generate-id-step1', {
                error: 'File upload failed. Only JPG/PNG images are allowed.',
                message: null
            });
        }
        
        // Registration ko dobara check karo (security)
        const teamRegistration = await Registration.findById(registrationId);
        if (!teamRegistration) {
            return res.render('public/generate-id-step1', {
                error: 'Invalid Registration ID.',
                message: null
            });
        }
        
        // Limit dobara check karo (race condition ke liye)
        const teamLimit = teamRegistration.participantsCount;
        const currentIdCount = await GeneratedID.countDocuments({
            registration: teamRegistration._id
        });

        if (currentIdCount >= teamLimit) {
            // File upload ho chuki hai, usse delete karo
            fs.unlink(req.file.path, (e) => { if(e) console.error("Cleanup unlink error:", e.message); });
            return res.render('public/generate-id-step1', {
                error: 'ID Card generation limit reached while you were uploading.',
                message: null
            });
        }

        // File path ko URL mein convert karo
        const fileUrl = '/' + req.file.path.replace(/\\/g, '/').replace('public/', '');

        // Naya Individual ID Card banake save karo
        const newIdCard = new GeneratedID({
            registration: teamRegistration._id,
            festId: teamRegistration.uniqueEntryId,
            participantName: participantName,
            photoUrl: fileUrl,
            filePath: req.file.path
        });
        
        await newIdCard.save();

        // Naye ID card preview page par redirect karo
        res.redirect(`/id-card/${newIdCard._id}`);

    } catch (err) {
        console.error("ID Gen Step 2 Error:", err.message);
        if (req.file) {
            fs.unlink(req.file.path, (e) => { if(e) console.error("Cleanup unlink error:", e.message); });
        }
        res.render('public/generate-id-step1', {
            error: 'Server error during ID creation. Please try again.',
            message: null
        });
    }
});

// @desc    Show Step 3: ID Card Preview & Download
// @route   GET /id-card/:id
router.get('/id-card/:id', async (req, res) => {
    try {
        const idCard = await GeneratedID.findById(req.params.id)
            .populate({
                path: 'registration',
                select: 'coordinatorName collegeName event',
                populate: { path: 'event', select: 'name day' }
            });
            
        if (!idCard) {
            return res.send("ID Card not found.");
        }
        
        res.render('public/id-card-preview', {
            idCard: idCard
        });

    } catch (err) {
        console.error("ID Card Preview Error:", err.message);
        res.send("Error loading ID Card.");
    }
});


module.exports = router;