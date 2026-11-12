import React from 'react';
import { Building2 } from 'lucide-react';
import { triggerHaptic } from '../utils/campusGeo';

/**
 * Sélecteur d'Étages Contextuel (Smart Switch)
 * - S'affiche uniquement lorsque l'utilisateur se trouve dans le Bâtiment Principal (multi-niveaux).
 * - Masqué partout ailleurs (on reste automatiquement sur la vue Globale RDC).
 */
const FloorSelector = ({
  buildings = [],
  activeBuilding,
  selectedFloorId,
  onSelectFloor,
  onResetGlobalMap,
}) => {
  const isMultiFloorUnlocked =
    Boolean(activeBuilding) &&
    Array.isArray(activeBuilding.floors) &&
    activeBuilding.floors.length > 1;

  // Masqué tant qu'on n'est pas dans le Bâtiment Principal
  if (!isMultiFloorUnlocked) {
    return null;
  }

  const floorsToDisplay = [...activeBuilding.floors].sort((a, b) => b.level - a.level);

  return (
    <div className="fixed right-3 top-1/2 -translate-y-1/2 z-[500] flex flex-col items-center">
      <div className="flex flex-col items-center p-1.5 rounded-2xl bg-[#181B22]/90 backdrop-blur-md border border-blue-500/40 shadow-2xl">
        <div className="flex items-center gap-1 px-1.5 py-1 text-[9px] font-bold uppercase tracking-wider text-blue-400">
          <Building2 className="w-3 h-3" />
          <span>Étages</span>
        </div>

        <div className="flex flex-col gap-1.5 mt-1">
          {floorsToDisplay.map((floor) => {
            const isRdc = floor.level === 0;
            const isSelected = isRdc
              ? !selectedFloorId || String(selectedFloorId) === String(floor._id)
              : String(selectedFloorId) === String(floor._id);

            return (
              <button
                key={floor._id || floor.level}
                type="button"
                onClick={() => {
                  triggerHaptic(40);
                  if (isRdc) {
                    onResetGlobalMap();
                  } else {
                    onSelectFloor(activeBuilding, floor);
                  }
                }}
                title={floor.label}
                className={`w-10 h-10 rounded-xl font-bold text-xs flex items-center justify-center transition-all ${
                  isSelected
                    ? 'bg-[#3B82F6] text-white shadow-lg shadow-blue-500/40 scale-105'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20 border border-white/10'
                }`}
              >
                {isRdc ? 'RDC' : `${floor.level}E`}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FloorSelector;
