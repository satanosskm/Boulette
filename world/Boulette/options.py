from dataclasses import dataclass
from Options import Range, PerGameCommonOptions, OptionGroup

class GoalLevel(Range):
    """The level required to win the game. Reaching this level grants the Victory item."""
    display_name = "Goal Level"
    range_start = 10
    range_end = 50
    default = 50

@dataclass
class BouletteOptions(PerGameCommonOptions):
    goal_level: GoalLevel

# Grouping options for better display on the WebHost
option_groups = [
    OptionGroup("Victory Conditions", [GoalLevel]),
]
