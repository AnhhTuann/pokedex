import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import test from 'node:test';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const database = new URL(process.env.POKEDEX_TEST_DATABASE_URL ?? 'missing:', 'http://invalid');
assert.ok(['postgres:', 'postgresql:'].includes(database.protocol)
  && database.hostname === '127.0.0.1' && database.pathname === '/pokedex_security_test',
'Set POKEDEX_TEST_DATABASE_URL to an isolated loopback database named pokedex_security_test');

test('production HTTP and account authorization against isolated PostgreSQL', { timeout: 45_000 }, async (t) => {
  const db = new PrismaClient({ datasourceUrl: database.href });
  t.after(() => db.$disconnect());
  const secret = randomBytes(48).toString('hex');
  const reservation = createServer().listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const address = reservation.address();
  assert.ok(address && typeof address !== 'string');
  await new Promise<void>((resolve, reject) => reservation.close((error) => error ? reject(error) : resolve()));
  const root = `http://127.0.0.1:${address.port}`;
  const server = spawn(process.execPath, ['dist/src/index.js'], {
    env: { ...process.env, DATABASE_URL: database.href, JWT_SECRET: secret, PORT: String(address.port),
      NODE_ENV: 'production', BIND_HOST: '127.0.0.1', CORS_ORIGIN: 'https://trainer.example.invalid', TRUST_PROXY_HOPS: '0' },
    stdio: 'ignore',
  });
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) {
      const exited = once(server, 'exit');
      server.kill('SIGTERM');
      await exited;
    }
  });

  for (let attempt = 0; attempt < 80; attempt++) {
    if (await fetch(`${root}/api/ping`).then((response) => response.ok, () => false)) break;
    assert.equal(server.exitCode, null, 'Backend stopped during startup');
    await sleep(150);
  }

  const send = async (query: string, variables = {}, token?: string) => {
    const response = await fetch(`${root}/graphql`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ query, variables }),
    });
    return { response, body: await response.json() };
  };
  const success = async (query: string, variables = {}, token?: string) => {
    const { response, body } = await send(query, variables, token);
    assert.equal(response.status, 200);
    assert.equal(body.errors, undefined);
    return body.data;
  };
  const reject = async (query: string, code: string, token?: string) => {
    const { body } = await send(query, {}, token);
    assert.equal(body.errors?.[0]?.extensions?.code, code);
    assert.equal(body.errors[0].extensions.stacktrace, undefined);
  };

  const ping = await fetch(`${root}/api/ping`, { headers: { Origin: 'https://trainer.example.invalid' } });
  assert.equal(ping.status, 200);
  assert.equal(ping.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(ping.headers.get('access-control-allow-origin'), 'https://trainer.example.invalid');
  assert.equal(ping.headers.get('x-powered-by'), null);
  const ready = await fetch(`${root}/api/ready`);
  assert.equal(ready.status, 200);
  assert.equal(ready.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await ready.json(), { ready: true });
  const unlistedOrigin = await fetch(`${root}/api/ping`, { headers: { Origin: 'https://elsewhere.example.invalid' } });
  assert.equal(unlistedOrigin.headers.get('access-control-allow-origin'), null);
  await reject('{ schemaFieldThatDoesNotExist }', 'GRAPHQL_VALIDATION_FAILED');
  await reject('{ __schema { queryType { name } } }', 'GRAPHQL_VALIDATION_FAILED');
  const tooComplex = Array.from({ length: 10 }, (_, index) => `p${index}: pokemonList { totalCount }`).join(' ');
  await reject(`{ ${tooComplex} }`, 'BAD_REQUEST');
  const oversized = await fetch(`${root}/graphql`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ' '.repeat(1_100_000) });
  assert.equal(oversized.status, 413);

  const random = randomBytes(6).toString('hex');
  const region = `test-${random}`;
  const pokemonNumber = 200_000 + randomBytes(3).readUIntBE(0, 3);
  const countsQuery = '{pokemonCatalogCounts{speciesCount formCount}}';
  const beforeCounts = (await success(countsQuery)).pokemonCatalogCounts;
  const pokemon = await db.pokemon.create({ data: {
    pokedexNumber: pokemonNumber, speciesId: pokemonNumber, name: `fixture-${random}`, generation: 1,
    hp: 45, attack: 49, defense: 49, specialAttack: 65, specialDefense: 65, speed: 45, regionalDexes: [region],
    gameVersions: [region, 'red'], imageUrl: '/images/pokemon/normal/bulbasaur.webp',
    types: { connectOrCreate: { where: { name: 'grass' }, create: { name: 'grass' } } },
  } });
  await db.dexEntry.create({ data: { pokemonId: pokemon.id, regionName: region, entryNumber: 1 } });
  await db.pokemon.create({ data: {
    pokedexNumber: pokemonNumber + 1, speciesId: pokemonNumber, isDefault: false,
    name: `variant-${random}`, generation: 1, hp: 45, attack: 49, defense: 49, specialAttack: 65,
    specialDefense: 65, speed: 45, regionalDexes: [region], altFormAvailableIn: ['red', region],
    types: { connect: { name: 'grass' } },
  } });
  const list = await success('query($s:String,$r:String){pokemonList(search:$s,region:$r,game:"red",type:"grass",gen:1){results{id regionalNumber}}}',
    { s: `variant-${random}`, r: region });
  assert.deepEqual(list.pokemonList.results, [{ id: pokemonNumber + 1, regionalNumber: 1 }]);

  assert.deepEqual((await success(countsQuery)).pokemonCatalogCounts, {
    speciesCount: beforeCounts.speciesCount + 1,
    formCount: beforeCounts.formCount + 2,
  });
  const randomQuery = 'query($game:String,$exclude:Int){randomPokemon(game:$game,excludeId:$exclude){id types image shinyImage}}';
  assert.deepEqual((await success(randomQuery, { game: region, exclude: pokemonNumber + 1 })).randomPokemon, {
    id: pokemonNumber, types: ['grass'], image: '/images/pokemon/normal/bulbasaur.webp', shinyImage: null,
  });
  assert.deepEqual((await success(randomQuery, { game: region, exclude: pokemonNumber })).randomPokemon, {
    id: pokemonNumber + 1, types: ['grass'], image: null, shinyImage: null,
  });
  assert.equal((await success(randomQuery, { game: 'red', exclude: pokemonNumber })).randomPokemon.id, pokemonNumber);
  assert.equal((await success(randomQuery, { game: `missing-${region}` })).randomPokemon, null);


  await db.encounter.createMany({
    data: [
      { pokemonId: pokemonNumber, locationName: region, versionName: 'red' },
      { pokemonId: pokemonNumber, locationName: region, versionName: 'red', method: 'walk', minLevel: 2, maxLevel: 4, chance: 15 },
    ],
  });
  const encounterQuery = 'query($name:String!){getLocationEncounters(locationName:$name,version:"red"){method minLevel maxLevel chance}}';
  const encounterRows = (await success(encounterQuery, { name: region })).getLocationEncounters;
  assert.deepEqual(encounterRows.find((row: { method: string | null }) => row.method === null),
    { method: null, minLevel: null, maxLevel: null, chance: null });
  assert.deepEqual(encounterRows.find((row: { method: string | null }) => row.method === 'walk'),
    { method: 'walk', minLevel: 2, maxLevel: 4, chance: 15 });

  const password = randomBytes(20).toString('hex');
  const register = 'mutation($u:String!,$e:String!,$p:String!){register(username:$u,email:$e,password:$p){token user{id isAdmin}}}';
  const makeAccount = async (suffix: string) => {
    const username = `trainer-${random}-${suffix}`;
    const variables = { u: username, e: `${username}@example.invalid`, p: password };
    const result = (await success(register, variables)).register;
    assert.equal(result.user.isAdmin, false);
    return { ...result, username, variables };
  };
  const a = await makeAccount('a');
  const b = await makeAccount('b');
  const login = 'mutation($u:String!,$p:String!){login(username:$u,password:$p){user{id}}}';
  assert.equal((await success(login, { u: a.username, p: password })).login.user.id, a.user.id);
  const duplicate = await send(register, a.variables);
  assert.equal(duplicate.body.errors[0].extensions.code, 'BAD_USER_INPUT');
  const longPassword = await send(register, { ...a.variables, p: 'á'.repeat(37) });
  assert.equal(longPassword.body.errors[0].extensions.code, 'BAD_USER_INPUT');

  const favorite = `mutation{toggleFavorite(pokemonId:${pokemonNumber})}`;
  const team = `mutation{saveTeam(pokemonIds:[${pokemonNumber}])}`;
  const profile = '{ myFavorites myTeam { id } }';
  const expired = jwt.sign({ userId: a.user.id }, secret, { expiresIn: '-1s' });
  await reject(favorite, 'UNAUTHENTICATED');
  await reject(team, 'UNAUTHENTICATED', expired);
  await reject(profile, 'UNAUTHENTICATED');
  const results = await Promise.all([success(favorite, {}, a.token), success(favorite, {}, a.token)]);
  assert.deepEqual(results.map((result) => result.toggleFavorite).sort(), [false, true]);
  assert.equal((await success(favorite, {}, a.token)).toggleFavorite, true);
  await Promise.all([success(team, {}, a.token), success(team, {}, a.token)]);
  assert.deepEqual(await success(profile, {}, a.token), { myFavorites: [pokemonNumber], myTeam: [{ id: pokemonNumber }] });
  assert.deepEqual(await success(profile, {}, b.token), { myFavorites: [], myTeam: [] });

  const chapter = 'mutation{upsertWalkthrough(gameVersion:"red",chapterTitle:"QA",content:"<p>Isolated test</p>",order:1,language:"en"){id}}';
  await reject(chapter, 'FORBIDDEN', b.token);
  await reject('{checkUpdates{type}}', 'FORBIDDEN', b.token);
  await reject('mutation { syncNewData(dryRun:true) }', 'FORBIDDEN', b.token);
  await db.user.update({ where: { id: a.user.id }, data: { role: 'ADMIN' } });
  const saved = (await success(chapter, {}, a.token)).upsertWalkthrough;
  const exhibits = await success('{getWalkthroughs(gameVersion:"red",language:"en"){id}}');
  assert.ok(exhibits.getWalkthroughs.some((entry: { id: number }) => entry.id === saved.id));
  await reject(`mutation{deleteWalkthrough(id:${saved.id})}`, 'FORBIDDEN', b.token);
  assert.equal((await success(`mutation{deleteWalkthrough(id:${saved.id})}`, {}, a.token)).deleteWalkthrough, true);

  const { walkthroughDlcScopes } = await success('{ walkthroughDlcScopes { name parentGames } }');
  assert.deepEqual(walkthroughDlcScopes, [
    { name: 'sword-shield-isle-of-armor', parentGames: ['sword', 'shield'] },
    { name: 'sword-shield-crown-tundra', parentGames: ['sword', 'shield'] },
    { name: 'scarlet-violet-teal-mask', parentGames: ['scarlet', 'violet'] },
    { name: 'scarlet-violet-indigo-disk', parentGames: ['scarlet', 'violet'] },
    { name: 'scarlet-violet-mochi-mayhem', parentGames: ['scarlet', 'violet'] },
    { name: 'legends-za-mega-dimension', parentGames: ['legends-za'] },
  ]);
  const dlcChapter = chapter.replace('"red"', '"sword-shield-isle-of-armor"');
  await reject(dlcChapter, 'FORBIDDEN', b.token);
  await reject(chapter.replace('"red"', '"unknown-expansion"'), 'BAD_USER_INPUT', a.token);
  const dlcArticle = (await success(dlcChapter, {}, a.token)).upsertWalkthrough;
  const dlcQuery = 'query($game: String!, $lang: String!) { getWalkthroughs(gameVersion: $game, language: $lang) { id } }';
  const inScope = (game: string, lang: string) => success(dlcQuery, { game, lang });
  const containsDlc = (rows: { id: number }[]) => rows.some(row => row.id === dlcArticle.id);
  assert.ok(containsDlc((await inScope('sword-shield-isle-of-armor', 'en')).getWalkthroughs));
  assert.ok(!containsDlc((await inScope('sword-shield-isle-of-armor', 'vi')).getWalkthroughs));
  assert.ok(!containsDlc((await inScope('sword', 'en')).getWalkthroughs));
  assert.equal((await success(`mutation{deleteWalkthrough(id:${dlcArticle.id})}`, {}, a.token)).deleteWalkthrough, true);

  for (let index = 0; index < 5; index++) {
    const result = await send(login, { u: '', p: '' });
    assert.equal(result.body.errors?.[0]?.extensions?.code, 'UNAUTHENTICATED');
  }
  const limited = await send(login, { u: '', p: '' });
  assert.equal(limited.response.status, 429);
  assert.ok(limited.response.headers.get('retry-after'));
});
