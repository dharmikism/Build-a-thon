// ================================================================
// GAMES CONFIGURATION
// Add your games here! Easy to extend with more games
// ================================================================

const games = [
  {
    id: 'memory-battle',
    name: 'Memory Battle',
    description: 'Multiplayer counting game where players remember rules created during the game. Count 1 to N, create rules at max number, last player wins!',
    icon: '🧠',
    players: '3-10 players',
    url: 'memory-battle-game/public/index.html'
  },
  {
    id: 'memory-game-2',
    name: 'Memory Game 2',
    description: 'Single device multiplayer memory game. Perfect for 2-4 players on one device. Test your memory and reflexes!',
    icon: '🎮',
    players: '2-4 players',
    url: 'game2.html'
  },
  {
    id: 'game-3',
    name: 'Game 3',
    description: 'Multiplayer memory game where players flip cards to find matching pairs. Use your own photos to create the card deck. Remember card positions, match pairs, and score points. Player with the most matches wins!',
    icon: '🎯',
    players: '1-4 players',
    url: 'files/game3.html'
  }
  // ← ADD MORE GAMES HERE
];

// ================================================================
// RENDER GAMES ON HUB
// ================================================================

function renderGames() {
  const gamesGrid = document.querySelector('.games-grid');
  
  games.forEach(game => {
    const card = document.createElement('div');
    card.className = 'game-card';
    card.innerHTML = `
      <div class="game-icon">${game.icon}</div>
      <h2>${game.name}</h2>
      <p class="game-description">${game.description}</p>
      <p class="game-players">${game.players}</p>
      <button class="play-btn" onclick="loadGame('${game.id}', '${game.url}')">Play Now</button>
    `;
    gamesGrid.appendChild(card);
  });
}

// ================================================================
// LOAD SELECTED GAME
// ================================================================

function loadGame(gameId, gameUrl) {
  console.log('Loading game:', gameId, 'from:', gameUrl);
  
  if (gameId === 'memory-battle' || gameId === 'memory-game-2' || gameId === 'game-3') {
    window.open(gameUrl, '_blank');
    return;
  }
  
  const gameContainer = document.getElementById('gameContainer');
  const hubScreen = document.getElementById('hubScreen');
  
  // Hide hub, show game container
  hubScreen.classList.remove('active');
  gameContainer.classList.add('active');
  
  // Load the game HTML
  fetch(gameUrl)
    .then(response => response.text())
    .then(html => {
      // Extract body content (without the full page structure)
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      // Copy the game content into container
      gameContainer.innerHTML = doc.body.innerHTML;
      
      // Re-run scripts from the loaded page
      const scripts = doc.querySelectorAll('script');
      scripts.forEach(script => {
        const newScript = document.createElement('script');
        newScript.textContent = script.textContent;
        newScript.src = script.src;
        document.body.appendChild(newScript);
      });
      
      // Copy styles
      const styles = doc.querySelectorAll('style, link[rel="stylesheet"]');
      styles.forEach(style => {
        const newStyle = style.cloneNode(true);
        document.head.appendChild(newStyle);
      });
    })
    .catch(error => {
      console.error('Error loading game:', error);
      gameContainer.innerHTML = `
        <div style="padding: 40px; text-align: center;">
          <h2>Error Loading Game</h2>
          <p>The game file could not be loaded.</p>
          <button onclick="backToHub()" style="padding: 10px 20px; margin-top: 20px; cursor: pointer;">Back to Hub</button>
        </div>
      `;
    });
}

// ================================================================
// BACK TO HUB
// ================================================================

function backToHub() {
  location.reload(); // Reload to reset everything
}

// Add back button functionality
window.addEventListener('load', () => {
  // Check if there's a back to hub button in loaded game
  // Games should have: <button onclick="backToHub()">Back</button>
});

// ================================================================
// INITIALIZE HUB
// ================================================================

document.addEventListener('DOMContentLoaded', () => {
  renderGames();
});