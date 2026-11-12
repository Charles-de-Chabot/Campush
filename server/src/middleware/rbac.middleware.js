/**
 * Middleware de contrôle d'accès basé sur les rôles (RBAC)
 * Rôles supportés : 'user', 'staff', 'agent', 'admin'
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Utilisateur non authentifié.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Accès interdit : votre rôle (${req.user.role}) n'est pas autorisé pour cette action.`,
      });
    }

    next();
  };
};

module.exports = { authorizeRoles };

