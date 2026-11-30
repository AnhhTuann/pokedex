import { useEffect, useRef } from "react";
import { Search, ChevronDown } from "lucide-react";
import { InputField } from "./common/InputField";
import styles from "../styles/components/SearchBar.module.scss";

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  typeValue: string;
  onTypeChange: (v: string) => void;
  genValue?: number | null;
  onGenChange?: (v: number | null) => void;
}

const POKEMON_TYPES = [
  "Normal",
  "Fire",
  "Water",
  "Electric",
  "Grass",
  "Ice",
  "Fighting",
  "Poison",
  "Ground",
  "Flying",
  "Psychic",
  "Bug",
  "Rock",
  "Ghost",
  "Dragon",
  "Dark",
  "Steel",
  "Fairy",
];

const GENERATIONS = [
  { value: "all", label: "All Gens" },
  { value: 1, label: "Gen 1 · Kanto" },
  { value: 2, label: "Gen 2 · Johto" },
  { value: 3, label: "Gen 3 · Hoenn" },
  { value: 4, label: "Gen 4 · Sinnoh" },
  { value: 5, label: "Gen 5 · Unova" },
  { value: 6, label: "Gen 6 · Kalos" },
  { value: 7, label: "Gen 7 · Alola" },
  { value: 8, label: "Gen 8 · Galar" },
  { value: 9, label: "Gen 9 · Paldea" },
];

export default function SearchBar({
  value,
  onChange,
  typeValue,
  onTypeChange,
  genValue,
  onGenChange,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        // Leave keyboard shortcuts to an open dialog while it has focus.
        if (document.activeElement?.closest('[role="dialog"], dialog')) return;
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  return (
    <div className={styles.container} role="search">
      <InputField
        ref={inputRef}
        className={styles.searchInput}
        type="search"
        aria-label="Search Pokémon"
        aria-keyshortcuts="Control+K Meta+K"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Name, number or keyword"
        icon={<Search size={19} aria-hidden="true" />}
      />
      <div className={styles.dropdownGroup}>
        <div className={styles.dropdownWrapper}>
          <select aria-label="Filter by Type" value={typeValue}
            onChange={(event) => onTypeChange(event.target.value)}>
            <option value="">All Types</option>
            {POKEMON_TYPES.map((type) => (
              <option key={type} value={type.toLowerCase()}>{type}</option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
        <div className={styles.dropdownWrapper}>
          <select aria-label="Filter by Generation" value={genValue ?? "all"}
            onChange={(event) => onGenChange?.(event.target.value === "all" ? null : Number(event.target.value))}>
            {GENERATIONS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
