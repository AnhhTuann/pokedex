import { pokemonDisplayName, pokemonSearchTerm } from '../lib/displayName';
import { GENERATION_VERSIONS } from '../App';
import { gql, useQuery } from '@apollo/client';
import { Brain, Copy, Download, Plus, Shield, Sparkles, Swords, Upload, X, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import {
  CatalogState, DetailDrawer, EncyclopediaHero, EncyclopediaPage, EntryHeading, FilterSelect, Label, Results,
  ResultTransition, SearchInput, TypeBadge, encyclopediaStyles as ui,
} from '../features/encyclopedia/Encyclopedia';
import { catalogSearch } from '../features/encyclopedia/catalog';
import { detailName } from '../features/pokemon-detail/detailData';
import { TrainerArt } from '../features/trainer-tools/TrainerTools';
import { useDebounce } from '../hooks/useDebounce';
import { isTeamMember, useTeamStore, type TeamMember } from '../lib/teamStore';
import type { PokemonListItem } from '../types';
import { TYPE_LIST, calculateDamageDealt, calculateDamageTaken } from '../utils/typeMatchups';
import { canSelectMove, selectedMoveEvidence, type GameEvidence } from '../utils/teamLegality';
import styles from '../styles/pages/TeamBuilder.module.scss';

const GET_POKEMON_FOR_TEAM = gql`
  query GetPokemonForTeam($search: String, $type: String) {
    pokemonList(limit: 50, search: $search, type: $type) {
      results { id name types image shinyImage speciesId }
    }
  }
`;

const GET_POKEMON_BUILDER_DETAILS = gql`
  query GetPokemonBuilderDetails($id: Int!) {
    pokemon(id: $id) {
      id name types image abilities
      stats { name value }
      moves { name type power accuracy damageClass }
    }
  }
`;

const GET_TEAM_GAME_EVIDENCE = gql`
  query GetTeamGameEvidence($id: Int!, $version: String!, $item: String) {
    teamGameEvidence(id: $id, version: $version, item: $item) {
      pokemon form abilityMechanic abilities { name slot hidden } moves heldItem
    }
  }
`;

type Evidence = GameEvidence;
type TeamEvidence = {
  pokemon: Evidence;
  form: Evidence;
  abilityMechanic: Evidence;
  abilities: { name: string; slot: number; hidden: boolean }[];
  moves: string[];
  heldItem: Evidence;
};
const evidenceLabel: Record<Evidence, string> = { supported: 'Supported', unsupported: 'Unsupported', unknown: 'Unknown' };
const itemSlug = (item?: string | null) => item ? catalogSearch(item) : undefined;

function TeamGameStatus({ member, evidence, loading }: { member: TeamMember; evidence?: TeamEvidence; loading: boolean }) {
  if (loading) return <p className={ui.muted} role="status">Checking game data…</p>;
  const moves = member.moves.filter(Boolean);
  const moveNames = moves.map(move => move.name);
  const ability = member.selectedAbility && evidence?.abilities.find(entry => catalogSearch(entry.name) === catalogSearch(member.selectedAbility ?? ''));
  const abilityState = evidence?.abilityMechanic === 'unsupported' ? 'unsupported' : ability ? 'supported' : 'unknown';
  return <section aria-label="Game compatibility">
    <div className={ui.badges}>
      <Label>Pokémon · {evidenceLabel[evidence?.pokemon ?? 'unknown']}</Label>
      <Label>Form · {evidenceLabel[evidence?.form ?? 'unknown']}</Label>
      {(member.selectedAbility || abilityState === 'unsupported') &&
        <Label>{member.selectedAbility ? detailName(member.selectedAbility) : 'Abilities'} · {evidenceLabel[abilityState]}{ability && ` · ${ability.hidden ? 'Hidden' : `Slot ${ability.slot}`}`}</Label>}
      {member.selectedItem && <Label>{detailName(member.selectedItem)} · {evidenceLabel[evidence?.heldItem ?? 'unknown']}</Label>}
      {moves.map((move, index) =>
        <Label key={`${move.name}:${index}`}>{detailName(move.name)} · {evidenceLabel[selectedMoveEvidence(move.name, moveNames, evidence?.moves ?? [])]}</Label>)}
    </div>
  </section>;
}

const COMPETITIVE_ITEMS = [
  'Leftovers','Life Orb','Choice Band','Choice Specs','Choice Scarf',
  'Focus Sash','Assault Vest','Heavy-Duty Boots','Rocky Helmet','Eviolite',
  'Black Sludge','Air Balloon','Weakness Policy','Expert Belt','Lum Berry',
  'Sitrus Berry','Light Ball','Thick Club',
];

const NATURE_NAMES = [
  'Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax',
  'Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash',
  'Calm','Gentle','Sassy','Careful','Quirky',
];

function getOptimalMoves(allMoves: any[], types: string[]) {
  if (!allMoves?.length) return [];
  const dmg = allMoves.filter(m => m.damageClass==='physical'||m.damageClass==='special');
  const stab = dmg.filter(m => types.map(t=>t.toLowerCase()).includes(m.type.toLowerCase()));
  const sorted = [...stab].filter(m=>m.power&&(m.accuracy===null||m.accuracy>=90)).sort((a,b)=>(b.power||0)-(a.power||0));
  const sel: any[] = [];
  if (sorted[0]) sel.push(sorted[0]);
  if (sorted[1]) sel.push(sorted[1]);
  const cov = dmg.filter(m=>!types.map(t=>t.toLowerCase()).includes(m.type.toLowerCase()));
  const sortedCov = [...cov].filter(m=>m.power&&(m.accuracy===null||m.accuracy>=90)).sort((a,b)=>(b.power||0)-(a.power||0));
  for (const m of sortedCov) { if (sel.length>=3) break; if (!sel.some(s=>s.name===m.name)) sel.push(m); }
  const popularStatus=['protect','swords-dance','will-o-wisp','toxic','thunder-wave','substitute','nasty-plot','calm-mind','roost','recover','dragon-dance','trick-room'];
  const status = [...allMoves.filter(m=>m.damageClass==='status')].sort((a,b)=>(popularStatus.includes(b.name)?1:0)-(popularStatus.includes(a.name)?1:0));
  if (status[0] && sel.length<4) sel.push(status[0]);
  if (sel.length<4) { for (const m of [...allMoves].sort((a,b)=>(b.power||0)-(a.power||0))) { if (sel.length>=4) break; if (!sel.some(s=>s.name===m.name)) sel.push(m); } }
  return sel;
}

function getRecommendedItems(member: TeamMember): string[] {
  const name = member.name.toLowerCase();
  if (name==='pikachu') return ['Light Ball','Life Orb','Focus Sash','Leftovers'];
  if (name==='cubone'||name==='marowak') return ['Thick Club','Leftovers','Assault Vest','Life Orb'];
  if (name==='ditto') return ['Choice Scarf','Focus Sash','Leftovers'];
  const sm: Record<string,number>={};
  member.stats?.forEach((s:any)=>{ sm[s.name.toLowerCase()]=s.value; });
  const hp=sm['hp']||70,atk=sm['attack']||70,def=sm['defense']||70,spa=sm['special-attack']||70,spd=sm['special-defense']||70,spe=sm['speed']||70;
  if (hp+def+spd>250) return ['Leftovers','Rocky Helmet','Sitrus Berry','Assault Vest','Heavy-Duty Boots'];
  if (spe>100&&atk>100) return ['Choice Band','Life Orb','Choice Scarf','Expert Belt','Focus Sash'];
  if (spe>100&&spa>100) return ['Choice Specs','Life Orb','Focus Sash','Expert Belt','Choice Scarf'];
  if (spe<50&&(atk>90||spa>90)) return ['Assault Vest','Weakness Policy','Leftovers','Life Orb','Sitrus Berry'];
  return ['Leftovers','Life Orb','Focus Sash','Heavy-Duty Boots','Expert Belt'];
}

function getRecommendedAbilities(member: TeamMember): string[] {
  const abilities = member.allAbilities || [];
  if (!abilities.length) return [];
  const top=['swift-swim','chlorophyll','speed-boost','huge-power','pure-power','guts','sheer-force','adaptability','tough-claws','moxie','beast-boost','libero','protean','technician','tinted-lens','intimidate','regenerator','magic-bounce','prankster','multiscale','levitate','poison-heal','sturdy','natural-cure','disguise','mold-breaker'];
  const rec = abilities.filter((ab: string) => top.includes(ab.toLowerCase()));
  return rec.length ? rec : [abilities[0]];
}

function getRecommendedNatures(member: TeamMember): string[] {
  const sm: Record<string,number>={};
  member.stats?.forEach((s:any)=>{ sm[s.name.toLowerCase()]=s.value; });
  const hp=sm['hp']||70,atk=sm['attack']||70,def=sm['defense']||70,spa=sm['special-attack']||70,spd=sm['special-defense']||70,spe=sm['speed']||70;
  if (hp+def+spd>220&&spe<75) return ['Bold','Impish','Calm','Careful'];
  if (atk>spa&&spe>=75) return ['Jolly','Adamant'];
  if (spa>atk&&spe>=75) return ['Timid','Modest'];
  if (atk>spa) return ['Adamant','Jolly','Impish','Careful'];
  if (spa>atk) return ['Modest','Timid','Bold','Calm'];
  return ['Jolly','Timid','Adamant','Modest'];
}

function SuggestedOptions({ values, recommendations, current }: { values: string[]; recommendations: string[]; current?: string | null }) {
  const other = [...new Set([...values, ...(current ? [current] : [])])].filter(value => !recommendations.includes(value));
  return <>
    <option value="">None</option>
    {recommendations.length > 0 && <optgroup label="Recommended">{recommendations.map(value => <option value={value} key={value}>{detailName(value)}</option>)}</optgroup>}
    {other.length > 0 && <optgroup label="Available">{other.map(value => <option value={value} key={value}>{detailName(value)}</option>)}</optgroup>}
  </>;
}

function TeamEditor({ member, version, onReplace, onRemove, onBuilt }: {
  member: TeamMember; version: string; onReplace: () => void; onRemove: () => void; onBuilt: () => void;
}) {
  const { setMoves, setAbility, setItem, setNature, updateMemberDetails } = useTeamStore();
  const { data, loading, error, refetch } = useQuery<{ pokemon: { abilities: string[]; moves: TeamMember['moves']; stats: TeamMember['stats'] } | null }>(GET_POKEMON_BUILDER_DETAILS, {
    variables: { id: member.id }, skip: !!member.allMoves,
  });

  const versioned = version !== 'ALL';
  const compatibility = useQuery<{ teamGameEvidence: TeamEvidence }>(GET_TEAM_GAME_EVIDENCE, {
    variables: { id: member.id, version, item: itemSlug(member.selectedItem) }, skip: !versioned,
  });
  const evidence = versioned ? compatibility.data?.teamGameEvidence : undefined;

  useEffect(() => {
    if (!member.allMoves && data?.pokemon) {
      updateMemberDetails(member.id, {
        allAbilities: data.pokemon.abilities ?? [], allMoves: data.pokemon.moves ?? [], stats: data.pokemon.stats,
      });
    }
  }, [data, member.id, member.allMoves, updateMemberDetails]);

  const allAbilities = [...new Set([...(evidence?.abilities.map(entry => entry.name) ?? []), ...(member.allAbilities ?? [])])];
  const allMoves = useMemo(() => {
    const byName = new Map<string, TeamMember['moves'][number]>();
    for (const move of [...(member.allMoves ?? []), ...(evidence?.moves ?? []).map(name => ({ name }))]) {
      const key = catalogSearch(move.name);
      if (!byName.has(key)) byName.set(key, move);
    }
    return [...byName.values()];
  }, [member.allMoves, evidence]);
  const recAbilities = getRecommendedAbilities(member);
  const recItems = member.stats?.length ? getRecommendedItems(member) : [];
  const recNatures = member.stats?.length ? getRecommendedNatures(member) : [];
  const name = pokemonDisplayName(member.name);

  function autoBuild() {
    updateMemberDetails(member.id, {
      moves: getOptimalMoves(allMoves, member.types),
      selectedItem: recItems[0] ?? member.selectedItem,
      selectedAbility: recAbilities[0] ?? member.selectedAbility,
      selectedNature: recNatures[0] ?? member.selectedNature,
    });
    onBuilt();
  }

  return <section className={styles.panel} aria-label="Active Pokémon editor">
    <div className={styles.editor}>
      <div className={styles.identity}>
        <div className={styles.editorArt}><TrainerArt image={member.image} /></div>
        <h2>{name}</h2>
        <div className={ui.badges}>{member.types.map(type => <TypeBadge key={type} type={type} />)}</div>
        <div className={styles.actions}>
          <Button type="button" variant="outline" size="sm" onClick={onReplace} aria-haspopup="dialog">Replace</Button>
          <Button type="button" variant="ghost" size="sm" onClick={onRemove} aria-haspopup="dialog">Remove</Button>
        </div>
      </div>
      <div className={styles.configuration}>
        <div className={styles.editorHead}><h3>Build setup</h3><Button type="button" size="sm" variant="outline" onClick={autoBuild}
          disabled={versioned || !allMoves.length || loading}><Zap size={15} aria-hidden="true" /> Auto-Build</Button></div>
        {loading && <p className={ui.muted} role="status">Loading abilities and moves…</p>}
        {(error || (data && !data.pokemon)) && <p className={ui.muted} role="alert">Could not load Pokémon build options. <button type="button" onClick={() => void refetch()}>Try again</button></p>}
        {versioned && <TeamGameStatus member={member} evidence={evidence} loading={compatibility.loading} />}
        <div className={styles.settings}>
          <FilterSelect label="Ability" value={member.selectedAbility ?? ''} onChange={value => setAbility(member.id, value || null)}>
            <SuggestedOptions values={allAbilities} recommendations={recAbilities} current={member.selectedAbility} />
          </FilterSelect>
          <FilterSelect label="Held item" value={member.selectedItem ?? ''} onChange={value => setItem(member.id, value || null)}>
            <SuggestedOptions values={COMPETITIVE_ITEMS} recommendations={recItems} current={member.selectedItem} />
          </FilterSelect>
          <FilterSelect label="Nature" value={member.selectedNature ?? ''} onChange={value => setNature(member.id, value || null)}>
            <SuggestedOptions values={NATURE_NAMES} recommendations={recNatures} current={member.selectedNature} />
          </FilterSelect>
        </div>
        <div className={styles.editorHead}><h3>Moves</h3><span className={ui.muted}>{member.moves.filter(Boolean).length} / 4</span></div>
        <div className={styles.moves}>
          {Array.from({ length: 4 }, (_, index) => {
            const current = member.moves[index];
            const selectedNames = Array.from(member.moves, move => move?.name ?? '');
            const options = current && !allMoves.some(move => move.name === current.name) ? [current, ...allMoves] : allMoves;
            return <FilterSelect key={index} label={`Move ${index + 1}`} value={current?.name ?? ''} onChange={value => {
              const moves = [...member.moves];
              const selected = allMoves.find(move => move.name === value);
              if (selected && canSelectMove(selected.name, selectedNames, index)) moves[index] = selected;
              else if (!value) moves.splice(index, 1);
              setMoves(member.id, moves.filter(Boolean));
            }}>
              <option value="">None</option>
              {options.map(move => <option value={move.name} key={move.name} disabled={move.name !== current?.name && !canSelectMove(move.name, selectedNames, index)}>{detailName(move.name)}</option>)}
            </FilterSelect>;
          })}
        </div>
      </div>
    </div>
  </section>;
}

function PokemonSelection({ selected, onChoose }: { selected: number[]; onChoose: (pokemon: PokemonListItem) => void }) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const query = useDebounce(pokemonSearchTerm(search), 220);
  const { data, loading, error } = useQuery<{ pokemonList: { results: PokemonListItem[] } }>(GET_POKEMON_FOR_TEAM, {
    variables: { search: query, type: type || undefined },
  });
  const rows = data?.pokemonList.results ?? [];
  return <>
    <div className={ui.toolbar} role="search" aria-label="Team Pokémon filters">
      <SearchInput label="Search Pokémon" value={search} onChange={setSearch} />
      <FilterSelect label="Type" value={type} onChange={setType}>
        <option value="">All types</option>{TYPE_LIST.map(value => <option key={value} value={value}>{detailName(value)}</option>)}
      </FilterSelect>
    </div>
    {!loading && !error && <Results total={rows.length} unit="Pokémon shown" />}
    <CatalogState loading={loading} error={!!error} empty={!rows.length} noun="Pokémon">
      <div className={styles.selectorGrid}>{rows.map(pokemon => {
        const taken = selected.includes(pokemon.id);
        return <button type="button" disabled={taken} className={`${ui.entry} ${styles.selectorRow}`} key={pokemon.id} onClick={() => onChoose(pokemon)}>
          <span className={styles.selectorArt}><TrainerArt image={pokemon.image} /></span>
          <span><EntryHeading>{pokemonDisplayName(pokemon.name)}</EntryHeading>
            <span className={ui.badges}>{pokemon.types.map(value => <TypeBadge key={value} type={value} />)}{taken && <Label>In team</Label>}</span>
          </span>
        </button>;
      })}</div>
    </CatalogState>
  </>;
}

function TeamAnalysis({ team }: { team: TeamMember[] }) {
  const defense = team.map(pokemon => calculateDamageTaken(pokemon.types[0], pokemon.types[1] ?? null));
  const moveTypes = new Set(team.flatMap(pokemon => pokemon.moves.filter(move => move?.power > 0
    && ['physical', 'special'].includes(move.damageClass) && move.type).map(move => move.type as string)));
  const offense = new Set([...moveTypes].flatMap(type => calculateDamageDealt(type).x2));
  const rows = TYPE_LIST.map(type => ({
    type,
    weak: defense.filter(chart => chart.x2.includes(type) || chart.x4.includes(type)).length,
    resist: defense.filter(chart => chart.x05.includes(type) || chart.x025.includes(type)).length,
    immune: defense.filter(chart => chart.x0.includes(type)).length,
  }));
  const shared = rows.filter(row => row.weak >= 3);
  const notes: { title: string; desc: string }[] = [];
  const ability = (name: string) => team.some(pokemon => pokemon.selectedAbility?.toLowerCase() === name);
  const includes = (...names: string[]) => team.some(pokemon => names.includes(pokemon.name.toLowerCase()));
  if (ability('drizzle') || includes('kyogre', 'pelipper')) notes.push({ title: 'Rain core', desc: 'Consider Swift Swim users like Kingdra or moves such as Hurricane and Thunder.' });
  if (ability('drought') || includes('groudon', 'torkoal')) notes.push({ title: 'Sun core', desc: 'Consider Chlorophyll users like Venusaur or Fire-types with Solar Beam.' });
  if (ability('sand-stream') || includes('tyranitar', 'hippowdon')) notes.push({ title: 'Sand core', desc: 'Consider a partner such as Excadrill with Sand Rush.' });
  if (team.some(pokemon => pokemon.moves.some(move => move?.name?.toLowerCase() === 'trick-room'))
      || team.filter(pokemon => pokemon.types.some(type => type === 'psychic' || type === 'ghost')).length >= 2)
    notes.push({ title: 'Trick Room', desc: 'Consider slow partners such as Melmetal or Hatterene if you run Trick Room.' });

  return <div className={styles.analysis}>
    <section className={styles.panel}>
      <h2><Shield size={18} aria-hidden="true" /> Team synergy</h2>
      {!team.length ? <p className={ui.muted}>Add Pokémon to see defensive coverage.</p> : <>
        <p className={ui.muted}>{shared.length ? `Shared weaknesses across at least three members: ${shared.map(({ type, weak }) => `${detailName(type)} (${weak})`).join(', ')}.`
          : 'No type is a weakness for three or more team members.'}</p>
        <div className={ui.tableRegion} tabIndex={0} role="region" aria-label="Defensive coverage table">
          <table className={`${ui.table} ${styles.coverage}`}>
            <thead><tr>{['Type', 'Weak', 'Resist', 'Immune'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>{rows.map(row => <tr key={row.type}><th scope="row"><TypeBadge type={row.type} /></th>
              <td data-count={row.weak}>{row.weak}</td><td>{row.resist}</td><td>{row.immune}</td></tr>)}</tbody>
          </table>
        </div>
      </>}
    </section>
    <div className={styles.coach}>
      <section className={styles.panel}>
        <h2><Swords size={18} aria-hidden="true" /> Offensive coverage</h2>
        <p className={ui.muted}>{moveTypes.size ? 'Types hit super effectively by selected damaging moves.' : 'Select damaging moves to calculate coverage.'}</p>
        <div className={ui.badges}>{TYPE_LIST.filter(type => offense.has(type)).map(type => <TypeBadge type={type} key={type} />)}</div>
      </section>
      <section className={styles.panel}>
        <h2><Brain size={18} aria-hidden="true" /> AI Coach</h2>
        <p className={ui.muted}>Rule-based recommendations from your draft.</p>
        {!team.length ? <p className={ui.muted}>Add team members to see recommendations.</p> : notes.length
          ? notes.map(note => <div className={styles.note} key={note.title}><strong>{note.title}</strong><p>{note.desc}</p></div>)
          : <div className={styles.note}><strong>Team balance</strong><p>Review your Fire, Water and Grass coverage and your mix of physical and special moves.</p></div>}
      </section>
    </div>
  </div>;
}

export default function TeamBuilder() {
  const { team, addMember, setTeam, removeMember, selectedVersion, setSelectedVersion } = useTeamStore();
  const [activeId, setActiveId] = useState<number>();
  const [selection, setSelection] = useState<{ replaceId?: number }>();
  const [remove, setRemove] = useState<TeamMember>();
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const fileInput = useRef<HTMLInputElement>(null);
  const active = team.find(member => member.id === activeId) ?? team[0];

  function choose(pokemon: PokemonListItem) {
    if (team.some(member => member.id === pokemon.id)) return;
    if (selection?.replaceId !== undefined) {
      const replacement: TeamMember = { id: pokemon.id, name: pokemon.name, image: pokemon.image, types: pokemon.types, moves: [] };
      setTeam(team.map(member => member.id === selection.replaceId ? replacement : member));
    } else {
      addMember({ id: pokemon.id, name: pokemon.name, image: pokemon.image, types: pokemon.types });
    }
    setActiveId(pokemon.id);
    setSelection(undefined);
  }

  async function importTeam(file?: File) {
    if (!file) return;
    try {
      const draft: unknown = JSON.parse(await file.text());
      if (!Array.isArray(draft) || !draft.every(isTeamMember)
        || new Set(draft.map(member => member.id)).size !== draft.length) throw new Error('Invalid draft');
      setTeam(draft.slice(0, 6).map(({ allAbilities, allMoves, stats, ...member }) => member));
      setActiveId(draft[0]?.id);
      setNotice({ text: 'Team imported to this device.' });
    } catch { setNotice({ text: 'This file does not contain a valid Pokémon team.', error: true }); }
  }

  function exportTeam() {
    const uri = URL.createObjectURL(new Blob([JSON.stringify(team, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = uri;
    link.download = 'my-pokemon-team.json';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(uri), 1000);
    setNotice({ text: 'Team exported as JSON.' });
  }

  async function copyShowdown() {
    const text = team.map(member => [
      member.name + (member.selectedItem ? ` @ ${member.selectedItem}` : ''),
      member.selectedAbility ? `Ability: ${member.selectedAbility.replaceAll('-', ' ')}` : '',
      member.selectedNature ? `${member.selectedNature} Nature` : '',
      ...member.moves.flatMap(move => move?.name ? [`- ${move.name.replaceAll('-', ' ')}`] : []),
    ].filter(Boolean).join('\n')).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setNotice({ text: 'Showdown team copied.' });
    } catch { setNotice({ text: 'Could not copy the Showdown team.', error: true }); }
  }

  return <EncyclopediaPage accent="team">
    <EncyclopediaHero eyebrow="Trainer workspace" title="Team Builder" description="Build a six-Pokémon squad and check type coverage. Your draft is saved on this device."
      count={team.length} unit="of 6 slots filled" icon={Shield} />
    <FilterSelect label="Game version" value={selectedVersion} onChange={setSelectedVersion}>
      <option value="ALL">All versions</option>
      {GENERATION_VERSIONS.flatMap(group => group.rows.flatMap(row => row.games)).map(game =>
        <option value={game.name} key={game.name}>{game.label}</option>)}
    </FilterSelect>
    <div className={styles.toolbar} aria-label="Team file actions" role="group">
      <Button type="button" size="sm" variant="outline" onClick={() => fileInput.current?.click()}><Upload size={16} aria-hidden="true" /> Import JSON</Button>
      <Button type="button" size="sm" variant="outline" disabled={!team.length} onClick={exportTeam}><Download size={16} aria-hidden="true" /> Export JSON</Button>
      <Button type="button" size="sm" variant="outline" disabled={!team.length} onClick={() => void copyShowdown()}><Copy size={16} aria-hidden="true" /> Copy Showdown</Button>
      <input type="file" ref={fileInput} aria-label="Import team JSON file" accept=".json,application/json" hidden onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        void importTeam(file);
      }} />
    </div>
    {notice && <p className={styles.status} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
    <div className={styles.slots} aria-label="Team slots" role="group">
      {Array.from({ length: 6 }, (_, index) => {
        const member = team[index];
        return <button type="button" className={styles.slot} key={index} aria-pressed={member ? member.id === active?.id : undefined}
          aria-haspopup={member ? undefined : 'dialog'} title={member ? undefined : 'Adds to the next available slot'} aria-label={member ? `Slot ${index + 1}: ${pokemonDisplayName(member.name)}` : `Add Pokémon to slot ${index + 1}`}
          onClick={() => member ? setActiveId(member.id) : setSelection({})}>
          <small>Slot {index + 1}</small>
          <span className={styles.slotArt}>{member ? <TrainerArt image={member.image} />
            : <Plus size={22} aria-hidden="true" />}</span>
          <strong>{member ? pokemonDisplayName(member.name) : 'Add Pokémon'}</strong>
          <span className={ui.badges}>{member?.types.map(type => <TypeBadge key={type} type={type} />)}</span>
        </button>;
      })}
    </div>
    {active ? <ResultTransition identity={String(active.id)}>
      <TeamEditor member={active} version={selectedVersion} onReplace={() => setSelection({ replaceId: active.id })} onRemove={() => setRemove(active)}
        onBuilt={() => setNotice({ text: `Auto-Build applied to ${pokemonDisplayName(active.name)}.` })} />
    </ResultTransition> : <section className={styles.panel}><h2><Plus size={18} aria-hidden="true" /> Build setup</h2><p className={ui.muted}>Choose an empty slot to add your first Pokémon.</p></section>}
    <TeamAnalysis team={team} />
    <DetailDrawer accent="team" title={selection ? selection.replaceId ? 'Replace Pokémon' : `Add Pokémon · Slot ${team.length + 1}` : undefined}
      label="Select Pokémon" onClose={() => setSelection(undefined)} artwork={<Sparkles size={24} aria-hidden="true" />}>
      {selection && <PokemonSelection selected={team.map(member => member.id)} onChoose={choose} />}
    </DetailDrawer>
    {remove && <ConfirmDialog title={`Remove ${pokemonDisplayName(remove.name)}?`} onClose={() => setRemove(undefined)} confirmLabel="Remove from draft" danger
      onConfirm={() => { removeMember(remove.id); setRemove(undefined); }}>
      This removes the Pokémon and its build from the draft on this device.
    </ConfirmDialog>}
  </EncyclopediaPage>;
}
