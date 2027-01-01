# Chopsticks, between games

A small holiday project inspired by the finger-counting game my little sister and I play when we're bored. We wanted to find out which moves are safe, which rules change the strategy, and whether someone can force a win.

This repository includes a two-player terminal game, an exact solver, and small experiments with different hand limits and three players. The Python tools and browser game run without third-party dependencies.

## Play

**[Play online](https://hboudier.github.io/chopsticks-between-games/)** or open `docs/index.html` locally. The mobile-first home screen offers local multiplayer, a computer challenge, and a separate Strategy Lab. Setup lets you choose any hand limit from 2 to 10, either attack rule, and all three splitting rules.

- **Easy:** randomly chooses a legal successor.
- **Medium:** chooses an exact best move 65% of the time, otherwise a random legal successor (which may also be optimal).
- **Perfect:** always follows the exact solver, winning as fast as possible or delaying a forced loss.

Tap a living hand, then a highlighted opponent hand to attack; tap your own highlighted empty hand to split. Tap the selected hand again to cancel. Undo rewinds one move in local mode or returns to your previous turn against the computer. The match has animated moves, an end screen and rematch control, optional sound effects, and optional vibration where the device supports it. For finger counts above five, the illustration shows five fingers plus an explicit extra-finger badge; the numeric count is always shown. Reduced-motion preferences are respected.

### Strategy Lab

Open the Lab from the home screen or during a live match. It shows every position reachable from the usual starting position under the chosen rules. Each node `a,b | c,d` is the next player's sorted hand pair followed by the other player's pair; equivalent physical hand orderings are grouped.

- Green **W**: the next player can force a win.
- Red **L**: the next player loses against optimal opposition.
- Amber **D**: neither player can force a win against optimal opposition.

Every distinct legal successor edge is included, including cycles. Drag to pan, pinch or use the zoom buttons to zoom, and inspect any node to see its outgoing moves. When opened from the game, the current position is highlighted and the live match pauses; exploring alternative rules does not change it. Return to resume play. The graph and hints always use the exact solver, independent of computer difficulty.

The browser game is dependency-free. The optional browser testing workflow runs Chromium and iPhone-emulated WebKit; this is not a physical-device test.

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
