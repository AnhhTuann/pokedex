import { CollectionState, CollectionSkeleton } from '../components/common/CollectionState';
import { Dialog } from '../components/common/Dialog';
import { useState } from 'react';
import { gql, useQuery } from '@apollo/client';
import { Brain, Search, X, HelpCircle, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Ability } from '../types';
import { TYPE_COLORS, capitalizeSlug, getTypeBadgeStyle } from '../lib/utils';
import { useDebounce } from '../hooks/useDebounce';
import styles from '../styles/pages/AbilityDex.module.scss';

const GET_ALL_ABILITIES = gql`
  query GetAllAbilities($gen: Int, $limit: Int, $offset: Int, $search: String) {
    getAllAbilities(gen: $gen, limit: $limit, offset: $offset, search: $search) {
      results { id name generation flavorText shortEffect effect pokemons { id name types image speciesId } }
      totalCount
    }
  }
`;

const fmt = capitalizeSlug;

export default function AbilityDex() {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 500);
  const [genFilter, setGenFilter] = useState<number|string>('ALL');
  const [selectedAbility, setSelectedAbility] = useState<Ability|null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);


  const limit = 24;
  const queryGen = genFilter==='ALL' ? null : Number(genFilter);

  const { data, loading, error, fetchMore } = useQuery<{getAllAbilities:{results:Ability[];totalCount:number}}>( GET_ALL_ABILITIES, {
    variables: { gen:queryGen, limit, offset:0, search:debouncedSearch },
  });

  const list = data?.getAllAbilities?.results || [];
  const total = data?.getAllAbilities?.totalCount || 0;
  const hasMore = list.length > 0 && list.length < total;

  const loadMore = () => {
    fetchMore({ variables:{ offset:list.length },
      updateQuery:(prev,{fetchMoreResult})=>{
        if (!fetchMoreResult) return prev;
        return { getAllAbilities:{ ...prev.getAllAbilities, results:[...prev.getAllAbilities.results,...fetchMoreResult.getAllAbilities.results] } };
      }
    });
  };

  const genOptions = [
    {value:'ALL',label:'All Generations'},
    ...Array.from({length:7},(_,i)=>({value:i+3,label:`Generation ${i+3}`}))
  ];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}><Brain className={styles.icon}/> Ability Dex</h1>
        <p className={styles.desc}>Explore unique battle passive traits, hidden capabilities, and strategic benefits.</p>
      </div>

      <div className={styles.searchContainer}>
        <Search className={styles.searchIcon} size={16}/>
        <input className={styles.searchInput} type="search" aria-label="Search abilities" placeholder="Search abilities..."
          value={searchTerm} onChange={e=>setSearchTerm(e.target.value)}/>
      </div>

      <div className={styles.filterCard}>
        <div className={styles.formGroup}>
          <span className={styles.inputLabel}>Generation</span>
          <div className={styles.selectWrapper}>
            <select aria-label="Generation" className={styles.selectField} value={genFilter} onChange={e=>setGenFilter(e.target.value)}>
              {genOptions.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {!loading && !error && <span className={styles.infoLabel}>{total} Abilities{genFilter!=='ALL'?` · Gen ${genFilter}`:''}</span>}

      {error ? (
        <CollectionState kind="error">Could not load abilities. Please try again.</CollectionState>
      ) : loading && list.length===0 ? (
        <div className={styles.grid}>
          <CollectionSkeleton />
        </div>
      ) : (
        <div className={styles.grid}>
          <AnimatePresence mode="popLayout">
            {list.map((ab)=>(
              <motion.button type="button" aria-haspopup="dialog" key={ab.id} className={styles.abilityCard}
                onClick={()=>{setSelectedAbility(ab);setDrawerOpen(true);}}>
                <span className={styles.abilityName}>{fmt(ab.name)}</span>
                <span className={styles.abilityDesc}>{ab.shortEffect||'No effect description available.'}</span>
              </motion.button>
            ))}
          </AnimatePresence>
          {!loading && list.length===0 && (
            <CollectionState kind="empty">No abilities match your search.</CollectionState>
          )}
        </div>
      )}

      {!loading && hasMore && (
        <div className={styles.loadMoreContainer}>
          <button className={styles.loadMoreBtn} onClick={loadMore}>Load More Abilities</button>
        </div>
      )}

      {/* Drawer */}
      <AnimatePresence>
        {drawerOpen && selectedAbility && (
          <Dialog placement="viewport" label="Ability details" onClose={() => setDrawerOpen(false)}>
            <motion.div className={styles.drawerOverlay} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setDrawerOpen(false)}/>
            <motion.div className={styles.drawerSheet} initial={{x:'100%'}} animate={{x:0}} exit={{x:'100%'}} transition={{type:'spring',damping:26,stiffness:200}}>
              <div className={styles.drawerHeader}>
                <div>
                  <div className={styles.drawerTitle}>{fmt(selectedAbility.name)}</div>
                  <div className={styles.drawerSub}>Ability</div>
                </div>
                <button type="button" aria-label="Close dialog" className={styles.closeBtn} onClick={()=>setDrawerOpen(false)}><X size={16}/></button>
              </div>
              <div className={styles.drawerBody}>
                {selectedAbility.generation && (
                  <span className={styles.genChip}>Introduced in Generation {selectedAbility.generation}</span>
                )}
                {selectedAbility.flavorText?.trim() && (
                  <div className={styles.detailCard}>
                    <div className={styles.cardHead}>Game Description</div>
                    <div className={styles.cardContent}>{selectedAbility.flavorText}</div>
                  </div>
                )}
                {selectedAbility.shortEffect?.trim() && (
                  <div className={styles.detailCard}>
                    <div className={styles.cardHead}>Effect</div>
                    <div className={styles.cardContent}>{selectedAbility.shortEffect}</div>
                  </div>
                )}
                {selectedAbility.effect?.trim() && (
                  <div className={styles.detailCard}>
                    <div className={styles.cardHead}>In-Depth Effect</div>
                    <div className={styles.cardContent}>{selectedAbility.effect}</div>
                  </div>
                )}
                {selectedAbility.pokemons?.length > 0 && (
                  <div>
                    <div className={styles.sectionTitle}>Pokémon with this Ability ({selectedAbility.pokemons.length})</div>
                    <div className={styles.pokemonList}>
                      {selectedAbility.pokemons.map(p=>{
                        const tc = TYPE_COLORS[p.types[0]?.toLowerCase()||'normal']||'#9ca3af';
                        return (
                          <div key={p.id} className={styles.pokemonCard} style={{background:`${tc}18`}}>
                            <div className={styles.meta}>
                              <span className={styles.id}>#{String(p.id).padStart(3,'0')}</span>
                              <span className={styles.name}>{p.name}</span>
                              <div className={styles.typesRow}>
                                {p.types.map(t=><span key={t} className={styles.typeBadge} style={getTypeBadgeStyle(t)}>{t}</span>)}
                              </div>
                            </div>
                            <img className={styles.sprite} src={p.image} alt={p.name}/>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </Dialog>
        )}
      </AnimatePresence>
    </div>
  );
}
