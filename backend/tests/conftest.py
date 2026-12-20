import sys
from pathlib import Path

# Let tests import backend modules (content, llm, main, prompts, scoring) directly.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
