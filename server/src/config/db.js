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
                  [2.794418, 42.679826],
                  [2.794846, 42.679878],
                  [2.794879, 42.679681],
                  [2.794935, 42.679686],
                  [2.794995, 42.679360],
                  [2.794511, 42.679306],
                  [2.794418, 42.679826],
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
                  [2.793685, 42.679947],
                  [2.793831, 42.679962],
                  [2.793838, 42.679922],
                  [2.794024, 42.679932],
                  [2.794017, 42.679952],
                  [2.794176, 42.679967],
                  [2.794189, 42.679893],
                  [2.794229, 42.679898],
                  [2.794289, 42.679459],
                  [2.794402, 42.679469],
                  [2.794428, 42.679331],
                  [2.794070, 42.679291],
                  [2.794043, 42.679375],
                  [2.793971, 42.679365],
                  [2.793937, 42.679617],
                  [2.793758, 42.679602],
                  [2.793685, 42.679947],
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

    // Ajoute ou met à jour la notification de bienvenue explicative aux comptes existants
    const usersCol = mongoose.connection.collection('users');
    const notifsCol = mongoose.connection.collection('notifications');
    const welcomeText =
      "Bienvenue sur Campush (L'IDEM Le Soler)\n\n" +
      "Campush est la carte interactive en direct du campus. Son objectif est simple : signaler rapidement une panne matérielle à l'équipe technique, retrouver un objet perdu et suivre les événements et annonces de l'école.\n\n" +
      "• + Push : Signalez une panne ou un objet trouvé à votre position (RDC ou étages).\n" +
      "• Booster : Votez sur une panne pour remonter son niveau d'urgence.\n" +
      "• Radar & Chat : Localisez vos camarades sur le campus et échangez en direct.\n\n" +
      "Rappel : Les signalements ne sont autorisés que dans le périmètre de l'école. Si vous faites partie du BDE, contactez l'administration pour activer votre accès BDE.";

    await notifsCol.updateMany(
      { label: { $regex: /Bienvenue sur Campush/ } },
      { $set: { label: welcomeText } }
    );

    const allUsers = await usersCol.find({}).project({ _id: 1 }).toArray();
    for (const u of allUsers) {
      const hasWelcome = await notifsCol.findOne({
        id_user: u._id,
        label: { $regex: /Bienvenue sur Campush/ },
      });
      if (!hasWelcome) {
        await notifsCol.insertOne({
          id_user: u._id,
          id_signalement: null,
          label: welcomeText,
          isOpen: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    }

    return conn;
  } catch (error) {
    console.error(`❌ Erreur de connexion MongoDB : ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

