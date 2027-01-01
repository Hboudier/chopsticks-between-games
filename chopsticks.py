"""Two-player Chopsticks, with exact win/loss/draw analysis.

Hands are sorted. A state is (current_player_hands, other_player_hands).
After every move these roles swap: the next state is described from
the next player's perspective, independently of absolute player identity.
"""
from collections import defaultdict, deque
from dataclasses import dataclass
from itertools import combinations_with_replacement

Hand = tuple[int, int]
State = tuple[Hand, Hand]
START: State = ((1, 1), (1, 1))


@dataclass(frozen=True)
class Rules:
    limit: int = 5
    modular: bool = True
    splits: str = "balanced"  # 'balanced', 'even', or 'none'

    def __post_init__(self):
        if self.limit < 2 or self.splits not in {"balanced", "even", "none"}:
            raise ValueError("limit must be >= 2; splits must be balanced/even/none")


def moves(state: State, rules: Rules) -> dict[State, tuple[str, ...]]:
    """All legal successor states; equivalent actions share one edge."""
    own, other = state
    if own == (0, 0):
        return {}
    result: dict[State, set[str]] = defaultdict(set)
    for fingers in set(own) - {0}:
        for index, target in enumerate(other):
            if target == 0:
                continue
            total = fingers + target
            new_value = total % rules.limit if rules.modular else (
                0 if total >= rules.limit else total
            )
            updated = list(other)
            updated[index] = new_value
            successor = (tuple(sorted(updated)), own)
            result[successor].add(f"Tap {fingers} onto {target}: {new_value}")
    if own[0] == 0 and own[1] >= 2 and rules.splits != "none":
        n = own[1]
        if rules.splits == "balanced" or n % 2 == 0:
            split = (n // 2, (n + 1) // 2)
            result[(other, split)].add(f"Split {n} into {split[0]} + {split[1]}")
    return {s: tuple(sorted(labels)) for s, labels in sorted(result.items())}


def graph(rules: Rules) -> dict[State, dict[State, tuple[str, ...]]]:
    """All admissible states, including positions unreachable from START."""
    hands = combinations_with_replacement(range(rules.limit), 2)
    hands = tuple(hands)
    return {(a, b): moves((a, b), rules) for a in hands for b in hands
            if b != (0, 0)}


def reachable(g: dict, initial: State = START) -> set[State]:
    seen = {initial}
    queue = deque([initial])
    while queue:
        for nxt in g[queue.popleft()]:
            if nxt not in seen:
                seen.add(nxt)
                queue.append(nxt)
    return seen


def solve(g: dict) -> dict[State, str]:
    """Exact outcomes: W/L/D for the next player. Repetition permits draws."""
    predecessors = defaultdict(list)
    remaining = {s: len(edges) for s, edges in g.items()}
    result = {s: "L" for s, edges in g.items() if not edges}
    queue = deque(result)
    for s, edges in g.items():
        for nxt in edges:
            predecessors[nxt].append(s)
    while queue:
        child = queue.popleft()
        for parent in predecessors[child]:
            if parent in result:
                continue
            if result[child] == "L":
                result[parent] = "W"
                queue.append(parent)
            else:
                remaining[parent] -= 1
                if remaining[parent] == 0:
                    result[parent] = "L"
                    queue.append(parent)
    return {s: result.get(s, "D") for s in g}


def optimal_moves(s: State, g: dict, outcome: dict) -> dict:
    """Preserve a win/draw if possible; a losing state has no safe move."""
    preference = {"W": "L", "D": "D", "L": "W"}[outcome[s]]
    return {v: labels for v, labels in g[s].items() if outcome[v] == preference}
