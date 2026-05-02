const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, error: 'Não autorizado a acessar esta rota' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Anexa o usuário à requisição
    req.user = await User.findById(decoded.id);
    
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Usuário não encontrado' });
    }

    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Não autorizado a acessar esta rota' });
  }
};

// Middleware para conceder acesso a papéis específicos (RBAC)
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        error: `A role do usuário '${req.user.role}' não tem permissão para acessar esta rota`
      });
    }
    next();
  };
};
