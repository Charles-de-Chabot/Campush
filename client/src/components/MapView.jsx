import React from 'react';
import {
  MapContainer,
  TileLayer,
  Polygon,
  Marker,
  Tooltip,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import {
  DEFAULT_CAMPUS_CENTER,
  FALLBACK_GLOBAL_GEOJSON_COORDS,
  geoJsonRingToLeaflet,
  triggerHaptic,
} from '../utils/campusGeo';
import { resolveMediaUrl } from '../services/api';

// Tuiles officielles OpenStreetMap (100% gratuites, aucune clé API requise, affiche tous les bâtiments et numéros de rue)
const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

/**
 * Fabrique un marqueur HTML personnalisé (L.divIcon) selon le type et le statut du Push
 */
const createPushIcon = (push, isSelected) => {
  let bgColor = '#E11D48'; // Rouge Cramoisi par défaut (Panne en attente)
  let pulseClass = 'pin-pulse-red';
  let emoji = '🔧';

  if (push.type === 'incident') {
    const statut = push.incidentDetails?.statut;
    if (statut === 'en_cours') {
      bgColor = '#F59E0B'; // Ambre
      pulseClass = '';
      emoji = '🛠️';
    } else if (statut === 'resolu') {
      bgColor = '#10B981'; // Émeraude
      pulseClass = '';
      emoji = '✅';
    }
  } else if (push.type === 'lost_object') {
    bgColor = '#F59E0B'; // Ambre / Or
    pulseClass = '';
    emoji = '🔍';
  } else if (push.type === 'event') {
    bgColor = '#10B981'; // Émeraude
    pulseClass = 'pin-pulse-radar';
    emoji = '🎉';
  } else if (push.type === 'admin_announcement') {
    bgColor = '#3B82F6'; // Bleu Électrique (Système / Direction)
    pulseClass = 'pin-pulse-radar';
    emoji = '📢';
  }

  const boostCount = push.boosters?.length || 0;
  const scale = isSelected ? 'transform: scale(1.22);' : '';

  return L.divIcon({
    className: 'custom-campush-pin',
    html: `
      <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 9999px; background: ${bgColor}; border: 2.5px solid #0F1115; box-shadow: 0 8px 20px rgba(0,0,0,0.6); font-size: 17px; ${scale}" class="${pulseClass}">
        <span>${emoji}</span>
        ${
          boostCount > 1
            ? `<span style="position: absolute; -top: 6px; -right: 6px; top: -6px; right: -6px; background: #0F1115; color: #fff; border: 1px solid rgba(255,255,255,0.25); border-radius: 9999px; font-size: 10px; font-weight: 800; padding: 1px 5px;">🔥${boostCount}</span>`
            : ''
        }
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
};

/**
 * Fabrique un avatar HTML sur la carte pour un utilisateur en Mode Radar
 */
const createRadarUserIcon = (radarUser, isCurrentUser, isSimulatingMove = false) => {
  const initials = `${radarUser.prenom?.[0] || ''}${radarUser.nom?.[0] || ''}`.toUpperCase();
  const avatarSrc = radarUser.avatar ? resolveMediaUrl(radarUser.avatar) : null;
  const ringColor = isCurrentUser
    ? '#3B82F6'
    : radarUser.role === 'agent'
    ? '#F59E0B'
    : radarUser.role === 'bde' || radarUser.role === 'admin'
    ? '#3B82F6'
    : '#10B981';

  const cursorStyle = isCurrentUser ? 'cursor: grab;' : '';
  const showNick = radarUser.showNicknameOnRadar !== false && radarUser.nickname;
  const displayName = showNick ? `@${radarUser.nickname}` : radarUser.prenom;
  const badgeText = isCurrentUser
    ? isSimulatingMove
      ? '✥ Glissez-moi'
      : showNick
      ? `Moi (${displayName})`
      : 'Moi (Glisser)'
    : displayName;

  const innerContent = avatarSrc
    ? `<img src="${avatarSrc}" alt="" style="width: 100%; height: 100%; border-radius: 9999px; object-fit: cover;" />`
    : initials || '👤';

  return L.divIcon({
    className: 'custom-radar-avatar',
    html: `
      <div style="display: flex; flex-direction: column; align-items: center; ${cursorStyle}">
        <div style="width: 36px; height: 36px; border-radius: 9999px; overflow: hidden; background: #181B22; border: 3px solid ${ringColor}; color: #fff; font-size: 11px; font-weight: 800; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 14px ${ringColor};" class="pin-pulse-radar">
          ${innerContent}
        </div>
        <span style="margin-top: 2px; padding: 1px 6px; border-radius: 6px; background: rgba(15,17,21,0.92); color: #e2e8f0; font-size: 9px; font-weight: 700; white-space: nowrap; border: 1px solid ${ringColor}66;">
          ${badgeText}
        </span>
      </div>
    `,
    iconSize: [64, 52],
    iconAnchor: [32, 26],
  });
};

/**
 * Écouteur d'événements clic et cliquer-glisser (drag) sur la carte Leaflet
 * En mode "Simuler ma position" (isSimulatingMove), un cliquer-glisser n'importe où
 * sur la carte déplace directement notre position en temps réel !
 */
const MapClickHandler = ({ isSimulatingMove, onMapClick, onUserDrag }) => {
  const isMouseDownRef = React.useRef(false);
  const map = useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
    mousedown(e) {
      if (!isSimulatingMove) return;
      isMouseDownRef.current = true;
      if (onUserDrag) onUserDrag(e.latlng.lat, e.latlng.lng, false);
    },
    mousemove(e) {
      if (!isSimulatingMove || !isMouseDownRef.current) return;
      if (onUserDrag) onUserDrag(e.latlng.lat, e.latlng.lng, false);
    },
    mouseup(e) {
      if (!isSimulatingMove || !isMouseDownRef.current) return;
      isMouseDownRef.current = false;
      if (onUserDrag) onUserDrag(e.latlng.lat, e.latlng.lng, true);
    },
  });

  React.useEffect(() => {
    if (!map) return;
    if (isSimulatingMove) {
      map.dragging.disable();
    } else {
      map.dragging.enable();
      isMouseDownRef.current = false;
    }
  }, [map, isSimulatingMove]);

  return null;
};

const MapView = ({
  campusMap,
  buildings = [],
  pushes = [],
  radarUsers = [],
  currentUser,
  userPosition, // [lat, lng]
  isSimulatingMove = false,
  activeBuilding,
  selectedPush,
  onSelectPush,
  onSelectBuilding,
  onSelectRadarUser,
  onMapClick,
  onUserDrag,
}) => {
  const [isDarkMap, setIsDarkMap] = React.useState(
    () => currentUser?.preferences?.display?.defaultMapStyle !== 'light'
  );

  React.useEffect(() => {
    if (currentUser?.preferences?.display?.defaultMapStyle) {
      setIsDarkMap(currentUser.preferences.display.defaultMapStyle !== 'light');
    }
  }, [currentUser?.preferences?.display?.defaultMapStyle]);
  const globalRing =
    campusMap?.cartography?.coordinates?.[0] || FALLBACK_GLOBAL_GEOJSON_COORDS[0];
  const globalLeafletCoords = geoJsonRingToLeaflet(globalRing);

  return (
    <div
      className={`relative h-[100dvh] w-screen bg-[#0F1115] ${
        isDarkMap ? 'campush-dark-tiles' : ''
      }`}
    >
      {/* Bouton rapide Mode Sombre Tactical / Plan Clair OSM */}
      <button
        type="button"
        onClick={() => setIsDarkMap((prev) => !prev)}
        className="fixed right-3 bottom-24 z-[500] px-3 py-2 rounded-2xl bg-[#181B22]/90 backdrop-blur-md border border-white/10 text-[11px] font-bold text-slate-200 shadow-xl hover:text-white transition-all"
      >
        {isDarkMap ? '☀️ Plan Clair' : '🌙 Mode Tactical'}
      </button>

      <MapContainer
        center={DEFAULT_CAMPUS_CENTER}
        zoom={Number(import.meta.env.VITE_MAP_DEFAULT_ZOOM) || 18}
        minZoom={Number(import.meta.env.VITE_MAP_MIN_ZOOM) || 16}
        maxZoom={19}
        zoomControl={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          url={OSM_TILE_URL}
          maxNativeZoom={19}
          maxZoom={19}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        <MapClickHandler
          isSimulatingMove={isSimulatingMove}
          onMapClick={onMapClick}
          onUserDrag={onUserDrag}
        />

        {/* 1. Polygone de Géofencing Global (Campus L'IDEM Le Soler) */}
        <Polygon
          positions={globalLeafletCoords}
          pathOptions={{
            color: '#10B981',
            weight: 2,
            dashArray: '8 6',
            fillColor: '#10B981',
            fillOpacity: 0.03,
          }}
        />

        {/* 2. Les 4 Polygones de Bâtiments / Zones (Bâtiment Principal, Studios, Cafétéria, Parking) */}
        {buildings.map((building) => {
          const ring = building.polygon?.coordinates?.[0];
          if (!ring) return null;

          const leafletCoords = geoJsonRingToLeaflet(ring);
          const isSelected = activeBuilding?._id === building._id;
          const isMultiFloor = building.floors && building.floors.length > 1;

          const zoneColor = isSelected
            ? '#10B981'
            : isMultiFloor
            ? '#3B82F6'
            : building.label.toLowerCase().includes('parking')
            ? '#F59E0B'
            : '#64748B';

          return (
            <Polygon
              key={building._id}
              positions={leafletCoords}
              eventHandlers={{
                click: (e) => {
                  L.DomEvent.stopPropagation(e);
                  triggerHaptic(40);
                  onSelectBuilding(building);
                },
              }}
              pathOptions={{
                color: zoneColor,
                weight: isSelected ? 3 : 2,
                fillColor: zoneColor,
                fillOpacity: isSelected ? 0.22 : 0.11,
              }}
            >
              <Tooltip
                direction="center"
                permanent={false}
                sticky
                className="bg-[#181B22] text-white text-xs font-semibold rounded-lg border border-white/10"
              >
                {building.label}{' '}
                {isMultiFloor ? `(${building.floors.length} niveaux - Cliquez pour étages)` : '(RDC)'}
              </Tooltip>
            </Polygon>
          );
        })}

        {/* 3. Position actuelle de l'utilisateur connecté (Déplaçable par cliquer-glisser) */}
        {userPosition && (
          <Marker
            position={userPosition}
            draggable={true}
            zIndexOffset={1000}
            eventHandlers={{
              drag: (e) => {
                const { lat, lng } = e.target.getLatLng();
                if (onUserDrag) onUserDrag(lat, lng, false);
              },
              dragend: (e) => {
                const { lat, lng } = e.target.getLatLng();
                triggerHaptic(35);
                if (onUserDrag) onUserDrag(lat, lng, true);
              },
            }}
            icon={createRadarUserIcon(
              {
                prenom: currentUser?.prenom || 'Moi',
                nom: currentUser?.nom || '',
                nickname: currentUser?.nickname || '',
                avatar: currentUser?.avatar || null,
                role: currentUser?.role || 'user',
                showNicknameOnRadar:
                  currentUser?.preferences?.display?.showNicknameOnRadar !== false,
              },
              true,
              isSimulatingMove
            )}
          />
        )}

        {/* 4. Avatars en direct des autres étudiants (Mode Radar filtré par étage) */}
        {radarUsers
          .filter((ru) => String(ru._id) !== String(currentUser?._id))
          .map((ru) => {
            if (!ru.coordinates || ru.coordinates.length < 2) return null;
            const [lng, lat] = ru.coordinates;
            return (
              <Marker
                key={`radar-${ru._id}`}
                position={[lat, lng]}
                icon={createRadarUserIcon(ru, false)}
                eventHandlers={{
                  click: (e) => {
                    L.DomEvent.stopPropagation(e);
                    triggerHaptic(35);
                    if (onSelectRadarUser) onSelectRadarUser(ru);
                  },
                }}
              />
            );
          })}

        {/* 5. Les Pushes du Campus (Incidents, Objets trouvés, Events BDE) */}
        {pushes.map((push) => {
          const coords = push.position?.coordinates;
          if (!coords || coords.length < 2) return null;
          const [lng, lat] = coords;

          return (
            <Marker
              key={push._id}
              position={[lat, lng]}
              icon={createPushIcon(push, selectedPush?._id === push._id)}
              eventHandlers={{
                click: (e) => {
                  L.DomEvent.stopPropagation(e);
                  triggerHaptic(40);
                  onSelectPush(push);
                },
              }}
            />
          );
        })}
      </MapContainer>
    </div>
  );
};

export default MapView;

