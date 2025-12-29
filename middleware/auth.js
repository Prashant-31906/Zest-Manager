module.exports = {
  // Check karta hai ki user logged in hai ya nahi
  ensureAuth: function (req, res, next) {
    if (req.isAuthenticated()) {
      return next();
    } else {
      res.redirect('/login');
    }
  },
  // Check karta hai ki user ka role sahi hai ya nahi
  ensureRole: function (roles) { // e.g., ensureRole(['core', 'registration'])
    return (req, res, next) => {
      if (!roles.includes(req.user.role)) {
        console.log(`Access Denied: User ${req.user.email} with role ${req.user.role} tried to access ${req.originalUrl}`);
        res.status(403).send('Forbidden: Aapke paas access nahi hai.');
        // Ya fir res.redirect('/dashboard');
      } else {
        return next();
      }
    };
  },
  // Agar user logged in hai, toh login page na dikhaye
  ensureGuest: function (req, res, next) {
    if (req.isAuthenticated()) {
      res.redirect('/dashboard');
    } else {
      return next();
    }
  }
};