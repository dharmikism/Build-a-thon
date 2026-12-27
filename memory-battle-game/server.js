const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

// Serve static files from public directory
app.use(express.static(path.join(__dirname, './public')));

// Game state
const rooms = {};
const SEQUENCE_LENGTH = 10;

// Helper function to generate room code
function generateRoomCode() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

// Helper function to initialize a sequence
function initializeSequence() {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
}

// Helper function to apply a rule to the current sequence
function applyRule(sequence, rule) {
  const newSeq = [...sequence];
  
  if (rule.type === 'replace') {
    newSeq[rule.position - 1] = rule.value;
  } else if (rule.type === 'swap') {
    const temp = newSeq[rule.pos1 - 1];
    newSeq[rule.pos1 - 1] = newSeq[rule.pos2 - 1];
    newSeq[rule.pos2 - 1] = temp;
  } else if (rule.type === 'reverse') {
    newSeq.reverse();
  }
  
  return newSeq;
}

// Helper function to rebuild the current sequence from all rules
function rebuildSequence(rules) {
  let sequence = initializeSequence();
  for (const rule of rules) {
    sequence = applyRule(sequence, rule);
  }
  return sequence;
}

// Helper function to format sequence for display
function formatSequenceForDisplay(sequence) {
  return sequence.map(item => {
    if (typeof item === 'string') {
      return item;
    }
    return item.toString();
  }).join(' ');
}

// Helper function to validate a player's input
function validatePlayerInput(inputValue, expectedValue) {
  const inputStr = inputValue.toString().toLowerCase().trim();
  const expectedStr = expectedValue.toString().toLowerCase().trim();
  return inputStr === expectedStr;
}

// Helper function to move to next active player
function moveToNextActivePlayer(room, roomCode) {
  let nextIndex = room.currentTurnIndex + 1;
  
  while (nextIndex < room.players.length && !room.players[nextIndex].active) {
    nextIndex++;
  }
  
  if (nextIndex >= room.players.length) {
    nextIndex = 0;
    while (nextIndex <= room.currentTurnIndex && !room.players[nextIndex].active) {
      nextIndex++;
    }
  }
  
  room.currentTurnIndex = nextIndex;
  
  io.to(roomCode).emit('updateTurn', {
    currentPlayerName: room.players[room.currentTurnIndex].name,
    currentNumber: room.currentNumber,
    players: room.players.map(p => ({ name: p.name, active: p.active }))
  });
}

// Socket.io events
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Create a new room
  socket.on('createRoom', (data) => {
    const roomCode = generateRoomCode();
    const playerName = data.name;

    rooms[roomCode] = {
      code: roomCode,
      players: [{ id: socket.id, name: playerName, active: true }],
      hostId: socket.id,
      gameStarted: false,
      currentTurnIndex: 0,
      currentNumber: 1,
      rules: [],
      sequence: initializeSequence(),
      round: 1
    };

    socket.join(roomCode);
    socket.emit('roomCreated', { roomCode, playerName });
    io.to(roomCode).emit('playerListUpdated', {
      players: rooms[roomCode].players.map(p => ({ name: p.name, active: p.active }))
    });
  });

  // Join an existing room
  socket.on('joinRoom', (data) => {
    const { roomCode, name } = data;

    if (!rooms[roomCode]) {
      socket.emit('error', 'Room not found');
      return;
    }

    if (rooms[roomCode].gameStarted) {
      socket.emit('error', 'Game has already started');
      return;
    }

    const room = rooms[roomCode];
    room.players.push({ id: socket.id, name, active: true });
    socket.join(roomCode);

    socket.emit('roomJoined', {
      roomCode,
      players: room.players.map(p => ({ name: p.name, active: p.active }))
    });

    io.to(roomCode).emit('playerListUpdated', {
      players: room.players.map(p => ({ name: p.name, active: p.active }))
    });
  });

  // Start the game
  socket.on('startGame', (data) => {
    const { roomCode } = data;
    const room = rooms[roomCode];

    if (!room) {
      socket.emit('error', 'Room not found');
      return;
    }

    if (room.players.length < 3) {
      socket.emit('error', 'Need at least 3 players to start');
      return;
    }

    room.gameStarted = true;
    room.currentTurnIndex = 0;
    room.currentNumber = 1;

    io.to(roomCode).emit('gameStarted', {
      players: room.players.map(p => ({ name: p.name, active: p.active })),
      currentPlayerName: room.players[0].name,
      currentNumber: 1
    });
  });

  // Player makes a move
  socket.on('playerMove', (data) => {
    const { roomCode, inputValue } = data;
    const room = rooms[roomCode];

    if (!room || !room.gameStarted) {
      socket.emit('error', 'Game not in progress');
      return;
    }

    const currentPlayer = room.players[room.currentTurnIndex];
    if (currentPlayer.id !== socket.id) {
      socket.emit('error', 'Not your turn');
      return;
    }

    if (!currentPlayer.active) {
      socket.emit('error', 'You are no longer in the game');
      return;
    }

    if (room.currentNumber > SEQUENCE_LENGTH) {
      socket.emit('error', 'Create a rule first');
      return;
    }

    if (inputValue === undefined || inputValue === null) {
      socket.emit('error', 'Enter an answer');
      return;
    }

    // Rebuild the current sequence from rules
    const sequence = rebuildSequence(room.rules);
    const expectedValue = sequence[room.currentNumber - 1];

    // Validate input
    if (!validatePlayerInput(inputValue, expectedValue)) {
      // Player loses - show what they should have said
      const eliminatedPlayer = currentPlayer.name;
      currentPlayer.active = false;
      
      io.to(roomCode).emit('playerEliminated', {
        eliminatedPlayer: eliminatedPlayer,
        wrongAnswer: inputValue,
        correctAnswer: expectedValue,
        position: room.currentNumber,
        players: room.players.map(p => ({ name: p.name, active: p.active }))
      });

      // Check if only one player left
      const activePlayers = room.players.filter(p => p.active);
      if (activePlayers.length === 1) {
        io.to(roomCode).emit('gameOver', {
          winner: activePlayers[0].name
        });
        room.gameStarted = false;
        return;
      }

      // ✅ START NEW ROUND - Reset to 1
      room.currentNumber = 1;
      room.round++;

      // Move to next active player
      moveToNextActivePlayer(room, roomCode);
      return;
    }

    // Valid move
    room.currentNumber++;

    if (room.currentNumber <= SEQUENCE_LENGTH) {
      // Continue the sequence
      moveToNextActivePlayer(room, roomCode);
    } else {
      // Reached 10, next player creates a rule
      moveToNextActivePlayer(room, roomCode);
      io.to(roomCode).emit('ruleCreationTurn', {
        playerName: room.players[room.currentTurnIndex].name
      });
    }
  });

  // Player adds a rule
  socket.on('addRule', (data) => {
    const { roomCode, ruleData } = data;
    const room = rooms[roomCode];

    if (!room || !room.gameStarted) {
      socket.emit('error', 'Game not in progress');
      return;
    }

    const currentPlayer = room.players[room.currentTurnIndex];
    if (currentPlayer.id !== socket.id) {
      socket.emit('error', 'Not your turn');
      return;
    }

    if (room.currentNumber <= SEQUENCE_LENGTH) {
      socket.emit('error', 'Finish counting first');
      return;
    }

    // Add the rule
    room.rules.push(ruleData);

    // Reset for next round
    room.currentNumber = 1;
    room.round++;

    // Rebuild sequence with new rules
    const updatedSequence = rebuildSequence(room.rules);

    // Move to next active player
    moveToNextActivePlayer(room, roomCode);

    // Notify all players
    console.log('Broadcasting ruleAdded to room:', roomCode, 'Players count:', room.players.length);
    io.to(roomCode).emit('ruleAdded', {
      rule: ruleData,
      playerName: currentPlayer.name,
      rules: room.rules,
      currentPlayerName: room.players[room.currentTurnIndex].name,
      currentNumber: 1,
      round: room.round,
      players: room.players.map(p => ({ name: p.name, active: p.active })),
      displaySequence: formatSequenceForDisplay(updatedSequence)
    });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    // Find and remove player from room
    for (const roomCode in rooms) {
      const room = rooms[roomCode];
      const playerIndex = room.players.findIndex(p => p.id === socket.id);
      
      if (playerIndex !== -1) {
        const disconnectedPlayer = room.players[playerIndex];
        
        if (room.gameStarted) {
          // Mark as inactive but keep in game for viewing
          disconnectedPlayer.active = false;
          
          // Check if only one active player left
          const activePlayers = room.players.filter(p => p.active);
          if (activePlayers.length === 1) {
            io.to(roomCode).emit('gameOver', {
              winner: activePlayers[0].name,
              reason: 'Other players disconnected'
            });
            room.gameStarted = false;
          } else if (playerIndex === room.currentTurnIndex) {
            // Pass the turn on so the game does not wait for someone who left
            moveToNextActivePlayer(room, roomCode);
            if (room.currentNumber > SEQUENCE_LENGTH) {
              io.to(roomCode).emit('ruleCreationTurn', {
                playerName: room.players[room.currentTurnIndex].name
              });
            }
          }
        } else {
          // Remove from player list if game hasn't started
          room.players.splice(playerIndex, 1);
          
          if (room.players.length === 0) {
            delete rooms[roomCode];
          } else {
            io.to(roomCode).emit('playerListUpdated', {
              players: room.players.map(p => ({ name: p.name, active: p.active }))
            });
          }
        }
      }
    }
  });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n🎮 Memory Battle Server Running!`);
  console.log(`📍 Open: http://localhost:${PORT}`);
  console.log(`\nReady for players to join...\n`);
});