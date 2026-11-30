import { CollectionState, CollectionSkeleton } from '../components/common/CollectionState';
import { Dialog } from '../components/common/Dialog';
import { useState } from 'react';
import { gql, useQuery } from '@apollo/client';
import { ShoppingBag, Search, X, HelpCircle, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Item } from '../types';
import { useDebounce } from '../hooks/useDebounce';
import { assetUrl } from '../lib/apiConfig';
import { capitalizeSlug } from '../lib/utils';
import styles from '../styles/pages/ItemDex.module.scss';

const GET_ALL_ITEMS = gql`
  query GetAllItems($search: String, $limit: Int, $offset: Int) {
    getAllItems(search: $search, limit: $limit, offset: $offset) {
      results { id name cost flingPower flingEffect category pocket flavorText effect spriteUrl }
      totalCount
    }
  }
`;

const GET_ITEM_COUNT = gql`
  query GetItemCount {
    getAllItems(limit: 0) { totalCount }
  }
`;

const GET_ITEM_CATEGORIES = gql`
  query GetItemCategories($limit: Int!) {
    getAllItems(limit: $limit) {
      results { category }
    }
  }
`;

const fmt = capitalizeSlug;
const disp = (v: any) => (v===null||v===undefined||v===0||v==='') ? '-' : v;

export default function ItemDex() {
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('');
  const [categoryLimit, setCategoryLimit] = useState(30);
  const debouncedSearch = useDebounce(searchTerm, 500);
  const [selectedItem, setSelectedItem] = useState<Item|null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const limit = 30;
  const { data: countData } = useQuery<{ getAllItems: { totalCount: number } }>(GET_ITEM_COUNT);
  const itemCount = countData?.getAllItems.totalCount ?? 0;
  const { data: categoriesData } = useQuery<{ getAllItems: { results: Pick<Item, 'category'>[] } }>(GET_ITEM_CATEGORIES, {
    skip: !itemCount,
    variables: { limit: itemCount },
  });
  const categories = Array.from(new Set(
    categoriesData?.getAllItems.results.flatMap(({ category: name }) => name ? [name] : []) ?? [],
  )).sort();
  const { data, loading, error, fetchMore } = useQuery<{getAllItems:{results:Item[];totalCount:number}}>(GET_ALL_ITEMS, {
    variables: { search: debouncedSearch, limit: category ? Math.max(itemCount, limit) : limit, offset: 0 },
  });

  const results = data?.getAllItems?.results ?? [];
  const categoryMatches = category ? results.filter((item) => item.category === category) : results;
  const list = category ? categoryMatches.slice(0, categoryLimit) : categoryMatches;
  const total = category ? categoryMatches.length : (data?.getAllItems.totalCount ?? 0);
  const hasMore = list.length > 0 && list.length < total;

  const loadMore = () => {
    if (category) {
      setCategoryLimit((visible) => visible + limit);
      return;
    }
    fetchMore({ variables:{ offset:results.length },
      updateQuery:(prev,{fetchMoreResult})=>{
        if (!fetchMoreResult) return prev;
        return { getAllItems:{ ...prev.getAllItems, results:[...prev.getAllItems.results,...fetchMoreResult.getAllItems.results] } };
      }
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}><ShoppingBag/> Item Dex</h1>
        <p className={styles.desc}>Explore key objects, healing potions, held battle equipment, and bag categories.</p>
      </div>

      <div className={styles.controls}>
        <div className={styles.searchContainer}>
          <Search className={styles.searchIcon} size={16} aria-hidden="true" />
          <input className={styles.searchInput} type="search" aria-label="Search items" placeholder="Search items..."
            value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setCategoryLimit(limit); }} />
        </div>
        <label className={styles.categoryFilter}>
          <span>Category</span>
          <select value={category} onChange={(event) => { setCategory(event.target.value); setCategoryLimit(limit); }}>
            <option value="">All categories</option>
            {categories.map((name) => <option key={name} value={name}>{fmt(name)}</option>)}
          </select>
        </label>
      </div>

      {!loading && !error && <span className={styles.infoLabel}>{total} Items found</span>}

      {error ? (
        <CollectionState kind="error">Could not load items. Please try again.</CollectionState>
      ) : loading && list.length===0 ? (
        <div className={styles.grid}>
          <CollectionSkeleton />
        </div>
      ) : (
        <>
          <div className={styles.grid}>
            <AnimatePresence mode="popLayout">
              {list.map((item)=>(
                <motion.button type="button" aria-haspopup="dialog" key={item.id} className={styles.itemCard}
                  onClick={()=>{setSelectedItem(item);setDrawerOpen(true);}}>
                  <span className={styles.itemSpriteWrap}>
                    {item.spriteUrl
                      ? <img className={styles.itemSprite} src={assetUrl(item.spriteUrl)} alt="" loading="lazy"/>
                      : <ShoppingBag size={20} className={styles.itemPlaceholderIcon}/>}
                  </span>
                  <span className={styles.itemInfo}>
                    <span className={styles.itemName}>{fmt(item.name)}</span>
                    <span className={styles.itemDesc}>{item.flavorText?.trim() || 'Data unavailable for this version.'}</span>
                  </span>
                </motion.button>
              ))}
            </AnimatePresence>
            {!loading && list.length===0 && (
              <CollectionState kind="empty">No items match your search.</CollectionState>
            )}
          </div>
          {!loading && hasMore && (
            <div className={styles.loadMoreContainer}>
              <button className={styles.loadMoreBtn} onClick={loadMore}>Load More Items</button>
            </div>
          )}
        </>
      )}

      {/* Detail Drawer */}
      <AnimatePresence>
        {drawerOpen && selectedItem && (
          <Dialog placement="viewport" label="Item details" onClose={() => setDrawerOpen(false)}>
            <motion.div className={styles.drawerOverlay} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setDrawerOpen(false)}/>
            <motion.div className={styles.drawerSheet} initial={{x:'100%'}} animate={{x:0}} exit={{x:'100%'}} transition={{type:'spring',damping:26,stiffness:200}}>
              <div className={styles.drawerHeader}>
                <div>
                  <div className={styles.drawerTitle}>{fmt(selectedItem.name)}</div>
                  <div className={styles.drawerSub}>Item</div>
                </div>
                <button type="button" aria-label="Close dialog" className={styles.closeBtn} onClick={()=>setDrawerOpen(false)}><X size={16}/></button>
              </div>
              <div className={styles.drawerBody}>
                {selectedItem.spriteUrl && (
                  <div className={styles.spriteBlock}>
                    <img src={assetUrl(selectedItem.spriteUrl)} alt={selectedItem.name}/>
                  </div>
                )}

                {/* Specs */}
                <div className={styles.specsGrid}>
                  <div className={styles.specTile}>
                    <span className={styles.specLabel}>Category</span>
                    <span className={styles.specValue}>{disp(selectedItem.category?.replace(/-/g,' '))}</span>
                  </div>
                  <div className={styles.specTile}>
                    <span className={styles.specLabel}>Bag Pocket</span>
                    <span className={styles.specValue}>{disp(selectedItem.pocket?.replace(/-/g,' '))}</span>
                  </div>
                </div>

                <div className={`${styles.specsGrid} ${styles.threeCol}`}>
                  <div className={styles.specTile}>
                    <span className={styles.specLabel}>Cost</span>
                    <span className={styles.specValue}>{selectedItem.cost ? `${selectedItem.cost} ¥` : '-'}</span>
                  </div>
                  <div className={styles.specTile}>
                    <span className={styles.specLabel}>Fling Pwr</span>
                    <span className={styles.specValue}>{disp(selectedItem.flingPower)}</span>
                  </div>
                  <div className={styles.specTile}>
                    <span className={styles.specLabel}>Fling FX</span>
                    <span className={styles.specValue}>{disp(selectedItem.flingEffect?.replace(/-/g,' '))}</span>
                  </div>
                </div>

                {selectedItem.flavorText?.trim() && (
                  <div className={styles.detailCard}>
                    <div className={styles.cardHead}>Game Description</div>
                    <div className={styles.cardContent}>{selectedItem.flavorText}</div>
                  </div>
                )}
                {selectedItem.effect?.trim() && (
                  <div className={styles.detailCard}>
                    <div className={styles.cardHead}>Effect</div>
                    <div className={styles.cardContent}>{selectedItem.effect}</div>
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
