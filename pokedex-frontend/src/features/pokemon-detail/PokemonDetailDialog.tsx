import { assetUrl } from '../../lib/apiConfig';
import { Dialog } from '../../components/common/Dialog';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Heart, Zap, Scale, Ruler, Sparkles } from 'lucide-react';
import { usePokemonDetail } from '../../hooks/usePokemon';
import { useTeamStore } from '../../lib/teamStore';
import { formatSpeciesId, cn, getTypeBadgeColor, getTypeBadgeStyle } from '../../lib/utils';
import { StatsSection } from './StatsSection';
import { EvolutionChain } from './EvolutionChain';
import { PokedexVoice } from './PokedexVoice';
import { MoveList } from './MoveList';
import { Button } from '../../components/common/Button';
import { useColorMode } from '../../main';
import styles from '../../styles/features/PokemonDetailDialog.module.scss';

interface PokemonDetailDialogProps {
  id: number | null;
  onClose: () => void;
  onSelect?: (id: number) => void;
}

export const PokemonDetailDialog: React.FC<PokemonDetailDialogProps> = ({ id, onClose, onSelect }) => {
  const { selectedVersion, team, addMember, removeMember, isShinyMode } = useTeamStore();
  const [showShiny, setShowShiny] = useState(isShinyMode);
  const { mode } = useColorMode();
  const isDark = mode === 'dark';
  
  const { pokemon: p, loading, error } = usePokemonDetail(id, selectedVersion);

  useEffect(() => {
    setShowShiny(isShinyMode);
  }, [id, isShinyMode]);

  if (!id) return null;

  const inTeam = team.some(m => m.id === id);
  const accentColor = getTypeBadgeColor(p?.types[0]);
  const primaryType = p?.types?.[0] || "normal";
  const isMega = p?.name.toLowerCase().includes('mega') || p?.category?.toLowerCase().includes('mega');

  return (
    <AnimatePresence>
      {id && (
        <Dialog placement="viewport" label="Pokémon details" onClose={onClose}>
          <div className={styles.overlay} onClick={onClose}>
            {loading ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={styles.dialog}
                onClick={(e) => e.stopPropagation()}
                style={{ justifyContent: 'center', alignItems: 'center' }}
              >
                <div className={styles.loader} role="status">
                  Loading Pokémon details…
                </div>
                <Button type="button" variant="outline" onClick={onClose}>Close</Button>
              </motion.div>
            ) : error || !p ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={styles.dialog}
                onClick={(e) => e.stopPropagation()}
                style={{ justifyContent: 'center', alignItems: 'center' }}
              >
                <div className={styles.loader} role="alert">
                  Không tải được dữ liệu Pokémon. Vui lòng thử lại.
                </div>
                <Button type="button" variant="outline" onClick={onClose}>Close</Button>
              </motion.div>
            ) : (
              p && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 15 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className={styles.dialog}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header / Image Section */}
                  <div 
                    className={styles.leftPanel}
                    style={{
                      background: isDark
                        ? `color-mix(in srgb, ${accentColor} 9%, var(--bg-paper))`
                        : `color-mix(in srgb, ${accentColor} 29%, var(--bg-paper))`
                    }}
                  >
                    {/* Decorative background circle */}
                    <div
                      className={styles.bgCircle}
                      style={{ backgroundColor: `${accentColor}${isDark ? '20' : '30'}` }}
                    />

                    <div className={styles.headerActions}>
                      <span className={styles.speciesId} style={!isDark ? { color: 'var(--text-secondary)' } : undefined}>
                        {formatSpeciesId(p.speciesId || id)}
                      </span>
                      <div className={styles.buttons}>
                        <button
                          onClick={() => setShowShiny(!showShiny)}
                          className={`${styles.actionBtn} ${showShiny ? styles.shinyActive : ''}`}
                          aria-label="Shiny artwork" aria-pressed={showShiny}
                          style={!isDark ? { color: 'var(--text-primary)', borderColor: 'var(--border-main)' } : undefined}
                        >
                          <Sparkles size={16} />
                        </button>
                        <button
                          onClick={onClose}
                          className={styles.actionBtn}
                          aria-label="Close Pokémon details" data-dialog-focus
                          style={!isDark ? { color: 'var(--text-primary)', borderColor: 'var(--border-main)' } : undefined}
                        >
                          <X size={20} />
                        </button>
                      </div>
                    </div>

                    <div className={styles.heroContent}>
                      <motion.div
                        key={showShiny ? 'shiny' : 'default'}
                        initial={{ opacity: 0, rotate: -10, scale: 0.7 }}
                        animate={{ opacity: 1, rotate: 0, scale: 1 }}
                        transition={{ type: "spring", bounce: 0.5, duration: 0.6 }}
                        className={styles.imageWrapper}
                      >
                        {isMega && (
                          <motion.div
                            animate={isDark ? undefined : { rotate: 360 }}
                            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                            className={styles.megaRing}
                            style={{ borderColor: accentColor }}
                          />
                        )}
                        <img
                          src={assetUrl(showShiny && p.shinyImage ? p.shinyImage : p.image) || undefined}
                          alt={p.name}
                          className={styles.pokemonImage}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/images/placeholder.png';
                          }}
                        />
                      </motion.div>

                      <div className={styles.nameBlock}>
                        <h2 className={styles.pokemonName} style={!isDark ? { color: 'var(--text-primary)' } : undefined}>
                          {p.name}
                        </h2>
                        <div className={styles.typeContainer}>
                          {p.types.map(t => (
                            <span
                              key={t}
                              className={styles.typeBadge}
                              style={getTypeBadgeStyle(t)}
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                        {p.category && (
                          <p className={styles.categoryText} style={!isDark ? { color: 'var(--text-secondary)' } : undefined}>
                            {p.category}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className={styles.teamBtnWrapper}>
                      <Button
                        className="w-full rounded-2xl py-6 font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 group"
                        variant={inTeam ? 'outline' : 'primary'}
                        onClick={() => inTeam ? removeMember(id) : addMember(p)}
                        style={!inTeam ? getTypeBadgeStyle(p.types[0]) : undefined}
                      >
                        <Heart size={16} className={cn(!inTeam && "group-hover:scale-125 transition-transform")} style={inTeam ? { color: 'var(--status-error)', fill: 'currentColor' } : undefined} />
                        {inTeam ? 'Remove from Team' : 'Add to Team'}
                      </Button>
                    </div>
                  </div>

                  {/* Scrollable Content Section */}
                  <div className={styles.rightPanel}>
                    {/* Physical Traits */}
                    <div className={styles.traitsGrid}>
                      <div className={styles.traitCard}>
                        <Ruler size={16} className={`${styles.traitIcon} ${styles.heightIcon}`} />
                        <span className={styles.traitLabel}>Height</span>
                        <span className={styles.traitValue}>{(p.height / 10).toFixed(1)} m</span>
                      </div>
                      <div className={styles.traitCard}>
                        <Scale size={16} className={`${styles.traitIcon} ${styles.weightIcon}`} />
                        <span className={styles.traitLabel}>Weight</span>
                        <span className={styles.traitValue}>{(p.weight / 10).toFixed(1)} kg</span>
                      </div>
                      <div className={styles.traitCard}>
                        <Zap size={16} className={`${styles.traitIcon} ${styles.abilityIcon}`} />
                        <span className={styles.traitLabel}>Abilities</span>
                        <div className={styles.abilitiesList}>
                          {p.abilities.map(a => (
                            <span key={a} className={styles.abilityText}>
                              {a.replace('-', ' ')}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <PokedexVoice description={p.description} accentColor={accentColor} cry={p.cry} />

                    {/* Base Stats */}
                    <StatsSection stats={p.stats} />

                    {/* Type Matchups */}
                    <div className={styles.matchupsSection}>
                      <h4 className={styles.sectionTitle}>
                        Matchups
                      </h4>
                      <div className={styles.matchupsList}>
                        {p.matchups.filter(m => m.multiplier !== 1).map(m => (
                          <span
                            key={m.type}
                            className={`${styles.matchupBadge} ${m.multiplier > 1 ? styles.weak : styles.strong}`}
                          >
                            {m.type} {m.multiplier}x
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Evolution Chain */}
                    <EvolutionChain evolutions={p.evolutions} currentId={p.id} onSelect={onSelect || (() => {})} />

                    {/* Varieties (Mega/Form) */}
                    {(p.megaEvolutions?.length > 0 || p.alternativeForms?.length > 0) && (
                      <div className={styles.formsSection}>
                        <h4 className={styles.sectionTitle}>
                          Forms & Megas
                        </h4>
                        <div className={styles.formsGrid}>
                          {[...(p.megaEvolutions || []), ...(p.alternativeForms || [])].map(form => (
                            <motion.button
                              key={form.id}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => onSelect?.(form.id)}
                              className={styles.formCard}
                            >
                              <div className={styles.formIconBg}>
                                <img src={assetUrl(form.image)} alt="" loading="lazy" decoding="async" className={styles.formIcon} />
                              </div>
                              <div>
                                <p className={styles.formLabel}>
                                  {form.isMega ? 'Mega Form' : 'Alt Form'}
                                </p>
                                <p className={styles.formName}>
                                  {form.name.replace('-', ' ')}
                                </p>
                              </div>
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    )}

                    <MoveList moves={p.moves} />
                  </div>
                </motion.div>
              )
            )}
          </div>
        </Dialog>
      )}
    </AnimatePresence>
  );
};
