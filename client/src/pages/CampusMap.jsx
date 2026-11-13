import React, { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  DEFAULT_CAMPUS_CENTER,
  isInsideCampus,
  detectBuilding,
  calculateDistanceMeters,
} from '../utils/campusGeo';

import MapView from '../components/MapView';
import FilterChips from '../components/FilterChips';
import FloorSelector from '../components/FloorSelector';
import LocationToggle from '../components/LocationToggle';
import Navbar from '../components/Navbar';
import PinCard from '../components/PinCard';
import CreatePushSheet from '../components/CreatePushSheet';
import ChatDrawer from '../components/ChatDrawer';
import SettingsSheet from '../components/SettingsSheet';
import MyReports from './MyReports';
import AgentDashboard from './AgentDashboard';

const CampusMap = () => {
  const { user, setUser, logout } = useAuth();
  const { socket, radarUsers, notifications, setNotifications } = useSocket();

  const [campusMap, setCampusMap] = useState(null);
  const [buildings, setBuildings] = useState([]);
  const [pushes, setPushes] = useState([]);

  // Filtre de catégorie : 'all' | 'incident' | 'lost_object' | 'event'
  const [activeFilter, setActiveFilter] = useState('all');

  // Position de l'utilisateur [lat, lng] (initialisée sur sa dernière position en base ou centre campus)
  const [userPosition, setUserPosition] = useState(() => {
    const coords = user?.currentPosition?.coordinates;
    if (coords && coords.length === 2) {
      return [coords[1], coords[0]]; // [lat, lng]
    }
    return DEFAULT_CAMPUS_CENTER;
  });

  // Bâtiment actif et étage sélectionné (null = Map Globale RDC & Extérieurs)
  const [activeBuilding, setActiveBuilding] = useState(null);
  const [selectedFloorId, setSelectedFloorId] = useState(null);

  // États des Bottom Sheets et modes interactifs
  const [selectedPush, setSelectedPush] = useState(null);
  const [activeTab, setActiveTab] = useState('map'); // 'map' | 'my-pushes' | 'chat' | 'agent'
  const [isCreatePushOpen, setIsCreatePushOpen] = useState(false);
  const [isSimulatingMove, setIsSimulatingMove] = useState(false);
  const [activeConversation, setActiveConversation] = useState(null);
  const [isDarkMap, setIsDarkMap] = useState(
    () => user?.preferences?.display?.defaultMapStyle !== 'light'
  );

  useEffect(() => {
    if (user?.preferences?.display?.defaultMapStyle) {
      setIsDarkMap(user.preferences.display.defaultMapStyle !== 'light');
    }
  }, [user?.preferences?.display?.defaultMapStyle]);

  // 1. Chargement initial de la carte, des 4 bâtiments, des Pushes et des Notifications
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [mapRes, pushesRes, notifsRes] = await Promise.all([
          api.get('/maps/campus'),
          api.get('/signalements'),
          api.get('/users/notifications'),
        ]);

        if (mapRes.data.success) {
          setCampusMap(mapRes.data.map);
          setBuildings(mapRes.data.buildings || []);
        }
        if (pushesRes.data.success) {
          setPushes(pushesRes.data.signalments || []);
        }
        if (notifsRes.data.success) {
          setNotifications(notifsRes.data.notifications || []);
        }
      } catch (err) {
        console.error('Erreur chargement initial Campush :', err.message);
      }
    };
    fetchInitialData();
  }, []);

  // 2. Écoute des événements Socket.io en temps réel (Nouveaux Pushes, Boosts, Statuts)
  useEffect(() => {
    if (!socket) return;

    const handleNewPush = (newPush) => {
      setPushes((prev) => {
        if (prev.some((p) => String(p._id) === String(newPush._id))) return prev;
        return [newPush, ...prev];
      });
    };

    const handleUpdatedPush = (updated) => {
      setPushes((prev) =>
        prev.map((p) => (String(p._id) === String(updated._id) ? updated : p))
      );
      setSelectedPush((curr) =>
        curr && String(curr._id) === String(updated._id) ? updated : curr
      );
    };

    const handleDeletedPush = ({ _id }) => {
      setPushes((prev) => prev.filter((p) => String(p._id) !== String(_id)));
      setSelectedPush((curr) =>
        curr && String(curr._id) === String(_id) ? null : curr
      );
    };

    socket.on('push:new', handleNewPush);
    socket.on('push:updated', handleUpdatedPush);
    socket.on('push:deleted', handleDeletedPush);

    return () => {
      socket.off('push:new', handleNewPush);
      socket.off('push:updated', handleUpdatedPush);
      socket.off('push:deleted', handleDeletedPush);
    };
  }, [socket]);

  // 3. Détection Géospatiale Turf.js : Périmètre Global + Bâtiment / Smart Switch d'Étages
  const isUserInsideCampus = useMemo(() => {
    return isInsideCampus(userPosition[0], userPosition[1], campusMap);
  }, [userPosition, campusMap]);

  const detectedUserBuilding = useMemo(() => {
    return detectBuilding(userPosition[0], userPosition[1], buildings);
  }, [userPosition, buildings]);

  // Synchronise automatiquement le bâtiment actif quand l'utilisateur se déplace
  useEffect(() => {
    if (detectedUserBuilding) {
      setActiveBuilding(detectedUserBuilding);
      // Si le bâtiment détecté n'a qu'un seul niveau (Parking, Cafétéria, Studios), on repasse en Map Globale RDC
      if (!detectedUserBuilding.floors || detectedUserBuilding.floors.length <= 1) {
        setSelectedFloorId(null);
      }
    } else {
      setActiveBuilding(null);
      setSelectedFloorId(null);
    }
  }, [detectedUserBuilding?._id]);

  // 4. Filtrage spatial strict par Étage & par Catégorie (Pushes + Mode Radar)
  // Règle métier : les Agents & Admins voient toutes les pannes sur la carte.
  // Les autres utilisateurs ne voient les pannes que lorsqu'ils sont très proches (< 45 mètres).
  // Les objets trouvés, événements et annonces restent toujours visibles pour tout le monde.
  const isAgentOrAdmin = ['agent', 'admin'].includes(user?.role);
  const INCIDENT_VISIBILITY_RADIUS_METERS = 45;

  const visiblePushes = useMemo(() => {
    return pushes.filter((push) => {
      if (activeFilter !== 'all' && push.type !== activeFilter) {
        return false;
      }

      // Règle de proximité pour les pannes (incident) sur la carte :
      if (push.type === 'incident' && !isAgentOrAdmin) {
        const coords = push.position?.coordinates;
        if (coords && coords.length === 2) {
          const pushLng = coords[0];
          const pushLat = coords[1];
          const dist = calculateDistanceMeters(
            userPosition[0],
            userPosition[1],
            pushLat,
            pushLng
          );
          if (dist > INCIDENT_VISIBILITY_RADIUS_METERS) {
            return false; // Trop loin pour un étudiant/BDE sur la carte
          }
        }
      }

      // Si un étage précis est sélectionné dans le Bâtiment Principal
      if (selectedFloorId) {
        return String(push.id_floor) === String(selectedFloorId);
      }

      // Sinon : Vue "Map Globale" par défaut -> affiche tous les éléments de niveau 0 (RDC & Extérieurs)
      const buildingDoc = buildings.find(
        (b) => String(b._id) === String(push.id_building?._id || push.id_building)
      );
      if (buildingDoc && buildingDoc.floors?.length > 1 && push.id_floor) {
        const floorObj = buildingDoc.floors.find(
          (f) => String(f._id) === String(push.id_floor)
        );
        if (floorObj && floorObj.level > 0) {
          return false; // Masque les étages 1 et 2 tant qu'on est en vue globale RDC
        }
      }
      return true;
    });
  }, [pushes, activeFilter, selectedFloorId, buildings, userPosition, isAgentOrAdmin]);

  const visibleRadarUsers = useMemo(() => {
    return radarUsers.filter((ru) => {
      if (selectedFloorId) {
        return String(ru.id_floor) === String(selectedFloorId);
      }
      return true;
    });
  }, [radarUsers, selectedFloorId]);

  // 5. Actions Utilisateur (Déplacement, Glisser-Déposer, Sélection d'Étage, Mode Radar)
  const updateSimulatedUserPosition = (lat, lng, emitSocket = true) => {
    setUserPosition([lat, lng]);
    const b = detectBuilding(lat, lng, buildings);
    setActiveBuilding(b);
    if (!b || !b.floors || b.floors.length <= 1) {
      setSelectedFloorId(null);
    }

    if (emitSocket && socket && user?.isRadarActive) {
      const defaultFloor = b?.floors?.find((f) => f.level === 0)?._id || null;
      socket.emit('radar:move', {
        lng,
        lat,
        id_building: b?._id || null,
        id_floor: selectedFloorId || defaultFloor,
      });
    }
  };

  const handleMapClick = (lat, lng) => {
    if (isSimulatingMove) {
      updateSimulatedUserPosition(lat, lng, true);
      return;
    }

    // Sinon un clic sur la carte ferme le Push ouvert et déplace le curseur cible
    updateSimulatedUserPosition(lat, lng, true);
    setSelectedPush(null);
  };

  const handleSelectBuilding = (building) => {
    setActiveBuilding(building);
    // On reste par défaut sur la vue Globale RDC (selectedFloorId = null) ;
    // la barre d'étages apparaît à droite uniquement si c'est le Bâtiment Principal.
    if (!building.floors || building.floors.length <= 1) {
      setSelectedFloorId(null);
    }
  };

  const handleSelectFloor = (building, floor) => {
    setActiveBuilding(building);
    setSelectedFloorId(floor._id);
    if (socket && user?.isRadarActive) {
      socket.emit('radar:move', {
        lng: userPosition[1],
        lat: userPosition[0],
        id_building: building?._id || null,
        id_floor: floor._id,
      });
    }
  };

  const handleResetGlobalMap = () => {
    setSelectedFloorId(null);
  };

  const handleToggleRadar = async () => {
    const nextState = !user?.isRadarActive;
    try {
      const { data } = await api.patch('/users/radar', {
        isRadarActive: nextState,
        lng: userPosition[1],
        lat: userPosition[0],
        id_floor: selectedFloorId,
      });
      if (data.success) {
        setUser(data.user);
      }
      if (socket) {
        socket.emit('radar:toggle', {
          isRadarActive: nextState,
          lng: userPosition[1],
          lat: userPosition[0],
          id_floor: selectedFloorId,
        });
      }
    } catch (err) {
      console.error('Erreur toggle radar :', err.message);
    }
  };

  const handleCreatePush = async (formData) => {
    await api.post('/signalements', formData);
  };

  const handleBoostPush = async (pushId) => {
    await api.patch(`/signalements/${pushId}/boost`);
  };

  const handleUpdateStatus = async (pushId, payload) => {
    await api.patch(`/signalements/${pushId}/status`, payload);
  };

  const handleDeletePush = async (pushId) => {
    await api.delete(`/signalements/${pushId}`);
  };

  const handleOpenChatWithAuthor = async (push) => {
    try {
      const recipientId = push.id_user?._id || push.id_user;
      const { data } = await api.post('/chat/conversations', {
        recipientId,
        id_signalement: push._id,
      });
      if (data.success) {
        setActiveConversation(data.conversation);
        setSelectedPush(null);
        setActiveTab('chat');
      }
    } catch (err) {
      console.error('Erreur ouverture chat :', err.message);
    }
  };

  const handleOpenDirectChatWithUser = async (targetUser) => {
    try {
      const { data } = await api.post('/chat/conversations', {
        recipientId: targetUser._id,
      });
      if (data.success) {
        setActiveConversation(data.conversation);
        setSelectedPush(null);
        setActiveTab('chat');
      }
    } catch (err) {
      console.error('Erreur ouverture chat direct :', err.message);
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      await api.patch('/users/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isOpen: true })));
    } catch (err) {
      // Ignore
    }
  };

  const handleMarkSingleNotificationRead = async (notifId) => {
    setNotifications((prev) =>
      prev.map((n) => (String(n._id) === String(notifId) ? { ...n, isOpen: true } : n))
    );
    try {
      await api.patch(`/users/notifications/${notifId}/read`);
    } catch (err) {
      // Ignore
    }
  };

  const unreadNotifsCount = notifications.filter((n) => !n.isOpen).length;

  return (
    <div
      className={`relative h-[100dvh] w-screen overflow-hidden select-none ${
        !isUserInsideCampus ? 'ring-4 ring-inset ring-[#E11D48]' : ''
      }`}
    >
      {/* 1. Barre supérieure : Identité + Statut Géofencing + Réglages + Filtres rapides */}
      <FilterChips
        activeFilter={activeFilter}
        onSelectFilter={setActiveFilter}
        currentBuilding={activeBuilding || detectedUserBuilding}
        isUserInsideCampus={isUserInsideCampus}
        totalVisiblePushes={visiblePushes.length}
        isSettingsOpen={activeTab === 'settings'}
        onOpenSettings={() => {
          setSelectedPush(null);
          setIsCreatePushOpen(false);
          setActiveTab((prev) => (prev === 'settings' ? 'map' : 'settings'));
        }}
      />

      {/* 2. Carte Interactive Plein Écran (100dvh) */}
      <MapView
        campusMap={campusMap}
        buildings={buildings}
        pushes={visiblePushes}
        radarUsers={visibleRadarUsers}
        currentUser={user}
        userPosition={userPosition}
        isSimulatingMove={isSimulatingMove}
        activeBuilding={activeBuilding}
        selectedPush={selectedPush}
        isDarkMap={isDarkMap}
        onSelectPush={(push) => {
          setActiveTab('map');
          setIsCreatePushOpen(false);
          setSelectedPush(push);
        }}
        onSelectBuilding={handleSelectBuilding}
        onSelectRadarUser={handleOpenDirectChatWithUser}
        onMapClick={handleMapClick}
        onUserDrag={(lat, lng, isFinal) => updateSimulatedUserPosition(lat, lng, isFinal)}
      />

      {/* 3. Sélecteur d'Étages Contextuel (Smart Switch sur le bord droit) */}
      <FloorSelector
        buildings={buildings}
        activeBuilding={activeBuilding}
        selectedFloorId={selectedFloorId}
        onSelectFloor={handleSelectFloor}
        onResetGlobalMap={handleResetGlobalMap}
      />

      {/* 4. Toggle Mode Radar + Simulateur de déplacement GPS (Coin inférieur gauche) */}
      <LocationToggle
        isRadarActive={Boolean(user?.isRadarActive)}
        onToggleRadar={handleToggleRadar}
        isSimulatingMove={isSimulatingMove}
        onToggleSimulateMove={() => setIsSimulatingMove((prev) => !prev)}
        radarOnlineCount={visibleRadarUsers.length}
      />

      {/* 5. Bottom Sheet : Détail d'un Push sélectionné */}
      <PinCard
        push={selectedPush}
        currentUser={user}
        onClose={() => setSelectedPush(null)}
        onBoost={handleBoostPush}
        onUpdateStatus={handleUpdateStatus}
        onOpenChatWithAuthor={handleOpenChatWithAuthor}
        onDeletePush={handleDeletePush}
      />

      {/* 6. Bottom Sheet : Création d'un nouveau Push */}
      <CreatePushSheet
        isOpen={isCreatePushOpen}
        onClose={() => setIsCreatePushOpen(false)}
        onSubmitPush={handleCreatePush}
        targetCoords={userPosition}
        detectedBuilding={activeBuilding || detectedUserBuilding}
        selectedFloorId={selectedFloorId}
        userRole={user?.role}
      />

      {/* 7. Bottom Sheet : Mes Pushes */}
      <MyReports
        isOpen={activeTab === 'my-pushes'}
        onClose={() => setActiveTab('map')}
        pushes={pushes}
        currentUser={user}
        onFocusPush={(push) => {
          setSelectedPush(push);
          if (push.id_floor && push.id_building?.floors?.length > 1) {
            setActiveBuilding(push.id_building);
            setSelectedFloorId(push.id_floor);
          } else {
            setSelectedFloorId(null);
          }
        }}
        onDeletePush={handleDeletePush}
      />

      {/* 8. Bottom Sheet : Messagerie Live & Alertes */}
      <ChatDrawer
        isOpen={activeTab === 'chat'}
        onClose={() => setActiveTab('map')}
        currentUser={user}
        onUpdateCurrentUser={setUser}
        activeConversation={activeConversation}
        setActiveConversation={setActiveConversation}
        notifications={notifications}
        onMarkNotificationsRead={handleMarkNotificationsRead}
        onMarkSingleNotificationRead={handleMarkSingleNotificationRead}
      />

      {/* 9. Bottom Sheet : Poste de Contrôle Agent & Admin */}
      <AgentDashboard
        isOpen={activeTab === 'agent'}
        onClose={() => setActiveTab('map')}
        pushes={pushes}
        currentUser={user}
        onUpdateStatus={handleUpdateStatus}
        onFocusPush={(push) => {
          setSelectedPush(push);
          if (push.id_floor && push.id_building?.floors?.length > 1) {
            setActiveBuilding(push.id_building);
            setSelectedFloorId(push.id_floor);
          } else {
            setSelectedFloorId(null);
          }
        }}
        onLogout={logout}
      />

      {/* 10. Bottom Sheet : Profil & Paramètres (Identité, Photo, Téléphone, Vibrations, Alertes) */}
      <SettingsSheet
        isOpen={activeTab === 'settings'}
        onClose={() => setActiveTab('map')}
        currentUser={user}
        onMapStyleChange={setIsDarkMap}
        onUserUpdated={(updatedUser) => {
          setUser(updatedUser);
          if (socket) {
            socket.emit('radar:profile_updated', {
              prenom: updatedUser.prenom,
              nom: updatedUser.nom,
              nickname: updatedUser.nickname,
              avatar: updatedUser.avatar,
            });
          }
        }}
        onLogout={logout}
      />

      {/* 11. Barre de navigation inférieure "Thumb-Zone" avec FAB "+ Push" */}
      <Navbar
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setSelectedPush(null);
          setIsCreatePushOpen(false);
          setActiveTab((prev) => (prev === tab && tab !== 'map' ? 'map' : tab));
        }}
        onOpenCreatePush={() => {
          setSelectedPush(null);
          setActiveTab('map');
          setIsCreatePushOpen(true);
        }}
        unreadNotifsCount={unreadNotifsCount}
        userRole={user?.role}
        isUserInsideCampus={isUserInsideCampus}
        onLogout={logout}
      />
    </div>
  );
};

export default CampusMap;

