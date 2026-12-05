#!/usr/bin/env python3
"""Build the single-file pages from src/: index.html (the game) and diver-concepts.html."""
from pathlib import Path
S = Path(__file__).parent / 'src'
util = (S / 'util.js').read_text()
def build(shell, code, out):
    html = (S / shell).read_text().replace('/*__CODE__*/', util + '\n' + (S / code).read_text())
    (Path(__file__).parent / out).write_text(html)
    print('built', out)
build('shell.html', 'game.js', 'index.html')
build('concept-shell.html', 'concept.js', 'diver-concepts.html')
