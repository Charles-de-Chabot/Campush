#!/bin/sh
set -e

echo "🔍 Vérification de la base de données Campush..."

# Vérifie si la collection 'maps' contient déjà le campus de L'IDEM.
# Si la base est vide (premier lancement), exécute automatiquement le seed !
NEEDS_SEED=$(node -e "
const mongoose = require('mongoose');
const uri = process.env.MONGO_URI || 'mongodb://admin:campush_secret_2026@mongodb:27017/campush?authSource=admin';
mongoose.connect(uri).then(async () => {
  const count = await mongoose.connection.db.collection('maps').countDocuments();
  console.log(count === 0 ? 'YES' : 'NO');
  process.exit(0);
}).catch(() => {
  console.log('YES');
  process.exit(0);
});
")

if [ "$NEEDS_SEED" = "YES" ] || [ "$FORCE_SEED" = "true" ]; then
  echo "🌱 Premier lancement détecté : peuplement automatique du Campus L'IDEM (seed.js)..."
  node seeds/seed.js
else
  echo "✅ Base de données déjà peuplée (polygones L'IDEM et comptes prêts)."
fi

echo "🚀 Démarrage du serveur Campush API & WebSockets..."
exec npm run dev

