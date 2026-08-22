from typing import Any, Mapping
from worlds.AutoWorld import World
from . import items, locations, options, regions, rules, web_world

class BouletteWorld(World):
    """
    Boulette: Throw paper balls in a basket at increasing distances.
    A roguelite skill game where items help you hit the tiny sweet spots.
    """
    game = "Boulette"
    options_dataclass = options.BouletteOptions
    options: options.BouletteOptions
    web = web_world.BouletteWebWorld()

    location_name_to_id = locations.LOCATION_NAME_TO_ID
    item_name_to_id = items.ITEM_NAME_TO_ID

    item_groups = {
        "Training": {"Strength Training", "Precision Training"},
        "Gauges": {"Low Gravity", "Lynx Eye"},
        "Helpers": {"Luck", "Extra Ball", "Checkpoint"},
    }

    def create_regions(self) -> None:
        regions.create_and_connect_regions(self)
        locations.create_all_locations(self)

    def set_rules(self) -> None:
        rules.set_all_rules(self)

    def create_items(self) -> None:
        items.create_all_items(self)
        
        # Victory item is placed at the goal level chosen by the player
        goal_level_name = f"Level {self.options.goal_level.value}"
        self.multiworld.get_location(goal_level_name, self.player).place_locked_item(self.create_item("Victory"))

    def create_item(self, name: str) -> items.BouletteItem:
        return items.create_item(self, name)

    def fill_slot_data(self) -> Mapping[str, Any]:
        return self.options.as_dict("goal_level")
        
    def get_filler_item_name(self) -> str:
        return "Paper Scrap"
