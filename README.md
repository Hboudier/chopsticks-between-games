# Chopsticks, between games

A small holiday project inspired by the finger-counting game my little sister and I play when we're bored. We wanted to find out which moves are safe, which rules change the strategy, and whether someone can force a win.

This repository includes a two-player terminal game, an exact solver, and small experiments with different hand limits and three players. The Python tools and browser game run without third-party dependencies.

## Play

**[Play online](https://hboudier.github.io/chopsticks-between-games/)** or open `docs/index.html` locally to play against a friend or the exact solver. Choose the attack rule, split rule and any hand limit from 2 to 10, and request a strategy hint at any time. Changing a rule starts a new game.

Tap one of the active player's living hands, then a highlighted opponent hand to attack. Tap the selected hand again to cancel. To split, tap your sole living hand, then tap your own highlighted empty hand. The empty hand is only selectable if the split is legal under the selected rules. The prominent **Undo** button rewinds one move in local two-player mode or returns to your previous turn against the computer (including undoing a pending computer response).

### Explore the full graph

Select **Explore full graph** to see every position reachable from the usual starting position under the selected rules. A node is written as `a,b | c,d`: the next player's sorted hand pair followed by the other player's pair. This representation identifies positions that differ only by swapping hands or swapping absolute player identities along with the turn.

- Green **W**: the next player can force a win.
- Red **L**: the next player loses against optimal opposition.
- Amber **D**: the next player can avoid defeat, and neither player can force a win.

The graph contains every distinct legal successor edge, including cycles. Equivalent physical taps are grouped into a single edge. Drag to pan, pinch or use the zoom buttons to zoom, select a node or use the position selector to inspect every outgoing move, and use **Current position** to recenter on the live game. Exploring the graph never changes your game. Rule changes rebuild the graph automatically.

The browser interface uses native buttons, touch-friendly controls and a responsive layout; no libraries, accounts or installation are required.

**Terminal (Python 3.9+):**

Clone the repository or download its files, then run this command from the project directory:

```bash
python3 play.py
```

Both players start with one finger on each hand. On a turn, tap one of your living hands onto one of your opponent's living hands. With the default *modulo 5* rule, the target becomes `(attacker + target) % 5`; zero means that hand is out. For example, 3 onto 3 becomes 1. Dead hands cannot tap or be tapped. If both your hands are out, you lose.

When you have one living hand, you may spend your turn splitting it as evenly as possible: `2 → 1+1`, `3 → 1+2`, `4 → 2+2`. Swapping left and right hands is not a move. Positions may repeat indefinitely; an infinite game counts as a draw.

Type a move number to play, `?` for an exact strategy hint, or `q` to stop. The hint describes the current player's outcome against optimal play: **W** (can force a win), **L** (opponent can force a win), or **D** (both can avoid losing). It does not impose a repetition limit on the players.

## Change the rules

```bash
python3 play.py --attack overshoot --splits balanced
python3 play.py --attack modular --splits even
python3 play.py --attack modular --splits none
python3 play.py --limit 4 --attack modular --splits even
```

`--limit N` means that positive live hands have `1,...,N-1` fingers. In **overshoot**, a tap reaching `N` or higher kills the target. In **modular**, the result is reduced modulo `N`. Splits can be `balanced` (odd hands included), `even` (only equal halves), or `none`. At the default limit of `5`, reaching **exactly five kills** in both attack modes. Overshoot also kills at 6 or higher; modular addition wraps 6 to 1 instead.

## What the solver found

From the usual `(1,1)` versus `(1,1)` start:

| Limit | Overshoot, balanced splits | Modular, balanced splits | Modular, even splits | Modular, no splits |
| --- | --- | --- | --- | --- |
| 3 | Draw | Draw | Draw | Second player can force a win |
| 4 | Draw | Draw | **First player can force a win** | **First player can force a win** |
| 5 | Draw | Draw | Draw | Draw |

For all four rule combinations, every limit from **5 through 20** was a draw from the start in our search. These are computed results for that finite range, not a proof about all larger limits. Limit 2 is a trivial first-player win in every variant.

The solver explores every legal position and works backward from terminal losses: a position is winning when it can move to a loss, losing when every move gives the opponent a win, and otherwise a draw. Repetition is handled by the remaining draw states, not by an arbitrary turn cutoff.

## Explore further

```bash
python3 experiments_limits.py --max-limit 20
python3 experiments_three_players.py --target either
python3 -m unittest discover -s tests -v
```

`experiments_limits.py` prints the starting outcome and number of reachable states for each limit. `experiments_three_players.py` checks whether any single player can **guarantee** becoming the last survivor against the other two acting together; it accepts `--splits balanced` (default) or `--splits even`. That is a deliberately stronger criterion than predicting how three independent people will play; a two-player W/L/D label does not directly describe a three-player game.

## Files

- `chopsticks.py`: reusable rules, move generation, reachability, and exact two-player solver.
- `play.py`: local two-player terminal game with optional hints.
- `experiments_limits.py`: scan hand limits and four two-player variants.
- `experiments_three_players.py`: three-player forced-solo-win experiment.
- `docs/`: browser game, independent JavaScript solver, and interactive canvas graph.
- `tests/`: Python and JavaScript rule and solver checks.

No generated graph files, accounts, or third-party assets are needed. To run the browser solver tests, use `node --test tests/test_engine.js` (Node.js 18+).

## License

Released under [The Unlicense](LICENSE). Feel free to use, modify, share, or build on this project for any purpose.
