/* ================================================================
   MEMORY CHALLENGE — script.js
   Handles: Camera capture → card generation → game logic → win
================================================================ */


/* ──────────────────────────────────────────────
   SECTION 1: GET REFERENCES TO HTML ELEMENTS
   We grab all the elements we need to interact
   with and store them in variables.
────────────────────────────────────────────── */

// --- Capture Screen elements ---
const captureScreen      = document.getElementById('capture-screen');
const gameScreen         = document.getElementById('game-screen');
const cameraFeed         = document.getElementById('camera-feed');       // <video>
const snapshotCanvas     = document.getElementById('snapshot-canvas');   // hidden <canvas>
const snapBtn            = document.getElementById('snap-btn');
const startGameBtn       = document.getElementById('start-game-btn');
const photoCountEl       = document.getElementById('photo-count');
const thumbnailStrip     = document.getElementById('thumbnail-strip');
const captureInstructions = document.getElementById('capture-instructions');

const playerSelectScreen = document.getElementById("player-select-screen");
const playerButtons = document.querySelectorAll(".player-option");
const turnIndicator = document.getElementById("turn-indicator");
const scoreboard = document.getElementById("scoreboard");

// --- Game Screen elements ---
const cardGrid           = document.getElementById('card-grid');
const moveCounterEl      = document.getElementById('move-counter');
const timerDisplayEl     = document.getElementById('timer-display');
const restartBtn         = document.getElementById('restart-btn');

// --- Win Overlay elements ---
const winOverlay         = document.getElementById('win-overlay');
const finalMovesEl       = document.getElementById('final-moves');
const finalTimeEl        = document.getElementById('final-time');
const playAgainBtn       = document.getElementById('play-again-btn');


/* ──────────────────────────────────────────────
   SECTION 2: GAME STATE VARIABLES
   These variables track what's happening in the
   game at any moment.
────────────────────────────────────────────── */

let capturedPhotos  = [];   // Array of base64 image strings taken by the camera
let cards           = [];   // The full array of card objects (each photo appears twice)
let flippedCards    = [];   // The 1 or 2 cards the player has currently flipped
let matchedCount    = 0;    // How many pairs have been matched
let moves           = 0;    // Total moves made
let isLocked        = false; // Prevents clicking more cards while checking a pair
let timerInterval   = null;  // Holds the setInterval ID so we can stop it
let secondsElapsed  = 0;  
let numPlayers = 1;
let currentPlayer = 0;
let playerScores = [];  // Total seconds since game started


/* ──────────────────────────────────────────────
   SECTION 3: CAMERA SETUP
   Ask the browser to access the device camera
   and stream it into the <video> element.
────────────────────────────────────────────── */

async function startCamera() {
  try {
    // Ask for camera permission and get a media stream
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user' }, // 'user' = front camera, 'environment' = back camera
      audio: false
    });

    // Feed the stream into the <video> element
    cameraFeed.srcObject = stream;

    // Once the camera is ready, enable the snap button
    cameraFeed.addEventListener('loadedmetadata', () => {
      snapBtn.disabled = false;
    });

  } catch (error) {
    // If the user denies camera access or there's no camera
    console.error('Camera error:', error);
    captureInstructions.innerHTML =
      '⚠️ Camera access denied or unavailable.<br>Please allow camera permissions and refresh the page.';
    captureInstructions.style.color = '#c0392b';
  }
}

// Start the camera as soon as the page loads
startCamera();


/* ──────────────────────────────────────────────
   SECTION 4: TAKING A PHOTO (SNAP)
   When the user clicks "Capture Photo":
   1. Draw the current video frame onto a canvas
   2. Convert it to a base64 image (data URL)
   3. Add it to our capturedPhotos array
   4. Show a thumbnail
────────────────────────────────────────────── */

snapBtn.addEventListener('click', () => {
  // Don't allow more than 6 photos
  if (capturedPhotos.length >= 6) return;

  // Match the canvas size to the video feed
  snapshotCanvas.width  = cameraFeed.videoWidth;
  snapshotCanvas.height = cameraFeed.videoHeight;

  // Draw the current video frame onto the hidden canvas
  const ctx = snapshotCanvas.getContext('2d');
  ctx.drawImage(cameraFeed, 0, 0);

  // Convert the canvas image to a base64 JPEG string
  // Quality 0.88 = good quality without being too large
  const photoDataURL = snapshotCanvas.toDataURL('image/jpeg', 0.88);

  // Store the photo
  capturedPhotos.push(photoDataURL);

  // Update the counter display
  photoCountEl.textContent = capturedPhotos.length;

  // Add a thumbnail image to the strip
  const thumb = document.createElement('img');
  thumb.src = photoDataURL;
  thumb.alt = `Photo ${capturedPhotos.length}`;
  thumbnailStrip.appendChild(thumb);

  // Update the instructions and button states
  updateCaptureUI();
});


/* ──────────────────────────────────────────────
   SECTION 5: UPDATE CAPTURE SCREEN UI
   Called after every photo is taken to update
   instructions and enable/disable buttons.
────────────────────────────────────────────── */

function updateCaptureUI() {
  const count = capturedPhotos.length;

  if (count < 4) {
    // Not enough photos yet
    captureInstructions.innerHTML =
      `Take <strong>${4 - count} more photo${4 - count > 1 ? 's' : ''}</strong> to unlock the game.`;
    startGameBtn.disabled = true;

  } else if (count < 6) {
    // Enough to start, but can take more
    captureInstructions.innerHTML =
      `Ready to play! Or take <strong>${6 - count} more photo${6 - count > 1 ? 's' : ''}</strong> for a bigger deck.`;
    startGameBtn.disabled = false;

  } else {
    // Maximum reached
    captureInstructions.innerHTML =
      `<strong>6 photos captured!</strong> Your deck is ready.`;
    startGameBtn.disabled = false;
    snapBtn.disabled = true; // Can't take more than 6
  }
}


/* ──────────────────────────────────────────────
   SECTION 6: START THE GAME
   When "Start Game" is clicked:
   1. Stop the camera stream
   2. Create card pairs from photos
   3. Shuffle the cards
   4. Render them in the grid
   5. Start the timer
────────────────────────────────────────────── */

startGameBtn.addEventListener('click', () => {
  // Stop the camera to free up device resources
 // const stream = cameraFeed.srcObject;
 // if (stream) stream.getTracks().forEach(track => track.stop());

  // Transition to the game screen
 // captureScreen.classList.remove('active');
  //gameScreen.classList.add('active');

  // Build and launch the game
  //buildAndStartGame();
   const stream = cameraFeed.srcObject;
  if (stream) stream.getTracks().forEach(track => track.stop());

  captureScreen.classList.remove("active");
  playerSelectScreen.classList.add("active");
});


function buildAndStartGame() {
  // Reset all game state variables
  flippedCards   = [];
  matchedCount   = 0;
  moves          = 0;
  isLocked       = false;
  secondsElapsed = 0;

  // Reset the display counters
  moveCounterEl.textContent  = '0';
  timerDisplayEl.textContent = '00:00';

  // Clear any old cards from the grid
  cardGrid.innerHTML = '';

  // Clear any old timer
  clearInterval(timerInterval);

  // STEP A: Create two card objects for each photo (the pairs)
  cards = [];
  capturedPhotos.forEach((photoSrc, index) => {
    // Each card gets a unique id and a pairId to know which cards match
    cards.push({ id: index * 2,     pairId: index, src: photoSrc });
    cards.push({ id: index * 2 + 1, pairId: index, src: photoSrc });
  });

  // STEP B: Shuffle the cards randomly using Fisher-Yates shuffle
  shuffleArray(cards);

  // STEP C: Render each card into the DOM
  cards.forEach((card, position) => {
    const cardEl = createCardElement(card, position);
    cardGrid.appendChild(cardEl);
  });

  // STEP D: Start the timer (counts up every second)
  timerInterval = setInterval(() => {
    secondsElapsed++;
    timerDisplayEl.textContent = formatTime(secondsElapsed);
  }, 1000);
}


/* ──────────────────────────────────────────────
   SECTION 7: SHUFFLE FUNCTION
   Fisher-Yates shuffle: randomly reorders an array.
   This ensures a different card layout each time.
────────────────────────────────────────────── */

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    // Pick a random index from 0 to i
    const j = Math.floor(Math.random() * (i + 1));
    // Swap elements at i and j
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}


/* ──────────────────────────────────────────────
   SECTION 8: CREATE A CARD ELEMENT
   Builds the HTML for a single card with its
   front (photo) and back (?) faces.
────────────────────────────────────────────── */

function createCardElement(cardData, position) {
  // Outer container — provides 3D perspective
  const card = document.createElement('div');
  card.classList.add('card');
  card.dataset.pairId = cardData.pairId; // used to check for a match
  card.dataset.id     = cardData.id;

  // Stagger the entrance animation delay by position
  card.style.animationDelay = `${position * 0.05}s`;

  // Inner div that actually rotates
  const inner = document.createElement('div');
  inner.classList.add('card-inner');

  // ── Front face (photo) ──
  const front = document.createElement('div');
  front.classList.add('card-face', 'card-front');
  const img = document.createElement('img');
  img.src = cardData.src;
  img.alt = 'Memory card';
  front.appendChild(img);

  // ── Back face (the hidden side with "?") ──
  const back = document.createElement('div');
  back.classList.add('card-face', 'card-back');

  // Assemble
  inner.appendChild(front);
  inner.appendChild(back);
  card.appendChild(inner);

  // Add click listener
  card.addEventListener('click', () => handleCardClick(card));

  return card;
}


/* ──────────────────────────────────────────────
   SECTION 9: HANDLE CARD CLICK
   Core game logic:
   - Flip the clicked card
   - If it's the second card, check for a match
────────────────────────────────────────────── */

function handleCardClick(card) {
  // Ignore clicks if:
  // 1. The board is locked (checking a pair)
  // 2. This card is already flipped
  // 3. This card is already matched
  if (isLocked)                           return;
  if (card.classList.contains('flipped')) return;
  if (card.classList.contains('matched')) return;

  // Flip the card
  card.classList.add('flipped');
  flippedCards.push(card);

  // If this is the second card flipped
  if (flippedCards.length === 2) {
    // Increment move counter
    moves++;
    moveCounterEl.textContent = moves;

    // Briefly scale the move counter for visual feedback
    bumpElement(moveCounterEl);

    // Lock the board so no more cards can be clicked while we check
    isLocked = true;

    // Check if the two flipped cards are a matching pair
    checkForMatch();
  }
}


/* ──────────────────────────────────────────────
   SECTION 10: CHECK FOR A MATCH
   Compare the pairId of the two flipped cards.
────────────────────────────────────────────── */

function checkForMatch() {
  const [card1, card2] = flippedCards;
  const isMatch = card1.dataset.pairId === card2.dataset.pairId;

  if (isMatch) {
    // ✅ It's a match!
    handleMatch(card1, card2);
  } else {
    // ❌ Not a match — flip them back after a short delay
    handleMismatch(card1, card2);
  }
}


/* ──────────────────────────────────────────────
   SECTION 11: HANDLE A MATCH
────────────────────────────────────────────── */

function handleMatch(card1, card2) {
  // Mark both cards as permanently matched
  card1.classList.add('matched');
  card2.classList.add('matched');

  // Reset the flipped cards array
  flippedCards = [];

  // Unlock the board
  isLocked = false;

  // Increase matched count
  matchedCount++;

  // Check if all pairs have been matched (WIN condition)
  if (matchedCount === capturedPhotos.length) {
    // Small delay before showing win screen so last match animation plays
    setTimeout(showWinScreen, 600);
  }
  playerScores[currentPlayer]++;

const scoreEl = document.getElementById(`score-${currentPlayer}`);
if(scoreEl){
  scoreEl.innerText = playerScores[currentPlayer];
}
}


/* ──────────────────────────────────────────────
   SECTION 12: HANDLE A MISMATCH
────────────────────────────────────────────── */

function handleMismatch(card1, card2) {

  card1.classList.add('funny-miss');
  card2.classList.add('funny-miss');

  setTimeout(() => {

    card1.classList.remove('flipped', 'funny-miss');
    card2.classList.remove('flipped', 'funny-miss');

    flippedCards = [];
    isLocked = false;

    // switch player
    currentPlayer = (currentPlayer + 1) % numPlayers;
    updateTurnIndicator();

  }, 1000);
}


/* ──────────────────────────────────────────────
   SECTION 13: SHOW WIN SCREEN
────────────────────────────────────────────── */

//function showWinScreen() {
  // Stop the timer
  clearInterval(timerInterval);

  // Populate the final stats in the popup
 // finalMovesEl.textContent = moves;
  //finalTimeEl.textContent  = formatTime(secondsElapsed);

  // Show the overlay
 // winOverlay.classList.remove('hidden');
//}
function showWinScreen() {

  clearInterval(timerInterval);

  finalMovesEl.textContent = moves;
  finalTimeEl.textContent  = formatTime(secondsElapsed);

  const winTitle = document.getElementById("win-title");

  // If single player
  if(numPlayers === 1){
    winTitle.innerHTML = "Perfect<br/>Memory.";
  }
  else{
    const maxScore = Math.max(...playerScores);
    const winners = [];

    playerScores.forEach((score, i) => {
      if(score === maxScore){
        winners.push(i + 1);
      }
    });

    if(winners.length === 1){
      winTitle.innerHTML = `Player ${winners[0]} Wins 🏆`;
    }
    else{
      winTitle.innerHTML = `It's a Tie 🤝<br>Players ${winners.join(" & ")}`;
    }
  }

  winOverlay.classList.remove('hidden');
}

/* ──────────────────────────────────────────────
   SECTION 14: RESTART GAME
   Two ways to restart:
   (a) Restart button in the header → play again
       with the same photos (no camera again)
   (b) Play Again in win popup → same behaviour
────────────────────────────────────────────── */

restartBtn.addEventListener('click', () => {
  winOverlay.classList.add('hidden');
  buildAndStartGame();
});

playAgainBtn.addEventListener('click', () => {
  winOverlay.classList.add('hidden');
  buildAndStartGame(); // Reshuffles the same photos
});


/* ──────────────────────────────────────────────
   SECTION 15: HELPER FUNCTIONS
────────────────────────────────────────────── */

/**
 * formatTime(seconds)
 * Converts a number of seconds into "MM:SS" string.
 * Example: 75 → "01:15"
 */
function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  // padStart(2, '0') ensures single digits get a leading zero: "5" → "05"
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}


/**
 * bumpElement(el)
 * Briefly adds a CSS class to trigger a scale animation,
 * then removes it so it can be triggered again next time.
 */
function bumpElement(el) {
  el.classList.remove('bump'); // Remove first in case it's already there
  // Force a reflow so the browser registers the removal before re-adding
  void el.offsetWidth;
  el.classList.add('bump');
  // Remove after the animation finishes (200ms)
  setTimeout(() => el.classList.remove('bump'), 200);
}
// PLAYER SELECTION
playerButtons.forEach(btn => {

  btn.addEventListener("click", () => {

    numPlayers = parseInt(btn.dataset.players);
    playerScores = new Array(numPlayers).fill(0);
    currentPlayer = 0;

    playerSelectScreen.classList.remove("active");
    gameScreen.classList.add("active");

    buildScoreboard();
    updateTurnIndicator();
    buildAndStartGame();

  });

});
function buildScoreboard() {

  scoreboard.innerHTML = "";

  const pastel = [
    "#FFD6E0",
    "#D6F0FF",
    "#E6FFD6",
    "#FFF0D6"
  ];

  for (let i = 0; i < numPlayers; i++) {

    const card = document.createElement("div");
    card.classList.add("score-card");
    card.style.background = pastel[i];

    card.innerHTML = `
      Player ${i+1}
      <span id="score-${i}">0</span>
    `;

    if(i === currentPlayer){
  card.classList.add("active");
}

scoreboard.appendChild(card);
  }
}

function updateTurnIndicator(){

  turnIndicator.innerText = `🎮 Player ${currentPlayer+1}'s Turn`;

  document.querySelectorAll(".score-card").forEach((card, i) => {
    card.classList.toggle("active", i === currentPlayer);
  });

}
