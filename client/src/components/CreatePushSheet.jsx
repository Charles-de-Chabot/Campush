import React, { useState } from 'react';
import { X, Wrench, Search, Calendar, Megaphone, Camera, MapPin, Send, Bell } from 'lucide-react';
import { triggerHaptic } from '../utils/campusGeo';

/**
 * Bottom Sheet de création d'un nouveau Push sur le campus L'IDEM
 * - Étudiant (user) & Agent (agent) : [Panne / Alerte, Objet trouvé] (2 boutons)
 * - Membre BDE (bde) : [Panne / Alerte, Objet trouvé, Event BDE] (3 boutons)
 * - Admin / Direction (admin) : [Panne / Alerte, Objet trouvé, Event Campus, Annonce Direction] (4 boutons) + option Notification Globale
 */
const CreatePushSheet = ({
  isOpen,
  onClose,
  onSubmitPush,
  targetCoords, // [lat, lng]
  detectedBuilding,
  selectedFloorId,
  userRole = 'user',
}) => {
  const [type, setType] = useState('incident');
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [objetStatut, setObjetStatut] = useState('avec_moi');
  const [priorite, setPriorite] = useState('important');
  const [notifyAll, setNotifyAll] = useState(true);
  const [floorId, setFloorId] = useState(selectedFloorId || '');
  const [photoFile, setPhotoFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const isBdeMember = userRole === 'bde';
  const isAdminMember = userRole === 'admin';
  const availableFloors = detectedBuilding?.floors || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!titre.trim() || !description.trim()) {
      setError('Veuillez remplir le titre et la description du Push.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('type', type);
      formData.append('lat', targetCoords[0]);
      formData.append('lng', targetCoords[1]);
      formData.append('titre', titre.trim());
      formData.append('label', titre.trim());
      formData.append('description', description.trim());
      formData.append('objetStatut', objetStatut);
      formData.append('priorite', priorite);
      formData.append('notifyAll', String(notifyAll));

      const effectiveFloorId =
        floorId || selectedFloorId || availableFloors[0]?._id || '';
      if (effectiveFloorId) {
        formData.append('id_floor', effectiveFloorId);
      }

      if (photoFile) {
        formData.append('medias', photoFile);
      }

      await onSubmitPush(formData);
      triggerHaptic(60);
      setTitre('');
      setDescription('');
      setPhotoFile(null);
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Erreur lors de la publication du Push.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[700] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#181B22] border border-white/10 p-5 shadow-2xl text-slate-100"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-white">
              📌 Nouveau Push sur la Map
            </h3>
            <p className="text-xs text-emerald-400 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>
                Zone : {detectedBuilding ? detectedBuilding.label : 'Campus Extérieur / RDC'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sélecteur de catégorie de Push adapté dynamiquement au rôle */}
        <div
          className={`grid ${
            isAdminMember
              ? 'grid-cols-2 sm:grid-cols-4'
              : isBdeMember
              ? 'grid-cols-3'
              : 'grid-cols-2'
          } gap-2 mt-4`}
        >
          <button
            type="button"
            onClick={() => setType('incident')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all ${
              type === 'incident'
                ? 'bg-[#E11D48] text-white border-rose-400 shadow-lg shadow-rose-600/30'
                : 'bg-white/5 text-slate-300 border-white/10'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Panne / Alerte</span>
          </button>

          <button
            type="button"
            onClick={() => setType('lost_object')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all ${
              type === 'lost_object'
                ? 'bg-[#F59E0B] text-[#0F1115] border-amber-300 shadow-lg shadow-amber-500/30'
                : 'bg-white/5 text-slate-300 border-white/10'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Objet trouvé</span>
          </button>

          {/* Bouton Event visible pour le BDE et l'Admin */}
          {(isBdeMember || isAdminMember) && (
            <button
              type="button"
              onClick={() => setType('event')}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all ${
                type === 'event'
                  ? 'bg-[#10B981] text-[#0F1115] border-emerald-300 shadow-lg shadow-emerald-500/30'
                  : 'bg-white/5 text-slate-300 border-white/10'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{isAdminMember ? 'Événement' : 'Event BDE'}</span>
            </button>
          )}

          {/* Bouton visible UNIQUEMENT pour les membres Admin / Direction (rôle admin) */}
          {isAdminMember && (
            <button
              type="button"
              onClick={() => setType('admin_announcement')}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all ${
                type === 'admin_announcement'
                  ? 'bg-[#3B82F6] text-white border-blue-400 shadow-lg shadow-blue-600/40'
                  : 'bg-white/5 text-slate-300 border-white/10'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Annonce Info</span>
            </button>
          )}
        </div>

        {error && (
          <div className="mt-3 p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {/* Choix de l'étage si le bâtiment détecté possède plusieurs niveaux */}
          {availableFloors.length > 1 && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Étage dans {detectedBuilding.label}
              </label>
              <select
                value={floorId || selectedFloorId || availableFloors[0]?._id}
                onChange={(e) => setFloorId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                {availableFloors.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              {type === 'incident'
                ? 'Titre de la panne ou alerte parking'
                : type === 'lost_object'
                ? "Nom de l'objet trouvé / perdu"
                : type === 'admin_announcement'
                ? "Titre de l'annonce officielle Direction"
                : "Nom de l'événement BDE"}
            </label>
            <input
              type="text"
              required
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder={
                type === 'incident'
                  ? 'Ex: Projecteur HS Salle 104 / Phares allumés Clio rouge'
                  : type === 'lost_object'
                  ? 'Ex: Clés USB / Gourde noire trouvée à la Cafétéria'
                  : type === 'admin_announcement'
                  ? 'Ex: Fermeture exceptionnelle du parking / Conférence Amphi 14h'
                  : 'Ex: Soirée Jeux Vidéo & Pizza BDE'
              }
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          {type === 'admin_announcement' && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Niveau de priorité Direction (Notifie tout le campus en direct)
              </label>
              <select
                value={priorite}
                onChange={(e) => setPriorite(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-blue-500/40 text-xs text-white"
              >
                <option value="info">ℹ️ Information Campus</option>
                <option value="important">📢 Annonce Importante Direction</option>
                <option value="urgent">⚠️ Consigne Urgente Administration</option>
              </select>
            </div>
          )}

          {type === 'lost_object' && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Où se trouve l'objet actuellement ?
              </label>
              <select
                value={objetStatut}
                onChange={(e) => setObjetStatut(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white"
              >
                <option value="avec_moi">Je le garde avec moi (contactez-moi par chat)</option>
                <option value="a_l_accueil">Déposé à l'accueil du Bâtiment Principal</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Description précise
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Donnez quelques détails utiles pour les étudiants ou l'équipe technique..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          {/* Option Admin : envoyer une notification globale sur tout le campus lors du Push */}
          {(isAdminMember || type === 'event' || type === 'admin_announcement') && (
            <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-blue-500/10 border border-blue-500/25 cursor-pointer">
              <div className="flex items-center gap-2 text-xs text-blue-200 font-semibold">
                <Bell className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Notifier tout le campus en direct dans Alertes</span>
              </div>
              <input
                type="checkbox"
                checked={
                  type === 'event' || type === 'admin_announcement'
                    ? true
                    : notifyAll
                }
                disabled={type === 'event' || type === 'admin_announcement'}
                onChange={(e) => setNotifyAll(e.target.checked)}
                className="w-4 h-4 accent-[#3B82F6] rounded cursor-pointer"
              />
            </label>
          )}

          {/* Prise de photo directe PWA (capture="environment") */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer transition-colors">
              <Camera className="w-4 h-4 text-emerald-400" />
              <span className="truncate max-w-[180px]">
                {photoFile ? photoFile.name : 'Prendre / Ajouter une photo'}
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#F43F5E] text-white font-bold text-xs shadow-lg shadow-rose-600/30 hover:opacity-95 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Publication...' : 'Faire un Push'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePushSheet;

