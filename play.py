"""Play two-player Chopsticks in a terminal; get an optional strategy hint."""
import argparse
from chopsticks import Rules, START, graph, solve, moves, optimal_moves


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--limit", type=int, default=5)
    p.add_argument("--attack", choices=("modular", "overshoot"), default="modular")
    p.add_argument("--splits", choices=("balanced", "even", "none"), default="balanced")
    a = p.parse_args()
    rules = Rules(a.limit, a.attack == "modular", a.splits)
    if rules.limit > 30:
        p.error("For interactive hints, use a limit of at most 30")
    g = graph(rules)
    outcome = solve(g)
    state = START
    player = 1
    print("Hands shown as (small, large). 0 is a dead hand. Enter ? for a hint, q to quit.\n")
    while True:
        print(f"Player {player}: {state[0]}   Player {3-player}: {state[1]}")
        options = list(moves(state, rules).items())
        if not options:
            print(f"Player {3-player} wins!")
            return
        for i, (successor, descriptions) in enumerate(options, 1):
            print(f"  {i}. {' / '.join(descriptions)}  -> opponent {successor[0]}; you {successor[1]}")
        try:
            answer = input(f"Player {player}, choose 1–{len(options)}: ").strip().lower()
        except (EOFError, KeyboardInterrupt):
            print("\nGame stopped.")
            return
        if answer == "q":
            return
        if answer == "?":
            best = optimal_moves(state, g, outcome)
            print(f"  Position: { {'W':'forced win','L':'forced loss','D':'draw'}[outcome[state]]}.")
            print("  Best available:", "; ".join(" / ".join(x) for x in best.values()))
            continue
        if not answer.isdecimal() or not 1 <= int(answer) <= len(options):
            print("Please enter a listed number.")
            continue
        state = options[int(answer)-1][0]
        player = 3-player


if __name__ == "__main__":
    main()
