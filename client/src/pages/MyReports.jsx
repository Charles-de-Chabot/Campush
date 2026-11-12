import React from 'react';
import { X, MapPin, Flame, Trash2 } from 'lucide-react';

/**
 * Bottom Sheet / Panneau "Mes Pushes" (Suivi des signalements créés par l'utilisateur)
 */
const MyReports = ({ isOpen, onClose, pushes = [], currentUser, onFocusPush, onDeletePush }) => {
  if (!isOpen) return null;

  const myPushes = pushes.filter(
    (p) => String(p.id_user?._id || p.id_user) === String(currentUser?._id)
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[700] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[82dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#181B22] border border-white/10 p-5 shadow-2xl text-slate-100"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <h3 className="text-base font-extrabold text-white">
              📋 Mes Pushes ({myPushes.length})
            </h3>
            <p className="text-xs text-slate-400">
              Suivez la résolution de vos signalements et objets sur le campus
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

        <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
          {myPushes.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-10">
              Vous n'avez encore fait aucun Push sur le campus. Utilisez le bouton "+ Push" !
            </p>
          ) : (
            myPushes.map((push) => {
              const title =
                push.incidentDetails?.titre ||
                push.foundObjectDetails?.label ||
                push.adminAnnouncementDetails?.label ||
                push.eventDetails?.label;
              const status =
                push.incidentDetails?.statut ||
                push.foundObjectDetails?.statut ||
                push.adminAnnouncementDetails?.priorite ||
                'Actif';

              return (
                <div
                  key={push._id}
                  className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3"
                >
                  <div
                    onClick={() => {
                      onFocusPush(push);
                      onClose();
                    }}
                    className="flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{title}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-emerald-300">
                        {status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-400" />
                        {push.id_building?.label || 'Extérieur'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Flame className="w-3 h-3 text-rose-400" />
                        {push.boosters?.length || 0} boost(s)
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeletePush(push._id)}
                    className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400"
                    title="Supprimer ce Push"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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

