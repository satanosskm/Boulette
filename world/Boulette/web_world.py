from worlds.AutoWorld import WebWorld
from BaseClasses import Tutorial

class BouletteWebWorld(WebWorld):
    theme = "grass"
    tutorials = [Tutorial(
        "Boulette Toss Guide",
        "A guide to playing Boulette Toss with Archipelago.",
        "en",
        "boulette_en.md",
        "boulette/en",
        ["Antigravity"]
    )]
