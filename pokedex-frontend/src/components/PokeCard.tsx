import { useState } from "react";
import { Check, Heart } from "lucide-react";
import { Card } from "./common/Card";
import type { PokemonListItem } from "../types";
import { useMyPokedex } from "../lib/MyPokedexContext";
import { useTeamStore } from "../lib/teamStore";
import { assetUrl } from "../lib/apiConfig";
import { cn, getTypeBadgeColor, getTypeBadgeStyle } from "../lib/utils";
import styles from "../styles/components/PokeCard.module.scss";

interface PokeCardProps {
  pokemon: PokemonListItem;
  onClick: () => void;
  isCompareMode?: boolean;
  isSelectedForCompare?: boolean;
}

export default function PokeCard({
  pokemon,
  onClick,
  isCompareMode,
  isSelectedForCompare,
}: PokeCardProps) {
  const { isFavorite, toggleFavorite } = useMyPokedex();
  const isShinyMode = useTeamStore((state) => state.isShinyMode);
  const isFav = isFavorite(pokemon.id);
  const primaryType = pokemon.types?.[0]?.toLowerCase() || "normal";
  const imageUrl = assetUrl(isShinyMode && pokemon.shinyImage ? pokemon.shinyImage : pokemon.image);
  const [failedImage, setFailedImage] = useState<string>();
  const name = pokemon.name.toLowerCase();
  const isMega = pokemon.isMega || /(?:-mega(?:-|$)|^mega | mega$)/.test(name);
  const isGigantamax = /(?:-gmax$|gigantamax)/.test(name);
  const displayName =
    pokemon.isMega && pokemon.name.startsWith("Mega ")
      ? pokemon.name.replace("Mega ", "") + "-Mega"
      : pokemon.name;

  return (
    <article
      id={`pokemon-card-${pokemon.id}`}
      className={styles.cardWrapper}
      style={{
        "--type-color": getTypeBadgeColor(primaryType),
      } as React.CSSProperties}
    >
      <Card
        padding="none"
        className={cn(styles.pokeCard, isSelectedForCompare && styles.selectedCompare)}
      >
        <button
          type="button"
          className={styles.cardAction}
          onClick={onClick}
          aria-label={isCompareMode ? `Compare ${displayName}` : `Open ${displayName}`}
          aria-pressed={isCompareMode ? Boolean(isSelectedForCompare) : undefined}
        />

        {/* Card Header: National ID & Favorite */}
        <div className={styles.cardHeader}>
          <span className={styles.idBadge}>
            {pokemon.regionalNumber != null
              ? `#${pokemon.regionalNumber.toString().padStart(3, "0")}`
              : `#${(pokemon.speciesId || pokemon.id).toString().padStart(4, "0")}`}
          </span>
          {isSelectedForCompare && <Check className={styles.compareCheck} size={18} aria-hidden="true" />}
          <button
            type="button"
            onClick={() => toggleFavorite(pokemon.id)}
            className={cn(styles.favoriteBtn, isFav && styles.isFavorite)}
            aria-label={`Favorite ${displayName}`}
            aria-pressed={isFav}
            title={isFav ? "Remove from My Pokédex" : "Add to My Pokédex"}
          >
            <Heart size={14} fill={isFav ? "currentColor" : "none"} aria-hidden="true" />
          </button>
        </div>

        {/* Artwork Area */}
        <div className={styles.artworkArea}>
          <div className={styles.ambientHalo} aria-hidden="true" />
          {imageUrl && imageUrl !== failedImage ? (
            <img src={imageUrl} alt={pokemon.name} width={116} height={116} loading="lazy"
              decoding="async" className={styles.pokemonArtwork} onError={() => setFailedImage(imageUrl)} />
          ) : (
            <span className={styles.artworkFallback}>Artwork unavailable</span>
          )}
          {isMega && <span className={styles.formBadge}>Mega</span>}
          {isGigantamax && <span className={cn(styles.formBadge, styles.gigantamaxBadge)}>G-Max</span>}
        </div>

        {/* Card Footer: Name & Type Pills */}
        <div className={styles.cardFooter}>
          <h3 className={styles.nameText}>{displayName}</h3>
          {pokemon.category && <p className={styles.categoryText}>{pokemon.category}</p>}

          <div className={styles.typeGroup}>
            {pokemon.types.map((type) => (
              <span
                key={type}
                className={styles.typeBadge}
                style={{
                  "--badge-color": getTypeBadgeColor(type),
                  "--badge-ink": getTypeBadgeStyle(type).color,
                } as React.CSSProperties}
              >
                {type}
              </span>
            ))}
          </div>
        </div>
      </Card>
    </article>
  );
}
