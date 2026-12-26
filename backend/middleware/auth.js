const jwt = require('jsonwebtoken');

// 1. Verify the user is logged in (Has a valid token)
exports.protect = (req, res, next) => {
  let token;

  // Check if token exists in headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }

  try {
    // Decode the token and attach the payload to the request
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey');
    req.user = decoded; // Now req.user contains { id, role }
    next(); // Let them pass to the next function
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

// 2. Verify the user has the correct Role
exports.authorize = (...roles) => {
  return (req, res, next) => {
    // If their role is not in the allowed list, reject them
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `User role '${req.user.role}' is not authorized to access this route.` 
      });
    }
    next();
  };
};