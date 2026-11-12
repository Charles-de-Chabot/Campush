import React from 'react';
import { Radio, Navigation } from 'lucide-react';
import { triggerHaptic } from '../utils/campusGeo';

/**
 * Toggle "Mode Radar" (Partage de position en direct opt-in RGPD)
 * + Bouton de simulation de déplacement sur la carte pour la démonstration
 */
const LocationToggle = ({
  isRadarActive,
  onToggleRadar,
  isSimulatingMove,
  onToggleSimulateMove,
}) => {
  return (
    <div className="fixed left-3 bottom-24 z-[500] flex flex-col items-start gap-2">
      {/* Mode Simulation GPS (Idéal pour tester le géofencing et les bâtiments en soutenance) */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic(40);
          onToggleSimulateMove();
        }}
        className={`flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-medium backdrop-blur-md border transition-all shadow-lg ${
          isSimulatingMove
            ? 'bg-[#3B82F6] text-white border-blue-400 shadow-blue-500/30'
            : 'bg-[#181B22]/85 text-slate-300 border-white/10 hover:text-white'
        }`}
      >
        <Navigation className="w-3.5 h-3.5" />
        <span>
          {isSimulatingMove
            ? 'Glissez votre pion "Moi" (ou cliquez)'
            : 'Simuler ma position'}
        </span>
      </button>

      {/* Interrupteur Mode Radar : Icône seule quand actif, gris avec "Push ma position" quand inactif */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic(50);
          onToggleRadar();
        }}
        title={isRadarActive ? 'Position partagée (cliquer pour désactiver)' : 'Push ma position'}
        className={`flex items-center justify-center gap-2 rounded-2xl text-xs font-semibold backdrop-blur-md border transition-all shadow-xl ${
          isRadarActive
            ? 'p-2.5 bg-[#10B981]/20 text-emerald-300 border-[#10B981]/60 shadow-emerald-500/20'
            : 'px-3.5 py-2.5 bg-[#181B22]/90 text-slate-400 border-white/10 hover:text-slate-200'
        }`}
      >
        <Radio
          className={`w-4 h-4 ${
            isRadarActive ? 'text-[#10B981] animate-pulse' : 'text-slate-400'
          }`}
        />
        {!isRadarActive && <span>Push ma position</span>}
      </button>
    </div>
  );
};

export default LocationToggle;

