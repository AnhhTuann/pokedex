import { CollectionSkeleton, CollectionState } from '../components/common/CollectionState';
import GameVersionSelector from '../components/GameVersionSelector';
import { Dialog } from '../components/common/Dialog';
import React, { useState } from 'react';
import { gql, useQuery } from '@apollo/client';
import { motion, AnimatePresence } from 'motion/react';
import {
  Map,
  Search,
  ChevronDown,
  ChevronRight,
  X,
  Footprints,
  Waves,
  Fish,
  MapPin
} from 'lucide-react';
import { getVersionDisplayName, VERSION_COLORS } from '../App';
import { TYPE_COLORS } from '../lib/utils';
import styles from '../styles/pages/LocationDex.module.scss';

// GraphQL Queries
const GET_LOCATIONS = gql`
  query GetLocations($version: String!) {
    getLocations(version: $version)
  }
`;

const GET_LOCATION_ENCOUNTERS = gql`
  query GetLocationEncounters($locationName: String!, $version: String!) {
    getLocationEncounters(locationName: $locationName, version: $version) {
      id
      pokemonId
      locationName
      versionName
      method
      minLevel
      maxLevel
      chance
      pokemon {
        id
        name
        types
        image
        category
      }
    }
  }
`;

// Formatter helper for location area names
const formatLocationName = (name: string): string => {
  if (!name) return '';
  return name
    .split('-')
    .map((word) => {
      if (word.toLowerCase() === 'route') return 'Route';
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
};

const getMethodIcon = (method: string) => {
  const lower = method.toLowerCase();
  if (lower.includes('walk')) return <Footprints size={16} />;
  if (lower.includes('surf') || lower.includes('water')) return <Waves size={16} />;
  if (lower.includes('rod') || lower.includes('fish')) return <Fish size={16} />;
  return <MapPin size={16} />;
};

function hexToRgb(hex: string): string {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export default function LocationDex() {
  // Version Selection State
  const [selectedVersion, setSelectedVersion] = useState<string>('platinum');
  const [versionModalOpen, setVersionModalOpen] = useState(false);

  // Search & Filtering States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Query Locations
  const { data: locationsData, loading: locationsLoading, error: locationsError } = useQuery<{
    getLocations: string[];
  }>(GET_LOCATIONS, {
    variables: { version: selectedVersion },
  });

  // Query Encounters for Drawer
  const { data: encountersData, loading: encountersLoading, error: encountersError } = useQuery<{
    getLocationEncounters: any[];
  }>(GET_LOCATION_ENCOUNTERS, {
    variables: {
      locationName: selectedLocation || '',
      version: selectedVersion
    },
    skip: !selectedLocation
  });

  const locationsList = locationsData?.getLocations || [];
  const encounters = encountersData?.getLocationEncounters || [];

  // Filter routes based on search bar
  const filteredLocations = locationsList.filter((loc) =>
    loc.toLowerCase().replace(/-/g, ' ').includes(searchTerm.toLowerCase())
  );

  const handleOpenLocation = (locName: string) => {
    setSelectedLocation(locName);
    setDrawerOpen(true);
  };

  const handleCloseLocation = () => {
    setDrawerOpen(false);
  };

  const handleSelectVersion = (version: string) => {
    setSelectedVersion(version);
    setVersionModalOpen(false);
  };

  // Grouping logic for encounter methods
  const groupedEncounters = encounters.reduce((acc: Record<string, any[]>, enc: any) => {
    const method = enc.method || 'walk';
    if (!acc[method]) acc[method] = [];
    acc[method].push(enc);
    return acc;
  }, {});

  const getRarityDetails = (chance: number) => {
    if (chance <= 5) return { status: 'error', label: 'Rare' };
    if (chance <= 20) return { status: 'warning', label: 'Uncommon' };
    return { status: 'success', label: 'Common' };
  };

  return (
    <div className={styles.container}>
      
      {/* Page Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>
          <Map className={styles.icon} />
          Location Dex
        </h1>
        <p className={styles.subtitle}>
          Map out wilderness regions, routes, and cave systems to analyze encounter rates.
        </p>

        <button type="button" className={styles.versionBadgeBtn} aria-haspopup="dialog" aria-expanded={versionModalOpen}
          onClick={() => setVersionModalOpen(true)}>
          <span className={styles.versionDot} style={{ backgroundColor: VERSION_COLORS[selectedVersion] }} />
          {getVersionDisplayName(selectedVersion)}
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      </div>

      {/* Search Bar */}
      <div className={styles.searchWrapper}>
        <span className={styles.searchIcon}>
          <Search size={16} />
        </span>
        <input
          type="search"
          aria-label="Search routes or areas"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search routes or areas..."
          className={styles.searchInput}
        />
      </div>

      {/* Content Area */}
      {locationsError ? (
        <CollectionState kind="error">Could not load locations. Please try again.</CollectionState>
      ) : locationsLoading && locationsList.length === 0 ? (
        /* Loading Skeletons */
        <div className={styles.skeletonGrid}>
          <CollectionSkeleton />
        </div>
      ) : (
        /* Routes List Grid */
        <div className={styles.grid}>
          <AnimatePresence mode="popLayout">
            {filteredLocations.map((locName, index) => (
              <motion.div
                key={locName}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3, delay: Math.min(index * 0.02, 0.3) }}
                whileHover={{ y: -3 }}
              >
                <button type="button" aria-haspopup="dialog"
                  className={styles.locationCard}
                  onClick={() => handleOpenLocation(locName)}
                >
                  <span className={styles.cardContent}>
                    <span className={styles.infoBlock}>
                      <span
                        className={styles.iconBg}
                        style={{
                          backgroundColor: `${(VERSION_COLORS[selectedVersion] || '#ec4899')}22`,
                          color: 'var(--text-primary)',
                        }}
                      >
                        <Map size={18} />
                      </span>
                      <span className={styles.locName}>
                        {formatLocationName(locName)}
                      </span>
                    </span>
                    <ChevronRight className={styles.chevron} size={18} />
                  </span>
                </button>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Empty state */}
          {filteredLocations.length === 0 && (
            <CollectionState kind="empty">No locations match this search and game version.</CollectionState>
          )}
        </div>
      )}

      {versionModalOpen && (
        <GameVersionSelector version={selectedVersion} allowAll={false} label="Select location game"
          onSelect={handleSelectVersion} onClose={() => setVersionModalOpen(false)} />
      )}

      {/* Location Details Drawer */}
      <AnimatePresence>
        {drawerOpen && selectedLocation && (
          <Dialog placement="viewport" label="Location encounters" onClose={handleCloseLocation}>
            <div className={styles.drawerOverlay} onClick={handleCloseLocation}>
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className={styles.drawerContent}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div
                  className={styles.drawerHeader}
                  style={{ backgroundColor: VERSION_COLORS[selectedVersion] || '#ec4899' }}
                >
                  <div>
                    <h5 className={styles.drawerTitle}>
                      {formatLocationName(selectedLocation)}
                    </h5>
                    <span className={styles.drawerSubtitle}>
                      Wild Encounters · {selectedVersion.replace(/-/g, ' ')}
                    </span>
                  </div>
                  <button type="button" aria-label="Close dialog" className={styles.closeBtn} onClick={handleCloseLocation}>
                    <X size={18} />
                  </button>
                </div>

                {/* Scrollable Content */}
                <div className={styles.drawerBody}>
                  {encountersError ? (
                    <CollectionState kind="error">Could not load encounter tables. Please try again.</CollectionState>
                  ) : encountersLoading ? (
                    /* Detail Loader Skeletons */
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                      {Array.from({ length: 3 }).map((_, gIdx) => (
                        <div key={gIdx} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div className={styles.skeletonItem} style={{ height: '20px', width: '120px' }} />
                          <div className={styles.skeletonItem} style={{ height: '80px' }} />
                          <div className={styles.skeletonItem} style={{ height: '80px' }} />
                        </div>
                      ))}
                    </div>
                  ) : Object.keys(groupedEncounters).length === 0 ? (
                    <CollectionState kind="empty">No encounters are recorded for this version.</CollectionState>
                  ) : (
                    /* Grouped Encounter List */
                    Object.keys(groupedEncounters).map((method) => (
                      <div key={method} className={styles.methodSection}>
                        {/* Method Heading */}
                        <div className={styles.methodHeader}>
                          <div className={styles.methodIconBg}>
                            {getMethodIcon(method)}
                          </div>
                          <span className={styles.methodTitle}>
                            {method.replace(/-/g, ' ')}
                          </span>
                        </div>

                        {/* Method encounter items */}
                        <div className={styles.encountersGrid}>
                          {groupedEncounters[method].map((enc: any) => {
                            const primaryType = enc.pokemon?.types?.[0]?.toLowerCase() || 'normal';
                            const typeColor = TYPE_COLORS[primaryType] || '#9ca3af';
                            const rarity = getRarityDetails(enc.chance);

                            return (
                              <div
                                key={enc.id}
                                className={styles.encounterRow}
                                style={{
                                  backgroundColor: `rgba(${hexToRgb(typeColor)}, 0.08)`,
                                  borderColor: `rgba(${hexToRgb(typeColor)}, 0.12)`,
                                }}
                              >
                                {/* Left Box: Info, level, version */}
                                <div className={styles.encounterInfo}>
                                  <h6 className={styles.pkName}>
                                    {enc.pokemon?.name?.replace(/-/g, ' ')}
                                  </h6>
                                  <span className={styles.pkLevel}>
                                    Lv. {enc.minLevel === enc.maxLevel ? enc.minLevel : `${enc.minLevel}-${enc.maxLevel}`}
                                  </span>
                                  <span
                                    className={styles.versionBadge}
                                    style={{ backgroundColor: VERSION_COLORS[selectedVersion] || '#ec4899' }}
                                  >
                                    {selectedVersion}
                                  </span>
                                </div>

                                {/* Middle Box: Rarity Percentage */}
                                <div className={styles.rarityColumn}>
                                  <div
                                    className={styles.rarityBadge}
                                    style={{
                                      backgroundColor: `var(--status-${rarity.status}-bg)`,
                                      borderColor: `var(--status-${rarity.status}-border)`,
                                      color: `var(--status-${rarity.status})`,
                                    }}
                                  >
                                    {enc.chance}%
                                  </div>
                                  <span className={styles.rarityLabel}>
                                    {rarity.label}
                                  </span>
                                </div>

                                {/* Right Box: Floating Pokemon sprite */}
                                <img
                                  src={enc.pokemon?.image}
                                  alt={enc.pokemon?.name}
                                  className={styles.pkSprite}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            </div>
          </Dialog>
        )}
      </AnimatePresence>

    </div>
  );
}
