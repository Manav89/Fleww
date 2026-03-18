const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      console.log(`Access Denied for role: ${req.user?.role}`);
      return res.status(403).json({ message: "Access denied: Unauthorized role" });
    }
    next();
  };
};

export default requireRole; // Add this line at the bottom