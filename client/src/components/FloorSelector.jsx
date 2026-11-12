import React from 'react';
import { Building2, Lock, Globe } from 'lucide-react';
import { triggerHaptic } from '../utils/campusGeo';

/**
 * Sélecteur d'Étages Contextuel (Smart Switch)
 * - Déverrouillé uniquement lorsque le bâtiment actif possède plusieurs niveaux (Bâtiment Principal).
 * - Grisé (disabled) sur le Parking, la Cafétéria, les Studios ou l'extérieur.
 */
const FloorSelector = ({
  buildings = [],
  activeBuilding,
  selectedFloorId,
  onSelectFloor,
  onResetGlobalMap,
}) => {
  // On récupère le Bâtiment Principal pour afficher la structure des étages [2], [1], [RDC]
  const mainBuilding =
    buildings.find((b) => b.floors && b.floors.length > 1) || activeBuilding;

  const isMultiFloorUnlocked =
    Boolean(activeBuilding) &&
    Array.isArray(activeBuilding.floors) &&
    activeBuilding.floors.length > 1;

  const floorsToDisplay = mainBuilding?.floors
    ? [...mainBuilding.floors].sort((a, b) => b.level - a.level)
    : [
        { _id: 'f2', level: 2, label: '2e étage' },
        { _id: 'f1', level: 1, label: '1er étage' },
        { _id: 'f0', level: 0, label: 'RDC' },
      ];

  return (
    <div className="fixed right-3 top-1/2 -translate-y-1/2 z-[500] flex flex-col items-center gap-2">
      {/* Bouton retour Vue Globale Campus (RDC & Extérieurs) */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic(40);
          onResetGlobalMap();
        }}
        title="Map Globale par défaut (RDC, Studios, Cafétéria & Parking)"
        className={`flex flex-col items-center justify-center w-12 py-2 rounded-2xl border backdrop-blur-md transition-all shadow-xl ${
          !selectedFloorId
            ? 'bg-[#3B82F6] text-white border-blue-400 shadow-blue-500/30'
            : 'bg-[#181B22]/85 text-slate-300 border-white/10 hover:text-white'
        }`}
      >
        <Globe className="w-4 h-4 mb-0.5" />
        <span className="text-[9px] font-bold uppercase tracking-wider">Global</span>
      </button>

      {/* Sélecteur d'étages Smart Switch */}
      <div
        className={`flex flex-col items-center p-1.5 rounded-2xl backdrop-blur-md border transition-all shadow-2xl ${
          isMultiFloorUnlocked
            ? 'bg-[#181B22]/90 border-emerald-500/40 shadow-emerald-500/10'
            : 'bg-[#181B22]/65 border-white/10 opacity-75'
        }`}
      >
        <div className="flex items-center gap-1 px-1.5 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
          {isMultiFloorUnlocked ? (
            <Building2 className="w-3 h-3 text-[#10B981]" />
          ) : (
            <Lock className="w-3 h-3 text-slate-500" />
          )}
          <span>Étages</span>
        </div>

        <div className="flex flex-col gap-1.5 mt-1">
          {floorsToDisplay.map((floor) => {
            const isRdc = floor.level === 0;
            const isDisabled = !isMultiFloorUnlocked && !isRdc;
            const isSelected = String(selectedFloorId) === String(floor._id);

            return (
              <button
                key={floor._id || floor.level}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  triggerHaptic(50);
                  onSelectFloor(mainBuilding, floor);
                }}
                title={
                  isDisabled
                    ? 'Entrez ou cliquez sur le Bâtiment Principal pour déverrouiller les étages'
                    : floor.label
                }
                className={`w-10 h-10 rounded-xl font-bold text-xs flex items-center justify-center transition-all ${
                  isSelected
                    ? 'bg-[#10B981] text-[#0F1115] shadow-lg shadow-emerald-500/40 scale-105'
                    : isDisabled
                    ? 'bg-white/5 text-slate-600 cursor-not-allowed border border-white/5'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20 border border-white/10'
                }`}
              >
                {floor.level === 0 ? 'RDC' : `${floor.level}E`}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FloorSelector;

