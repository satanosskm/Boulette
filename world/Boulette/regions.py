from __future__ import annotations
from typing import TYPE_CHECKING
from BaseClasses import Region

if TYPE_CHECKING:
    from .world import BouletteWorld

def create_and_connect_regions(world: BouletteWorld) -> None:
    # Menu region (origin)
    menu_region = Region("Menu", world.player, world.multiworld)
    world.multiworld.regions.append(menu_region)

    # Main game region where all levels are located
    main_region = Region("Office", world.player, world.multiworld)
    world.multiworld.regions.append(main_region)

    # Connection from start to game
    menu_region.connect(main_region, "Menu to Office")
