export const typeDefs = `#graphql
  type User {
    id: Int!
    username: String!
    email: String!
    isAdmin: Boolean!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type PokemonListItem {
    id: Int!
    name: String!
    types: [String!]!
    image: String!
    shinyImage: String
    minLevel: Int
    trigger: String
    category: String
    regionalNumber: Int
    speciesId: Int
  }

  type PokemonListResponse {
    results: [PokemonListItem!]!
    totalCount: Int!
  }

  type PokemonCatalogCounts {
    speciesCount: Int!
    formCount: Int!
  }

  type RandomPokemon {
    id: Int!
    types: [String!]!
    image: String
    shinyImage: String
  }

  type Stat {
    name: String!
    value: Int!
  }

  type TypeMatchup {
    type: String!
    multiplier: Float!
  }

  type Move {
    name: String!
    type: String!
    power: Int
    accuracy: Int
    pp: Int
    generation: Int
    description: String
    effect: String
    damageClass: String
    learnMethod: String
    levelLearnedAt: Int
  }

  type VersionedLearnsetEntry {
    name: String!
    learnMethod: String!
    levelLearnedAt: Int!
    sourceOrder: Int
    enhancementLevel: Int
    versionProperties: MoveVersionProperties
  }

  type MoveVersionProperties {
    versionGroup: String!
    referenceRevision: String!
    type: String
    damageClass: String
    power: Int
    pp: Int
    accuracy: Int
    priority: Int
    effectSourceId: Int
    effectChance: Int
    categoryRule: String!
    description: String
    effect: String
    effectScope: String
  }

  type ItemVersionPrice {
    versionGroup: String!
    currency: String!
    purchasePrice: Int
    sellPrice: Int
    purchaseState: String!
    referenceRevision: String!
  }

  type TeamGameAbility {
    name: String!
    slot: Int!
    hidden: Boolean!
  }

  type TeamGameEvidence {
    pokemon: String!
    form: String!
    abilityMechanic: String!
    abilities: [TeamGameAbility!]!
    moves: [String!]!
    heldItem: String!
  }

  type SpecialMoveReference {
    sourceId: Int!
    name: String!
    classification: String!
  }

  type MoveListResponse {
    results: [Move!]!
    totalCount: Int!
  }

  type FlavorText {
    version: String!
    text: String!
  }

  type PokemonVariety {
    id: Int!
    name: String!
    types: [String!]!
    image: String!
    shinyImage: String
    isMega: Boolean!
    isAlternative: Boolean!
    speciesId: Int
  }

  type EvolutionCriterion {
    key: String!
    value: String!
    externalId: Int
  }

  type EvolutionCondition {
    sourceId: Int!
    fromId: Int!
    toId: Int!
    fromName: String!
    toName: String!
    trigger: String!
    sourceVersionGroup: String!
    criteria: [EvolutionCriterion!]!
  }

  type PokemonDetail {
    id: Int!
    canonicalId: Int
    sourcePokemonId: Int
    evolutionConditions: [EvolutionCondition!]
    name: String!
    types: [String!]!
    image: String!
    shinyImage: String
    category: String
    height: Int
    weight: Int
    stats: [Stat!]
    abilities: [String!]
    abilityAssignments: [PokemonAbilityAssignment!]
    description: String
    flavorTexts: [FlavorText!]
    gameVersions: [String!]
    evolutions: [PokemonListItem!]
    matchups: [TypeMatchup!]
    cry: String
    moves: [Move!]
    megaEvolutions: [PokemonVariety!]
    alternativeForms: [PokemonVariety!]
    locations(version: String): [String!]
    encounters(version: String): [EncounterListItem!]!
    speciesId: Int
  }

  type PokemonAbilityAssignment {
    name: String!
    slot: Int!
    hidden: Boolean!
    generation: Int
    flavorText: String
    shortEffect: String
    effect: String
  }

  type Ability {
    id: Int!
    name: String!
    generation: Int
    flavorText: String
    shortEffect: String
    effect: String
    pokemons: [PokemonListItem!]!
  }

  type AbilityListResponse {
    results: [Ability!]!
    totalCount: Int!
  }

  type Item {
    id: Int!
    name: String!
    cost: Int
    flingPower: Int
    flingEffect: String
    category: String
    pocket: String
    flavorText: String
    effect: String
    spriteUrl: String
  }

  type ItemListResponse {
    results: [Item!]!
    totalCount: Int!
  }

  type EncounterListItem {
    id: Int!
    pokemonId: Int!
    locationName: String!
    versionName: String!
    method: String
    minLevel: Int
    maxLevel: Int
    chance: Int
    region: String
    location: String
    conditions: [String!]
    sourceId: Int
    sourceAreaId: Int
    sourceSlotId: Int
    sourceSlot: Int
    referenceRevision: String
    pokemon: PokemonListItem
  }

  type Walkthrough {
    id: Int!
    gameVersion: String!
    chapterTitle: String!
    description: String
    coverImage: String
    content: String!
    order: Int!
    language: String!
  }

  type WalkthroughDlcScope {
    name: String!
    label: String!
    parentGames: [String!]!
    area: String!
  }

  type UpdateStatus {
    type: String!
    localCount: Int!
    apiCount: Int!
    hasUpdate: Boolean!
  }

  type Query {
    ping: String
    me: User
    pokemonCatalogCounts: PokemonCatalogCounts!
    randomPokemon(game: String, excludeId: Int): RandomPokemon
    pokemonList(limit: Int, offset: Int, search: String, type: String, gen: Int, ids: [Int!], region: String, game: String, maxGen: Int): PokemonListResponse
    pokemon(id: Int!): PokemonDetail
    myFavorites: [Int!]!
    myTeam: [PokemonListItem!]!
    moveVersionProperties(name: String!, version: String!): MoveVersionProperties
    itemVersionPrices(id: Int!): [ItemVersionPrice!]!
    teamGameEvidence(id: Int!, version: String!, item: String): TeamGameEvidence!
    specialMoveReferences: [SpecialMoveReference!]!
    pokemonLearnsetVersions(id: Int!): [String!]!
    pokemonLearnset(id: Int!, version: String!): [VersionedLearnsetEntry!]
    getAllMoves(gen: Int, type: String, damageClass: String, limit: Int, offset: Int, search: String): MoveListResponse!
    getAllAbilities(gen: Int, limit: Int, offset: Int, search: String): AbilityListResponse!
    getAllItems(search: String, limit: Int, offset: Int): ItemListResponse!
    getEncounterVersions: [String!]!
    getLocations(version: String!): [String!]!
    getLocationEncounters(locationName: String!, version: String!): [EncounterListItem!]!
    getWalkthroughs(gameVersion: String!, language: String!): [Walkthrough!]!
    getWalkthrough(id: Int!): Walkthrough
    walkthroughDlcScopes: [WalkthroughDlcScope!]!
    checkUpdates: [UpdateStatus!]!
  }

  type Mutation {
    register(username: String!, email: String!, password: String!): AuthPayload!
    login(username: String!, password: String!): AuthPayload!
    toggleFavorite(pokemonId: Int!): Boolean!
    saveTeam(pokemonIds: [Int!]!): Boolean!
    upsertWalkthrough(id: Int, gameVersion: String!, chapterTitle: String!, description: String, coverImage: String, content: String!, order: Int!, language: String): Walkthrough!
    deleteWalkthrough(id: Int!): Boolean!
    syncNewData(dryRun: Boolean): Boolean!
  }
`;
