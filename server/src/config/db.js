const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
require('dotenv').config();

const connectDB = async () => {
  try {
    const mongoURI =
      process.env.MONGO_URI ||
      'mongodb://admin:campush_secret_2026@localhost:27017/campush?authSource=admin';

    const conn = await mongoose.connect(mongoURI);
    console.log(`✅ MongoDB connecté : ${conn.connection.host} (Base: ${conn.connection.name})`);

    // Migration automatique : convertit tout ancien compte 'staff' en 'bde' (bde@lidem.eu)
    await conn.connection.db
      .collection('users')
      .updateMany(
        { $or: [{ role: 'staff' }, { email: 'staff@lidem.eu' }] },
        { $set: { role: 'bde', email: 'bde@lidem.eu', nickname: 'bde_lidem', nom: 'BDE' } }
      );

    return conn;
  } catch (error) {
    console.error(`❌ Erreur de connexion MongoDB : ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

