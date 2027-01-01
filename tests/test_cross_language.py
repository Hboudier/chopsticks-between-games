"""Check the browser and Python engines agree on all browser configurations."""
import json
from pathlib import Path
import shutil
import subprocess
import unittest

from chopsticks import Rules, graph, solve


@unittest.skipUnless(shutil.which("node"), "Node.js is needed for the browser comparison")
class CrossLanguageTests(unittest.TestCase):
    def test_all_browser_configurations(self):
        configurations = [
            (limit, modular, splits)
            for limit in range(2, 11)
            for modular in (True, False)
            for splits in ("balanced", "even", "none")
        ]
        script = """
        const E = require('./docs/engine.js');
        const configs = JSON.parse(process.argv[1]);
        console.log(JSON.stringify(configs.map(([limit, modular, splits]) =>
          [...E.solve({limit, modular, splits}).values].map(([k, v]) => [k, v.outcome]))));
        """
        results = json.loads(subprocess.check_output(
            ["node", "-e", script, json.dumps(configurations)],
            cwd=Path(__file__).resolve().parents[1],
        ))
        for config, outcomes in zip(configurations, results):
            with self.subTest(config=config):
                expected = {
                    ",".join(map(str, a + b)): value
                    for (a, b), value in solve(graph(Rules(*config))).items()
                }
                self.assertEqual(dict(outcomes), expected)
