# Memory Battle - Multiplayer Memory Rule Game 🎮

> 🏆 **3rd place** at the Sreenidhi University (SUH) Build-A-Thon, Founder's Day 2026

A real-time multiplayer web game where players count 1→10, create rules that modify the sequence, and test their memory. Last player standing wins!

## 🎯 Game Overview

### How It Works
1. **Counting Phase**: Players take turns saying numbers 1-10 in sequence
2. **Rule Creation**: When someone reaches 10, the next player creates a rule
3. **Rule Types**:
   - 🔤 **Replace Position**: Change a number to a word (e.g., 5 → "Boom")
   - 🔄 **Swap Positions**: Swap two numbers in the sequence
   - ↩️ **Reverse**: Flip the entire sequence backwards
4. **Memory Challenge**: Rules stack! Players must remember all active rules
5. **Elimination**: Wrong answer → you're out (but can watch)
6. **Victory**: Last player standing wins!

### Example Game
```
Initial sequence: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

After Rule 1 (Position 3 → "Dharmik"):
[1, 2, Dharmik, 4, 5, 6, 7, 8, 9, 10]

After Rule 2 (Swap positions 3 and 4):
[1, 2, 4, Dharmik, 5, 6, 7, 8, 9, 10]

After Rule 3 (Position 6 → "Boom"):
[1, 2, 4, Dharmik, 5, Boom, 7, 8, 9, 10]
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm

### Installation

1. **Create project directory**
```bash
mkdir memory-battle-game
cd memory-battle-game
```

2. **Install dependencies**
```bash
npm install
```

3. **Start the server**
```bash
npm start
```

The server will run on `http://localhost:3000`

4. **Open in browser**
Navigate to `http://localhost:3000` and start playing!

### Play with Others
1. **Host** clicks "Create Room" → shares the room code
2. **Players** click "Join Room" → enter code and their name
3. **Host** clicks "Start Game" (needs 3+ players)
4. **Play** → take turns, create rules, eliminate others
5. **Winner** → last player standing!

## 📁 Project Structure

```
memory-battle-game/
├── server.js              # Express + Socket.io backend
├── package.json           # Dependencies
├── public/
│   ├── index.html        # HTML structure
│   ├── style.css         # Bold cyberpunk styling
│   └── script.js         # Game logic & Socket events
└── README.md             # This file
```

## 🎨 Design Features

- **Bold Cyberpunk Aesthetic**: Neon greens (#00ff88), electric blues, dark backgrounds
- **Responsive**: Works on desktop, tablet, and mobile
- **Real-time Multiplayer**: Socket.io for instant updates
- **Visual Feedback**: Animations, popups, and status indicators

## 🕹️ Game Features

### MVP Features (Complete)
✅ Room code multiplayer system  
✅ Turn-based counting (1-10)  
✅ Three rule types (Replace, Swap, Reverse)  
✅ Rule stacking and memory mechanic  
✅ Player elimination system  
✅ Last player standing detection  
✅ Real-time UI updates  
✅ Rule popup notifications (10 seconds)  

### Game Rules
- **Minimum Players**: 3 to start
- **Winning Condition**: Last active player wins
- **Losing Condition**: Wrong answer, broken rule, or timeout
- **Input Limit**: 20 character maximum per input
- **Rule Display**: Shows for 10 seconds, then hides (test memory!)

## 🔌 Socket Events

### Client → Server
- `createRoom` - Create new room
- `joinRoom` - Join existing room
- `startGame` - Start game (host only)
- `playerMove` - Submit answer
- `addRule` - Create a rule

### Server → Client
- `roomCreated` - Room successfully created
- `roomJoined` - Successfully joined room
- `playerListUpdated` - Player list changed
- `gameStarted` - Game in progress
- `updateTurn` - Turn changed
- `ruleCreationTurn` - Create a rule (only for that player)
- `ruleAdded` - Rule added to game
- `playerEliminated` - Player eliminated
- `gameOver` - Game finished

## 🎯 Tips for Gameplay

1. **Remember All Rules**: Rules stay active throughout the game
2. **Watch the Sequence**: After each rule, the visible sequence updates
3. **Quick Thinking**: You have time to type, so think before submitting
4. **Strategic Rules**: Create confusing rules to trip up others!
5. **Stay Focused**: The game gets chaotic fast - keep track of positions

## 🐛 Troubleshooting

**"Room not found"**
- Check room code spelling (case-sensitive)
- Room host may have closed the browser

**"Need 3+ players to start"**
- Make sure at least 3 players have joined

**Game feels sluggish**
- Check internet connection
- Try refreshing browser

**Socket connection error**
- Ensure server is running on port 3000
- Clear browser cache

## 📊 Server State Structure

```javascript
rooms = {
  "4821": {
    code: "4821",
    players: [
      { id: "socket123", name: "Player1", active: true },
      { id: "socket456", name: "Player2", active: false },
      { id: "socket789", name: "Player3", active: true }
    ],
    hostId: "socket123",
    gameStarted: true,
    currentTurnIndex: 0,
    currentNumber: 5,
    rules: [
      { type: "replace", position: 3, value: "Boom", description: "Position 3 → Boom" },
      { type: "swap", pos1: 2, pos2: 8, description: "Swap positions 2 and 8" }
    ],
    sequence: [1, 2, "Boom", 4, 5, 6, 7, 3, 9, 10],
    round: 2
  }
}
```

## 🎮 Demo Strategy (For Hackathon Judges)

1. **Create Room** - Show clean UI
2. **Join from Phones** - Demonstrate multiplayer
3. **Start Game** - Show turn system
4. **Make Moves** - Play a few rounds
5. **Add Rules** - Show rule types
6. **Cause Elimination** - Demonstrate game mechanic
7. **Win** - Show victory screen

The interactive demo is KEY - judges love seeing live gameplay!

## 📝 Example Game Walkthrough

```
Players: Alice, Bob, Carol

Round 1 (Counting 1-10):
Alice: 1
Bob: 2
Carol: 3
Alice: 4
Bob: 5
Carol: 6
Alice: 7
Bob: 8
Carol: 9
Alice: 10 ← Reached 10!

Rule Creation (Bob's turn):
Bob creates: "Swap positions 5 and 6"

Round 2 (New sequence with rule):
Original:  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
With rule: [1, 2, 3, 4, 6, 5, 7, 8, 9, 10]

Bob: 1
Carol: 2
Alice: 3
Bob: 4
Carol: 6 (swapped!)
Alice: 5
Bob: 7
Carol: 8
Alice: 9
Bob: 10 ← Reached 10 again!

Rule Creation (Carol's turn):
Carol creates: "Position 3 → Pizza"

Round 3 (Two rules active):
[1, 2, Pizza, 4, 6, 5, 7, 8, 9, 10]

Carol: 1
Alice: 2
Bob: Pizza
Carol: 4
Alice: 6
Bob: 5
Carol: 7
Alice: 8
Bob: 9
Carol: 10

... Game continues until only one player remains!
```

## 💾 Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Realtime**: Socket.io
- **Styling**: Cyberpunk theme with CSS animations

## 🚢 Deployment

### Deploy to Heroku
```bash
# Install Heroku CLI, then:
heroku login
heroku create your-app-name
git push heroku main
```

### Deploy to Railway
1. Push code to GitHub
2. Connect GitHub to Railway
3. Railway auto-deploys on push

### Local Network Play
```bash
# Get your local IP:
ipconfig getifaddr en0  # macOS
hostname -I             # Linux

# Connect from other device:
http://YOUR_IP:3000
```

## 📄 License

MIT License - Feel free to use and modify!

## 🎉 Have Fun!

Remember: The point is chaos, laughs, and testing your memory. Create wild rules, eliminate your friends, and may the best memory player win! 

Good luck! 🚀
