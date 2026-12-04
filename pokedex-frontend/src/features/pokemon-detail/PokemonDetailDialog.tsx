import { catalogDisplayName, pokemonDisplayName } from '../../lib/displayName';
import { gql, useQuery } from '@apollo/client';
import { ChevronLeft, ChevronRight, Heart, Plus, Ruler, Scale, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { Dialog } from '../../components/common/Dialog';
import { assetUrl } from '../../lib/apiConfig';
import { useMyPokedex } from '../../lib/MyPokedexContext';
import { useTeamStore } from '../../lib/teamStore';
import { formatSpeciesId, getTypeBadgeColor, getTypeBadgeStyle } from '../../lib/utils';
import { GET_POKEMON_DETAIL } from '../../services/graphql/pokemon.queries';
import { calculateDamageTaken } from '../../utils/typeMatchups';
import { usePokeResource, type DetailPokemon, type PokemonMetadata } from './detailData';
import { EvolutionChain } from './EvolutionChain';
import { LocationList } from './LocationList';
import { MoveList } from './MoveList';
import { PokedexVoice } from './PokedexVoice';
import { StatsSection } from './StatsSection';
import styles from '../../styles/features/PokemonDetailDialog.module.scss';

const GET_NEIGHBORS = gql`
  query GetPokemonDetailNeighbors($ids: [Int!]) {
    pokemonList(ids: $ids, limit: 2) { results { id } }
  }
`;

type Tab = 'Overview' | 'Evolution' | 'Moves' | 'Locations' | 'Forms';
interface DialogProps {
  id: number | null;
  onClose: () => void;
  onSelect?: (id: number) => void;
}

function Matchups({ types }: { types: string[] }) {
  const chart = calculateDamageTaken(types[0], types[1] ?? null);
  const groups = [
    { name: 'Weaknesses', values: [[4, chart.x4], [2, chart.x2]] },
    { name: 'Resistances', values: [[0.5, chart.x05], [0.25, chart.x025]] },
    { name: 'Immunities', values: [[0, chart.x0]] },
  ] as const;
  return (
    <section className={styles.panel}>
      <h3>Defensive matchups</h3>
      <dl className={styles.matchups}>
        {groups.map(group => <div key={group.name}>
          <dt>{group.name}</dt>
          <dd className={styles.badges}>
            {group.values.some(([, types]) => types.length)
              ? group.values.flatMap(([multiplier, types]) => types.map(type => (
                <span key={type} className={styles.badge} style={getTypeBadgeStyle(type)}>{type} <b>×{multiplier}</b></span>
              ))) : <span className={styles.muted}>None</span>}
          </dd>
        </div>)}
      </dl>
    </section>
  );
}

function ProfileArtwork({ pokemon, shiny }: { pokemon: DetailPokemon; shiny: boolean }) {
  const reduced = useReducedMotion();
  const defaultImage = assetUrl(pokemon.image);
  const shinyImage = shiny ? assetUrl(pokemon.shinyImage) : '';
  const [src, setSrc] = useState('');
  useEffect(() => {
    let active = true;
    async function prepare() {
      for (const path of new Set([shinyImage, defaultImage])) {
        if (!path) continue;
        const img = new Image();
        img.src = path;
        try {
          await img.decode();
          if (active) setSrc(path);
          return;
        } catch {
          if (!active) return;
        }
      }
      if (active) setSrc('');
    }
    void prepare();
    return () => { active = false; };
  }, [defaultImage, shinyImage]);

  return (
    <div className={styles.artStage} aria-hidden="true">
      <span className={styles.watermark} />
      <motion.div className={styles.float} animate={{ y: reduced ? 0 : [0, -6, 0] }}
        transition={reduced ? { duration: 0 } : { duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}>
        <AnimatePresence>
          {src && <motion.img key={src} src={src} alt="" width={286} height={286}
            initial={reduced ? false : { opacity: 0, scale: .97 }}
            animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : .28 }} />}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function ProfileContent({ pokemon, shiny, version, onVersion, onSelect }: {
  pokemon: DetailPokemon;
  shiny: boolean;
  version: string;
  onVersion: (version: string) => void;
  onSelect?: (id: number) => void;
}) {
  const reduced = useReducedMotion();
  const publicId = pokemon.canonicalId ?? pokemon.id;
  const sourceId = pokemon.sourcePokemonId ?? publicId;
  const metadata = usePokeResource<PokemonMetadata>(`pokemon/${sourceId}/`);
  const [tab, setTab] = useState<Tab>('Overview');
  const tabsId = useId();
  const tabRefs = useRef(new Map<Tab, HTMLButtonElement>());
  const encyclopedia = useRef<HTMLDivElement>(null);
  const { team, addMember, removeMember } = useTeamStore();
  const inTeam = team.some(member => member.id === pokemon.id);
  const full = !inTeam && team.length >= 6;
  const formMap = new Map([...(pokemon.alternativeForms ?? []), ...(pokemon.megaEvolutions ?? [])].map(form => [form.id, form]));
  const forms = [...formMap.values()];
  const evolutions = pokemon.evolutions ?? [];
  const speciesId = pokemon.speciesId || pokemon.id;
  const description = pokemon.description?.replace(/[\n\f]/g, ' ');
  const name = pokemonDisplayName(pokemon.name);
  const rawName = pokemon.name.toLowerCase();
  const formLabel = /(^mega\b|-mega(?:-|$))/.test(rawName) ? 'Mega'
    : /gigantamax|-gmax$/.test(rawName) ? 'Gigantamax'
    : /alolan|galarian|hisuian|paldean|-(alola|galar|hisui|paldea)(-|$)/.test(rawName) ? 'Regional form'
    : speciesId !== pokemon.id ? 'Alternate form' : undefined;
  const assignments = new Map(pokemon.abilityAssignments?.map(ability => [ability.name, ability]));
  const abilities = new Map([
    ...[...assignments.values()].map(ability => [ability.name, ability.hidden] as const),
    ...(pokemon.abilities ?? []).filter(name => !assignments.has(name)).map(name => [name, undefined] as const),
  ]);
  for (const { ability, is_hidden } of metadata.data?.abilities ?? []) {
    if (abilities.has(ability.name) && !assignments.has(ability.name)) abilities.set(ability.name, is_hidden);
  }

  const tabs: Tab[] = ['Overview'];
  if (evolutions.length > 1 || pokemon.evolutionConditions?.length) tabs.push('Evolution');
  if (pokemon.moves?.length || metadata.data?.moves.length) tabs.push('Moves');
  tabs.push('Locations');
  if (forms.length) tabs.push('Forms');
  const active = tabs.includes(tab) ? tab : 'Overview';

  function selectTab(item: Tab) {
    setTab(item);
    if (encyclopedia.current) encyclopedia.current.scrollTop = 0;
  }

  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>) {
    const index = tabs.indexOf(active);
    const targets = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 };
    const target = targets[event.key as keyof typeof targets];
    if (target === undefined) return;
    event.preventDefault();
    selectTab(tabs[target]);
    tabRefs.current.get(tabs[target])?.focus();
  }

  return (
    <>
      <aside className={styles.profile} style={{
        '--type-primary': getTypeBadgeColor(pokemon.types[0]),
        '--type-secondary': getTypeBadgeColor(pokemon.types[1] ?? pokemon.types[0]),
      } as CSSProperties}>
        <ProfileArtwork key={pokemon.id} pokemon={pokemon} shiny={shiny} />
        <div className={styles.identity}>
          {!!pokemon.category && <p className={styles.category}>{pokemon.category}</p>}
          <h2>{name}</h2>
          <div className={styles.badges}>
            {pokemon.types.map(type => <span key={type} className={styles.badge} style={getTypeBadgeStyle(type)}>{type}</span>)}
            {formLabel && <span className={`${styles.badge} ${styles.formBadge}`}>{formLabel}</span>}
          </div>
          {description && <p className={styles.description}>{description}</p>}
          <button type="button" className={styles.teamButton} aria-pressed={inTeam} disabled={full}
            onClick={() => inTeam ? removeMember(pokemon.id) : addMember({
              id: pokemon.id, name: pokemon.name, image: pokemon.image, types: pokemon.types,
              stats: pokemon.stats ?? undefined, allAbilities: pokemon.abilities ?? undefined, allMoves: pokemon.moves ?? undefined,
            })}>
            {inTeam ? <X size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
            {inTeam ? 'Remove from team' : full ? 'Team full' : 'Add to team'}
          </button>
        </div>
      </aside>
      <div className={styles.encyclopedia} ref={encyclopedia}>
        <div className={styles.tabs} role="tablist" aria-label="Pokémon information">
          {tabs.map(item => <button key={item} type="button" role="tab" id={`${tabsId}-${item}`}
            aria-selected={active === item} aria-controls={`${tabsId}-panel-${item}`}
            tabIndex={active === item ? 0 : -1} onClick={() => selectTab(item)} onKeyDown={navigateTabs}
            ref={element => { if (element) tabRefs.current.set(item, element); else tabRefs.current.delete(item); }}>
            {item}
          </button>)}
        </div>
        <div className={styles.tabContent}>
          {tabs.filter(item => item !== active).map(item => <div hidden role="tabpanel" key={item}
            id={`${tabsId}-panel-${item}`} aria-labelledby={`${tabsId}-${item}`} />)}
          <motion.div key={active} role="tabpanel" id={`${tabsId}-panel-${active}`} aria-labelledby={`${tabsId}-${active}`}
            tabIndex={0} className={styles.tabPanel} initial={reduced ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .18 }}>
            {active === 'Overview' && <>
              {(pokemon.height != null || pokemon.weight != null || abilities.size > 0) && <section className={styles.panel}>
                <h3>Profile</h3>
                <dl className={styles.traits}>
                  {pokemon.height != null && <div><dt><Ruler size={15} aria-hidden="true" /> Height</dt><dd>{(pokemon.height / 10).toFixed(1)} m</dd></div>}
                  {pokemon.weight != null && <div><dt><Scale size={15} aria-hidden="true" /> Weight</dt><dd>{(pokemon.weight / 10).toFixed(1)} kg</dd></div>}
                </dl>
                {!!abilities.size && <div className={styles.abilities}>
                  <h4>Abilities</h4>
                  <ul className={styles.badges}>
                    {[...abilities].map(([ability, hidden]) => {
                      const assignment = assignments.get(ability);
                      return <li key={ability} className={styles.ability} title={assignment?.shortEffect || assignment?.flavorText || undefined}>
                        {catalogDisplayName(ability, 'ability')} {hidden !== undefined && <small>{hidden ? 'Hidden' : 'Standard'}{assignment && ` · ${assignment.slot}`}</small>}
                      </li>;
                    })}
                  </ul>
                </div>}
              </section>}
              <PokedexVoice description={description} cry={pokemon.cry} />
              {!!pokemon.stats?.length && <StatsSection stats={pokemon.stats} />}
              {!!pokemon.types.length && <Matchups types={pokemon.types} />}
            </>}
            {active === 'Evolution' && <EvolutionChain conditions={pokemon.evolutionConditions} evolutions={evolutions} speciesId={speciesId} currentId={pokemon.id} shiny={shiny} onSelect={onSelect} />}
            {active === 'Moves' && <MoveList pokemonId={publicId} moves={pokemon.moves ?? []} metadata={metadata.data} metadataLoading={metadata.loading}
              versions={pokemon.gameVersions ?? []} version={version} onVersion={onVersion} />}
            {active === 'Locations' && <LocationList id={publicId} versions={pokemon.gameVersions ?? []}
              version={version} onVersion={onVersion} />}
            {active === 'Forms' && <section className={styles.panel}>
              <h3>Forms and variants</h3>
              <div className={styles.relatedGrid}>
                {forms.map(form => <button key={form.id} type="button" className={styles.relatedCard} disabled={!onSelect}
                  onClick={() => onSelect?.(form.id)}>
                  <img src={assetUrl(shiny && form.shinyImage ? form.shinyImage : form.image)} alt="" loading="lazy" />
                  <strong>{pokemonDisplayName(form.name)}</strong><small>{form.isMega ? 'Mega' : 'Alternate form'}</small>
                </button>)}
              </div>
            </section>}
          </motion.div>
        </div>
      </div>
    </>
  );
}

function DetailSurface({ id, onClose, onSelect }: DialogProps) {
  const reduced = useReducedMotion();
  const selectedVersion = useTeamStore(state => state.selectedVersion);
  const globalShiny = useTeamStore(state => state.isShinyMode);
  const [shinyOverride, setShinyOverride] = useState<{ id: number; global: boolean; value: boolean }>();
  const shiny = shinyOverride?.id === id && shinyOverride.global === globalShiny ? shinyOverride.value : globalShiny;
  const { isFavorite, toggleFavorite } = useMyPokedex();
  const { data, loading, error } = useQuery<{ pokemon: DetailPokemon | null }>(GET_POKEMON_DETAIL, {
    variables: { id, version: 'ALL' },
  });
  const pokemon = data?.pokemon?.id === id ? data.pokemon : null;
  const species = pokemon ? pokemon.speciesId || pokemon.id : undefined;
  const { data: neighbors } = useQuery<{ pokemonList: { results: { id: number }[] } }>(GET_NEIGHBORS, {
    variables: { ids: species ? [species - 1, species + 1].filter(value => value > 0) : [] },
    skip: !species || !onSelect,
  });
  const adjacent = neighbors?.pokemonList.results ?? [];
  const previous = species && adjacent.find(entry => entry.id === species - 1)?.id;
  const next = species && adjacent.find(entry => entry.id === species + 1)?.id;
  const favorite = !!pokemon && isFavorite(pokemon.id);
  const [localVersion, setLocalVersion] = useState<string>();
  const globalVersion = selectedVersion.toUpperCase() === 'ALL' ? '' : selectedVersion.toLowerCase();
  const scroll = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (scroll.current) scroll.current.scrollTop = 0; }, [id]);

  return (
    <Dialog placement="viewport" label="Pokémon details" onClose={onClose}>
      <div className={styles.overlay} onClick={onClose}>
        <motion.div className={styles.dialog} onClick={event => event.stopPropagation()}
          initial={reduced ? false : { opacity: 0, scale: .98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: reduced ? 1 : .98, y: reduced ? 0 : 10 }}
          transition={{ duration: reduced ? 0 : .22, ease: 'easeOut' }}>
          <header className={styles.header}>
            <div className={styles.navigation}>
              {onSelect && <button type="button" className={styles.iconButton} aria-label="Previous Pokémon" title="Previous Pokémon"
                aria-disabled={!previous} onClick={() => previous && onSelect(previous)}><ChevronLeft size={19} aria-hidden="true" /></button>}
              <div className={styles.number}><span>National Pokédex</span><strong>{species ? formatSpeciesId(species) : '—'}</strong></div>
              {onSelect && <button type="button" className={styles.iconButton} aria-label="Next Pokémon" title="Next Pokémon"
                aria-disabled={!next} onClick={() => next && onSelect(next)}><ChevronRight size={19} aria-hidden="true" /></button>}
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.iconButton} aria-label="Shiny artwork" title="Shiny artwork" aria-pressed={shiny}
                disabled={!pokemon?.shinyImage} onClick={() => id && setShinyOverride({ id, global: globalShiny, value: !shiny })}><Sparkles size={18} aria-hidden="true" /></button>
              <button type="button" className={`${styles.iconButton} ${styles.favorite}`} aria-label="Favorite Pokémon" title="Favorite Pokémon"
                aria-pressed={favorite} disabled={!pokemon} onClick={() => pokemon && toggleFavorite(pokemon.id)}>
                <Heart size={18} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
              <button type="button" className={`${styles.iconButton} ${styles.closeButton}`} aria-label="Close Pokémon details" title="Close Pokémon details"
                onClick={onClose} data-dialog-focus><X size={21} aria-hidden="true" /></button>
            </div>
          </header>
          <div className={styles.body} ref={scroll}>
            {pokemon ? <ProfileContent key={pokemon.id} pokemon={pokemon} shiny={shiny}
              version={localVersion ?? globalVersion} onVersion={setLocalVersion} onSelect={onSelect} />
              : <p className={styles.message} role={error ? 'alert' : 'status'}>{loading ? 'Loading Pokémon details…' : 'Could not load Pokémon details.'}</p>}
          </div>
        </motion.div>
      </div>
    </Dialog>
  );
}

export function PokemonDetailDialog({ id, onClose, onSelect, onExitComplete }: DialogProps & { onExitComplete?: () => void }) {
  return (
    <AnimatePresence onExitComplete={onExitComplete}>
      {id !== null && <DetailSurface key="detail" id={id} onClose={onClose} onSelect={onSelect} />}
    </AnimatePresence>
  );
}
