import React from 'react';
import {
  X,
  Flame,
  MessageCircle,
  CheckCircle2,
  Clock,
  Wrench,
  MapPin,
  Trash2,
  Calendar,
} from 'lucide-react';
import { resolveMediaUrl } from '../services/api';
import { triggerHaptic } from '../utils/campusGeo';

/**
 * Bottom Sheet coulissant affichant les détails d'un Push sélectionné sur la carte
 */
const PinCard = ({
  push,
  currentUser,
  onClose,
  onBoost,
  onUpdateStatus,
  onOpenChatWithAuthor,
  onDeletePush,
}) => {
  if (!push) return null;

  const isIncident = push.type === 'incident';
  const isLostObject = push.type === 'lost_object';
  const isEvent = push.type === 'event';
  const isAdminAnnouncement = push.type === 'admin_announcement';

  const title = isIncident
    ? push.incidentDetails?.titre
    : isLostObject
    ? push.foundObjectDetails?.label
    : isAdminAnnouncement
    ? push.adminAnnouncementDetails?.label
    : push.eventDetails?.label;

  const description = isIncident
    ? push.incidentDetails?.description
    : isLostObject
    ? push.foundObjectDetails?.description
    : isAdminAnnouncement
    ? push.adminAnnouncementDetails?.description
    : push.eventDetails?.description;

  const medias =
    (isIncident
      ? push.incidentDetails?.medias
      : isLostObject
      ? push.foundObjectDetails?.medias
      : isAdminAnnouncement
      ? push.adminAnnouncementDetails?.medias
      : push.eventDetails?.medias) || [];

  const boostCount = push.boosters?.length || 0;
  const hasBoosted = push.boosters?.some(
    (id) => String(id) === String(currentUser?._id)
  );

  const isOwner = String(push.id_user?._id || push.id_user) === String(currentUser?._id);
  const isAgentOrAdmin = ['agent', 'admin'].includes(currentUser?.role);

  // Nom de l'étage si rattaché à un bâtiment
  const floorLabel =
    push.id_building?.floors?.find((f) => String(f._id) === String(push.id_floor))?.label ||
    'Niveau RDC / Extérieur';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[700] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[85dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#181B22] border border-white/10 p-5 shadow-2xl text-slate-100"
      >
        {/* En-tête du Bottom Sheet */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {isIncident && (
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  push.incidentDetails?.statut === 'resolu'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : push.incidentDetails?.statut === 'en_cours'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                }`}
              >
                {push.incidentDetails?.statut === 'resolu'
                  ? '✅ Panne Résolue'
                  : push.incidentDetails?.statut === 'en_cours'
                  ? '🛠️ En cours de réparation'
                  : '🚨 Panne en attente'}
              </span>
            )}

            {isLostObject && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                🔍 Objet ({push.foundObjectDetails?.statut?.replace(/_/g, ' ')})
              </span>
            )}

            {isEvent && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                🎉 Event BDE
              </span>
            )}

            {isAdminAnnouncement && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#3B82F6]/20 text-blue-300 border border-blue-500/40">
                📢 Annonce Direction ({push.adminAnnouncementDetails?.priorite || 'info'})
              </span>
            )}

            <span className="flex items-center gap-1 text-xs text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              {push.id_building?.label || 'Campus Extérieur'} • {floorLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Titre & Description */}
        <h3 className="mt-3 text-lg font-bold text-white leading-snug">{title}</h3>
        <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{description}</p>

        {/* Horaires si Event */}
        {isEvent && push.eventDetails?.startDate && (
          <div className="mt-2.5 flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
            <Calendar className="w-4 h-4" />
            <span>
              Début : {new Date(push.eventDetails.startDate).toLocaleString('fr-FR')}
            </span>
          </div>
        )}

        {/* Photos éventuelles */}
        {medias.length > 0 && (
          <div className="mt-3 flex gap-2 overflow-x-auto">
            {medias.map((url, idx) => (
              <img
                key={idx}
                src={resolveMediaUrl(url)}
                alt="Photo du Push"
                className="h-36 w-auto rounded-2xl object-cover border border-white/10 shadow-md"
              />
            ))}
          </div>
        )}

        {/* Métadonnées Auteur & Agent assigné */}
        <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div>
            Pushé par{' '}
            <span className="text-slate-200 font-semibold">
              {push.id_user?.prenom || 'Étudiant'} (@{push.id_user?.nickname || 'campus'})
            </span>
          </div>
          {isIncident && push.incidentDetails?.id_agent && (
            <div className="text-amber-300 font-medium">
              🔧 Agent : {push.incidentDetails.id_agent.prenom}
            </div>
          )}
        </div>

        {/* Barre d'actions principales : Booster le Push & Contacter */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(50);
              onBoost(push._id);
            }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl text-xs font-bold transition-all border ${
              hasBoosted
                ? 'bg-[#E11D48] text-white border-rose-400 shadow-lg shadow-rose-600/30'
                : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>Booster le Push ({boostCount})</span>
          </button>

          {!isOwner && push.id_user?._id && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(40);
                onOpenChatWithAuthor(push);
              }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl text-xs font-bold bg-[#3B82F6] hover:bg-blue-500 text-white transition-all shadow-lg shadow-blue-600/30"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Discuter</span>
            </button>
          )}

          {(isOwner || currentUser?.role === 'admin') && (
            <button
              type="button"
              onClick={() => onDeletePush(push._id)}
              title="Retirer ce Push de la carte"
              className="p-2.5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Actions rapides réservées aux Agents / Admin sur une panne */}
        {isIncident && isAgentOrAdmin && (
          <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">Action Agent :</span>
            {push.incidentDetails?.statut !== 'en_cours' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(push._id, { statut: 'en_cours', assignToMe: true })}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-xs font-semibold"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Prendre en charge</span>
              </button>
            )}
            {push.incidentDetails?.statut !== 'resolu' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(push._id, { statut: 'resolu', assignToMe: true })}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Marquer Résolu</span>
              </button>
            )}
            {push.incidentDetails?.statut !== 'en_attente' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(push._id, { statut: 'en_attente' })}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>En attente</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PinCard;

