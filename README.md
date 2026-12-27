# Game Hub

> 🏆 **3rd place** at the Sreenidhi University (SUH) Build-A-Thon, Founder's Day 2026

Three browser memory games in plain JavaScript. The main one, Memory Battle, is a real-time multiplayer game built on Socket.IO.

![Memory Battle during a three-player game](docs/memory-battle.png)

## The games

| Game | Players | What you do |
| --- | --- | --- |
| **Memory Battle** | 3+, each on their own device | Take turns counting to 10. Whoever is next adds a rule that changes the sequence, and rules stack up. One wrong answer and you are out. |
| **Memory Matrix** | 2, one device | Memorise a hidden path through a maze, then walk it from memory. A wrong block resets you and hands over the turn. |
| **Memory Challenge** | 1 to 4, one device | Take 4 to 6 photos with your camera, then match pairs of cards made from them. |

## Run it

**Memory Battle** needs its server:

```bash
cd memory-battle-game
npm install
npm start        # http://localhost:3000
```

Other players on the same network can join at `http://<your-ip>:3000` with the room code.

**Memory Matrix** and **Memory Challenge** run without a server. Open `index.html` and pick one.

## How Memory Battle works

- The server owns all game state. It checks whose turn it is and validates every answer, so clients cannot skip ahead.
- The sequence is never stored after a change. It is rebuilt from 1 to 10 by replaying every rule in order.
- If a player disconnects on their turn, the turn passes to the next active player.

## Tests

```bash
cd memory-battle-game
npm test
```

The tests start the real server and play through it with Socket.IO clients. They cover rule creation, elimination, invalid moves and disconnects.
