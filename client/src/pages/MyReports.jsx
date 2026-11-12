import React, { useState } from 'react';
import { X, MapPin, Flame, Trash2, Layers, User } from 'lucide-react';
import { triggerHaptic } from '../utils/campusGeo';

const TYPE_META = {
  incident: {
    emoji: '🔧',
    label: 'Panne',
    cls: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  },
  lost_object: {
    emoji: '🔍',
    label: 'Objet',
    cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  },
  event: {
    emoji: '🎉',
    label: 'Event BDE',
    cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  },
  admin_announcement: {
    emoji: '📢',
    label: 'Direction',
    cls: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  },
};

/**
 * Modale "Liste" regroupant 2 onglets :
 * 1. All Push : Tous les Pushes actifs du campus
 * 2. Mes Push : Uniquement les Pushes publiés par l'utilisateur connecté
 */
const MyReports = ({
  isOpen,
  onClose,
  pushes = [],
  currentUser,
  onFocusPush,
  onDeletePush,
}) => {
  const [activeSubTab, setActiveSubTab] = useState('all'); // 'all' | 'mine'

  if (!isOpen) return null;

  const myPushes = pushes.filter(
    (p) => String(p.id_user?._id || p.id_user) === String(currentUser?._id)
  );

  const displayedPushes = activeSubTab === 'all' ? pushes : myPushes;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[700] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[82dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#181B22] border border-white/10 shadow-2xl text-slate-100 overflow-hidden"
      >
        {/* En-tête + 2 onglets (All Push / Mes Push) */}
        <div className="px-5 pt-4 pb-3 bg-[#14171D] border-b border-white/10 space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold tracking-tight text-white">
                📋 Liste des Pushes du Campus
              </h3>
              <p className="text-[11px] text-slate-400">
                Touchez un Push pour le localiser sur la carte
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

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(20);
                setActiveSubTab('all');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                activeSubTab === 'all'
                  ? 'bg-[#10B981] text-[#0F1115] shadow-md shadow-emerald-500/20'
                  : 'bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All Push ({pushes.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(20);
                setActiveSubTab('mine');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                activeSubTab === 'mine'
                  ? 'bg-[#10B981] text-[#0F1115] shadow-md shadow-emerald-500/20'
                  : 'bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Mes Push ({myPushes.length})</span>
            </button>
          </div>
        </div>

        {/* Liste des Pushes */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {displayedPushes.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-10">
              {activeSubTab === 'all'
                ? 'Aucun Push actif sur le campus pour le moment.'
                : 'Vous n’avez encore publié aucun Push. Utilisez le bouton "+ Push" !'}
            </p>
          ) : (
            displayedPushes.map((push) => {
              const title =
                push.incidentDetails?.titre ||
                push.foundObjectDetails?.label ||
                push.adminAnnouncementDetails?.label ||
                push.eventDetails?.label ||
                push.title;

              const status =
                push.incidentDetails?.statut ||
                push.foundObjectDetails?.statut ||
                push.adminAnnouncementDetails?.priorite ||
                'Actif';

              const meta = TYPE_META[push.type] || TYPE_META.incident;
              const isOwner =
                String(push.id_user?._id || push.id_user) ===
                String(currentUser?._id);
              const canDelete = isOwner || currentUser?.role === 'admin';

              return (
                <div
                  key={push._id}
                  className="p-3.5 rounded-2xl bg-[#0F1115] hover:bg-white/5 border border-white/10 flex items-center justify-between gap-3 transition-colors"
                >
                  <div
                    onClick={() => {
                      triggerHaptic(25);
                      onFocusPush(push);
                      onClose();
                    }}
                    className="flex-1 min-w-0 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.cls}`}
                      >
                        {meta.emoji} {meta.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-slate-300">
                        {String(status).replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-white truncate mt-1.5">
                      {title}
                    </div>

                    <div className="flex items-center flex-wrap gap-3 mt-1 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-400" />
                        {push.id_building?.label || 'Extérieur'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Flame className="w-3 h-3 text-rose-400" />
                        {push.boosters?.length || 0}
                      </span>
                      {push.id_user?.nickname && (
                        <span className="text-slate-500">
                          par @{push.id_user.nickname}
                        </span>
                      )}
                    </div>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeletePush(push._id)}
                      className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 shrink-0"
                      title="Supprimer ce Push"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default MyReports;
