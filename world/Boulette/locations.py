from __future__ import annotations
from typing import TYPE_CHECKING
from BaseClasses import Location

if TYPE_CHECKING:
    from .world import BouletteWorld

# Every location must have a unique integer ID associated with it.
LOCATION_NAME_TO_ID = {
    f"Level {i}": 8000000 + i
    for i in range(1, 51)
}

class BouletteLocation(Location):
    game: str = "Boulette"

def create_all_locations(world: BouletteWorld) -> None:
    # Locations are added to the "Office" region
    main_region = world.get_region("Office")
    
    # We create locations up to the goal level chosen in options
    for i in range(1, world.options.goal_level.value + 1):
        name = f"Level {i}"
        location = BouletteLocation(world.player, name, LOCATION_NAME_TO_ID[name], main_region)
        main_region.locations.append(location)
