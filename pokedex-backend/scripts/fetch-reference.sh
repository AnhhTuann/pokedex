#!/usr/bin/env bash
set -euo pipefail
revision=${1:?Pass a reviewed full PokéAPI commit SHA}
directory=${2:?Pass an output directory}
[[ $revision =~ ^[a-f0-9]{40}$ ]] || exit 2
mkdir -p "$directory"
stage=$(mktemp -d "$directory/.snapshot.XXXXXX")
trap 'rm -rf "$stage"' EXIT
files=(pokemon pokemon_species types abilities pokemon_abilities moves move_damage_classes items item_categories item_pockets pokemon_moves pokemon_move_methods machines pokemon_forms
  pokemon_evolution evolution_triggers genders regions pokemon_dex_numbers pokedexes encounters encounter_slots encounter_methods encounter_condition_values encounter_condition_value_map location_areas locations versions version_groups
  move_changelog move_effect_prose move_effect_changelog move_effect_changelog_prose move_flavor_text
  pokemon_abilities_past pokemon_items item_prices currencies)
for name in "${files[@]}"; do
  candidate="$stage/$name.csv"
  if ! curl --fail --silent --show-error --retry 3 --connect-timeout 10 --max-time 120     "https://raw.githubusercontent.com/PokeAPI/pokeapi/$revision/data/v2/csv/$name.csv" -o "$candidate"; then
    exit 1
  fi
done
rm -f "$directory/revision"
for name in "${files[@]}"; do
  mv "$stage/$name.csv" "$directory/$name.csv"
done
printf '%s\n' "$revision" > "$directory/revision"
