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

    // Mise à jour automatique des polygones haute-précision des 4 bâtiments/zones sur la base active
    const buildingsCol = conn.connection.db.collection('buildings');
    await Promise.all([
      buildingsCol.updateOne(
        { label: 'Bâtiment Principal' },
        {
          $set: {
            polygon: {
              type: 'Polygon',
              coordinates: [
                [
                  [2.794448, 42.679836],
                  [2.794826, 42.679866],
                  [2.794901, 42.679296],
                  [2.794592, 42.679268],
                  [2.794585, 42.679335],
                  [2.794512, 42.679325],
                  [2.794448, 42.679836],
                ],
              ],
            },
          },
        }
      ),
      buildingsCol.updateOne(
        { label: 'Studios' },
        {
          $set: {
            polygon: {
              type: 'Polygon',
              coordinates: [
                [
                  [2.793680, 42.679862],
                  [2.793910, 42.679875],
                  [2.793912, 42.679910],
                  [2.794132, 42.679922],
                  [2.794142, 42.679835],
                  [2.794218, 42.679842],
                  [2.794262, 42.679502],
                  [2.794382, 42.679512],
                  [2.794402, 42.679340],
                  [2.794065, 42.679318],
                  [2.794042, 42.679525],
                  [2.793732, 42.679505],
                  [2.793680, 42.679862],
                ],
              ],
            },
          },
        }
      ),
      buildingsCol.updateOne(
        { label: 'Cafétéria' },
        {
          $set: {
            polygon: {
              type: 'Polygon',
              coordinates: [
                [
                  [2.794545, 42.679102],
                  [2.794705, 42.679116],
                  [2.794722, 42.678980],
                  [2.794562, 42.678966],
                  [2.794545, 42.679102],
                ],
              ],
            },
          },
        }
      ),
      buildingsCol.updateOne(
        { label: 'Parking Étudiant' },
        {
          $set: {
            polygon: {
              type: 'Polygon',
              coordinates: [
                [
                  [2.792150, 42.678685],
                  [2.792587, 42.678835],
                  [2.792862, 42.678935],
                  [2.793274, 42.679005],
                  [2.793452, 42.679035],
                  [2.793494, 42.678790],
                  [2.793274, 42.678758],
                  [2.792587, 42.678675],
                  [2.792165, 42.678635],
                  [2.792150, 42.678685],
                ],
              ],
            },
          },
        }
      ),
    ]);

    return conn;
  } catch (error) {
    console.error(`❌ Erreur de connexion MongoDB : ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

