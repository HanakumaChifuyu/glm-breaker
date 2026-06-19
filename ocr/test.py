from IPython import embed

from src.engine import recognize_chars

chars_with_centers = recognize_chars("../scripts/tools/cap_union_new_getcapbysig.png")

embed()
