const path = require('path');
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const mapRoutes = require('./routes/map.routes');
const signalmentRoutes = require('./routes/signalment.routes');
const chatRoutes = require('./routes/chat.routes');
const userRoutes = require('./routes/user.routes');

const app = express();

// Configuration CORS
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Exposition statique des photos de Pushes uploadées
const uploadDir = path.resolve(__dirname, '../', process.env.UPLOAD_DIR || 'uploads');
app.use('/uploads', express.static(uploadDir));

// Route de santé API
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    name: 'Campush API - Campus L’IDEM Le Soler',
    status: 'online',
    timestamp: new Date().toISOString(),
  });
});

// Montage des routes REST
app.use('/api/auth', authRoutes);
app.use('/api/maps', mapRoutes);
app.use('/api/signalements', signalmentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/users', userRoutes);

// Gestionnaire d'erreurs global
app.use((err, req, res, next) => {
  console.error('❌ Erreur API :', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Erreur interne du serveur.',
  });
});

module.exports = app;

