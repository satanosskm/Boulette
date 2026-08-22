from __future__ import annotations
from typing import TYPE_CHECKING
from BaseClasses import Item, ItemClassification

if TYPE_CHECKING:
    from .world import BouletteWorld

# Every item must have a unique integer ID associated with it.
ITEM_NAME_TO_ID = {
    "Victory": 8000000,
    "Strength Training": 8000001,
    "Precision Training": 8000002,
    "Low Gravity": 8000003,
    "Lynx Eye": 8000004,
    "Luck": 8000005,
    "Extra Ball": 8000006,
    "Paper Scrap": 8000007,
    "Checkpoint": 8000008,
}

# Items should have a defined default classification.
DEFAULT_ITEM_CLASSIFICATIONS = {
    "Victory": ItemClassification.progression,
    "Strength Training": ItemClassification.progression,
    "Precision Training": ItemClassification.progression,
    "Low Gravity": ItemClassification.progression,
    "Lynx Eye": ItemClassification.progression,
    "Luck": ItemClassification.useful | ItemClassification.progression,
    "Extra Ball": ItemClassification.progression,
    "Paper Scrap": ItemClassification.filler,
    "Checkpoint": ItemClassification.useful | ItemClassification.progression,
}

# Subclass the basic Item class and override the "game" field.
class BouletteItem(Item):
    game = "Boulette"

def create_item(world: BouletteWorld, name: str) -> BouletteItem:
    classification = DEFAULT_ITEM_CLASSIFICATIONS.get(name, ItemClassification.filler)
    return BouletteItem(name, classification, ITEM_NAME_TO_ID.get(name), world.player)

def create_all_items(world: BouletteWorld) -> None:
    itempool: list[Item] = []
    
    # Standard item quantities
    item_quantities = {
        "Strength Training": 6,
        "Precision Training": 6,
        "Low Gravity": 6,
        "Lynx Eye": 6,
        "Luck": 6,
        "Extra Ball": 4,
        "Checkpoint": 4,
    }

    for name, quantity in item_quantities.items():
        for _ in range(quantity):
            itempool.append(world.create_item(name))

    # Calculate filler needed to match total locations (minus 1 for Victory)
    total_locations = world.options.goal_level.value
    needed_filler = total_locations - 1 - len(itempool)

    # Safety check to avoid negative filler if goal_level is very low
    if needed_filler > 0:
        for _ in range(needed_filler):
            itempool.append(world.create_item("Paper Scrap"))
    elif needed_filler < 0:
        # If we have too many items for the requested goal_level, we trim the pool
        itempool = itempool[:max(0, total_locations - 1)]
        
    # Submit items to the multiworld itempool
    world.multiworld.itempool += itempool
