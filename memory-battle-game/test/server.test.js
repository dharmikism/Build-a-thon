const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { io } = require('socket.io-client');

const PORT = 4173;
const URL = `http://localhost:${PORT}`;
let server;
let sockets = [];

before(async () => {
  server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'ignore']
  });
  await new Promise((resolve, reject) => {
    server.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('Running')) resolve();
    });
    server.once('exit', () => reject(new Error('server exited before it was ready')));
  });
});

after(() => server.kill());

afterEach(() => {
  sockets.forEach((socket) => socket.close());
  sockets = [];
});

// Resolve with the next `event`, or fail if it does not arrive in time.
function next(socket, event, ms = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out waiting for "${event}"`)), ms);
    socket.once(event, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

async function connect() {
  const socket = io(URL, { reconnection: false, transports: ['websocket'] });
  sockets.push(socket);
  await next(socket, 'connect');
  return socket;
}

// Start a game and return the players in turn order.
async function startGame(names = ['Asha', 'Ben', 'Chitra']) {
  const players = [];
  const host = await connect();
  const created = next(host, 'roomCreated');
  host.emit('createRoom', { name: names[0] });
  const { roomCode } = await created;
  players.push(host);

  for (const name of names.slice(1)) {
    const socket = await connect();
    const joined = next(socket, 'roomJoined');
    socket.emit('joinRoom', { roomCode, name });
    await joined;
    players.push(socket);
  }

  const started = next(host, 'gameStarted');
  host.emit('startGame', { roomCode });
  await started;
  return { roomCode, players };
}

// Count from 1 to 10 correctly. Returns the index of the player who must add a rule.
async function countToTen({ roomCode, players }) {
  for (let n = 1; n <= 10; n++) {
    // Wait for every player, so no test starts with an old event still on its way
    const event = n === 10 ? 'ruleCreationTurn' : 'updateTurn';
    const turn = Promise.all(players.map((player) => next(player, event)));
    players[(n - 1) % players.length].emit('playerMove', { roomCode, inputValue: String(n) });
    await turn;
  }
  return 10 % players.length;
}

test('counting to ten asks the next player for a rule, and the rule changes the sequence', async () => {
  const game = await startGame();
  const ruleMaker = await countToTen(game);
  const added = next(game.players[0], 'ruleAdded');
  game.players[ruleMaker].emit('addRule', {
    roomCode: game.roomCode,
    ruleData: { type: 'replace', position: 3, value: 'Boom', description: 'Position 3 is Boom' }
  });
  const { displaySequence } = await added;
  assert.equal(displaySequence, '1 2 Boom 4 5 6 7 8 9 10');
});

test('a wrong answer eliminates the player', async () => {
  const { roomCode, players } = await startGame();
  const eliminated = next(players[1], 'playerEliminated');
  players[0].emit('playerMove', { roomCode, inputValue: '7' });
  const result = await eliminated;
  assert.equal(result.eliminatedPlayer, 'Asha');
  assert.equal(result.correctAnswer, 1);
});

test('a move sent while a rule is being created is rejected and the server stays up', async () => {
  const game = await startGame();
  const ruleMaker = await countToTen(game);
  const error = next(game.players[ruleMaker], 'error');
  game.players[ruleMaker].emit('playerMove', { roomCode: game.roomCode, inputValue: '1' });
  assert.equal(await error, 'Create a rule first');
  assert.equal(server.exitCode, null);
});

test('a move without a value is rejected and the server stays up', async () => {
  const { roomCode, players } = await startGame();
  const error = next(players[0], 'error');
  players[0].emit('playerMove', { roomCode });
  assert.equal(await error, 'Enter an answer');
  assert.equal(server.exitCode, null);
});

test('a rule cannot be added before the count reaches ten', async () => {
  const { roomCode, players } = await startGame();
  const error = next(players[0], 'error');
  players[0].emit('addRule', { roomCode, ruleData: { type: 'reverse', description: 'Reverse' } });
  assert.equal(await error, 'Finish counting first');
});

test('the turn moves on when the current player disconnects', async () => {
  const { players } = await startGame();
  const turn = next(players[1], 'updateTurn');
  players[0].close();
  assert.equal((await turn).currentPlayerName, 'Ben');
});

test('rule creation passes on when the rule maker disconnects', async () => {
  const game = await startGame();
  const ruleMaker = await countToTen(game);
  const watcher = game.players[(ruleMaker + 1) % 3];
  const turn = next(watcher, 'ruleCreationTurn');
  game.players[ruleMaker].close();
  assert.equal((await turn).playerName, 'Chitra');
});
