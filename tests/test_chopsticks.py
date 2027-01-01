import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from chopsticks import Rules, START, graph, solve, moves, reachable
from experiments_limits import reachable as experiment_reachable, solve as experiment_solve
from experiments_three_players import successors as three_player_moves


class ChopsticksTests(unittest.TestCase):
    def test_tap_wrap_and_overshoot(self):
        s = ((0, 3), (0, 3))
        self.assertIn(((0, 1), (0, 3)), moves(s, Rules(5, True)))
        self.assertIn(((0, 0), (0, 2)), moves(((0, 2), (0, 3)), Rules(5, False)))

    def test_splits(self):
        s = ((0, 3), (1, 1))
        self.assertIn(((1, 1), (1, 2)), moves(s, Rules(5, True, "balanced")))
        self.assertNotIn(((1, 1), (1, 2)), moves(s, Rules(5, True, "even")))
        self.assertIn(((1, 1), (2, 2)), moves(((0, 4), (1, 1)), Rules(5, True, "even")))

    def test_limit_experiment_agrees_with_main_solver(self):
        variants = [
            ("overshoot", False, "balanced"),
            ("mod_balanced", True, "balanced"),
            ("mod_split", True, "even"),
            ("mod_no_split", True, "none"),
        ]
        for limit in range(2, 8):
            for name, modular, splits in variants:
                with self.subTest(limit=limit, variant=name):
                    ids, edges = experiment_reachable(limit, name)
                    fast = experiment_solve(ids, edges)[0]
                    main = solve(graph(Rules(limit, modular, splits)))[START]
                    self.assertEqual(fast, {"W": 1, "L": -1, "D": 0}[main])

    def test_three_player_split_options(self):
        state = ((0, 3), (1, 1), (1, 1), 0)
        split = ((1, 2), (1, 1), (1, 1), 1)
        self.assertIn(split, three_player_moves(state, "mod", "either", "balanced"))
        self.assertNotIn(split, three_player_moves(state, "mod", "either", "even"))

    def test_standard_positions_and_outcomes(self):
        cases = [
            (Rules(5, False, "balanced"), 157, "D"),
            (Rules(5, True, "balanced"), 202, "D"),
            (Rules(5, True, "even"), 202, "D"),
            (Rules(5, True, "none"), 200, "D"),
            (Rules(4, True, "balanced"), 80, "D"),
            (Rules(4, True, "even"), 80, "W"),
            (Rules(4, True, "none"), 80, "W"),
            (Rules(3, True, "none"), 26, "L"),
        ]
        for rules, size, outcome in cases:
            with self.subTest(rules=rules):
                g = graph(rules)
                self.assertEqual(len(reachable(g)), size)
                result = solve(g)
                self.assertEqual(result[START], outcome)
                for state, children in g.items():
                    if not children:
                        self.assertEqual(result[state], "L")
                    elif result[state] == "W":
                        self.assertIn("L", {result[v] for v in children})
                    elif result[state] == "L":
                        self.assertEqual({result[v] for v in children}, {"W"})
                    else:
                        self.assertNotIn("L", {result[v] for v in children})
                        self.assertIn("D", {result[v] for v in children})


if __name__ == "__main__":
    unittest.main()
