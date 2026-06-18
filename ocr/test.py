from IPython import embed
from engine import recognize_chars

chars_with_centers = recognize_chars("../scripts/tools/current_captcha.png")

embed()
