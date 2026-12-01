import { Anvil, Bug, Circle, Droplet, Eye, Flame, FlaskConical, Ghost, Leaf, Moon, Mountain, MountainSnow, Origami, Snowflake, Sparkles, Swords, Wind, Zap } from 'lucide-react';

export const typeIcons: Record<string, typeof Flame> = {
  normal: Circle, fire: Flame, water: Droplet, electric: Zap, grass: Leaf, ice: Snowflake,
  fighting: Swords, poison: FlaskConical, ground: Mountain, flying: Wind, psychic: Eye, bug: Bug,
  rock: MountainSnow, ghost: Ghost, dragon: Origami, dark: Moon, steel: Anvil, fairy: Sparkles,
};
