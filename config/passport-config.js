const GoogleStrategy = require('passport-google-oauth20').Strategy;
const mongoose = require('mongoose');
const User = require('../models/user'); // Humara User model

module.exports = function(passport) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: `${process.env.BASE_URL}/auth/google/callback`
  },
  async (accessToken, refreshToken, profile, done) => {
    
    const email = profile.emails[0].value;
    const collegeDomain = process.env.YOUR_COLLEGE_DOMAIN;

    // 1. Domain check (Yeh abhi bhi zaroori hai)
    if (!email.endsWith(`@${collegeDomain}`)) {
      console.log(`Login attempt from non-college domain: ${email}`);
      return done(null, false, { message: `Sirf @${collegeDomain} email allowed hai.` });
    }

    try {
      // 2. User ko email se find karein
      let user = await User.findOne({ email: email });

      if (user) {
        // User mil gaya (Returning user), login karvao
        
        // Agar uska name/googleId missing hai (purane system se), toh update kar do
        if (!user.googleId) {
            user.googleId = profile.id;
            user.name = profile.displayName;
            await user.save();
        }
        
        done(null, user);

      } else {
        // User nahi mila (First-time login), naya user banao
        console.log(`New user detected: ${email}. Creating account.`);
        const newUser = new User({
          googleId: profile.id,
          email: email,
          name: profile.displayName,
          role: 'student' // Default role
        });

        await newUser.save();
        done(null, newUser);
      }
    } catch (err) {
      console.error(err);
      done(err, null);
    }
  }));

  // Session setup (Yeh same rahega)
  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id);
      done(null, user);
    } catch (err) {
      done(err, null);
    }
  });
};