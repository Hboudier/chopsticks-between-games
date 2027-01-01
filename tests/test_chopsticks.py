import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from chopsticks import Rules, START, graph, solve, moves, reachable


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
