from __future__ import annotations
from typing import TYPE_CHECKING
from worlds.generic.Rules import set_rule

if TYPE_CHECKING:
    from .world import BouletteWorld

def can_pass_level(state, level: int, player: int, base_speed: float, base_size: float) -> bool:
    # Item counts
    strength = state.count("Strength Training", player)
    precision = state.count("Precision Training", player)
    gravity = state.count("Low Gravity", player)
    lynx = state.count("Lynx Eye", player)
    balls = state.count("Extra Ball", player)
    
    # Physics Simulation
    s_speed = base_speed * max(0.2, 1.0 - strength * 0.1) * 100
    p_speed = base_speed * max(0.2, 1.0 - precision * 0.1) * 100
    
    s_size = max(6.0, base_size * (1.0 + gravity * 0.15))
    p_size = max(6.0, base_size * (1.0 + lynx * 0.15))
    
    # Success window in frames
    s_win = s_size / s_speed
    p_win = p_size / p_speed
    min_win = min(s_win, p_win)
    
    # Probability (K=10.0 calibration)
    single_p = min(0.99, max(0.01, min_win / 10.0))
    total_p = 1.0 - (1.0 - single_p)**(1 + balls)
    
    # Logic Threshold: 60% cumulative success chance
    if total_p < 0.6:
        return False

    # Checkpoint Pacing Requirements
    if 11 <= level <= 20 and state.count("Checkpoint", player) < 1: return False
    if 21 <= level <= 30 and state.count("Checkpoint", player) < 2: return False
    if 31 <= level <= 40 and state.count("Checkpoint", player) < 3: return False
    if 41 <= level <= 50 and state.count("Checkpoint", player) < 4: return False
    
    return True

def set_all_rules(world: BouletteWorld) -> None:
    player = world.player
    goal_level = world.options.goal_level.value

    for i in range(1, goal_level + 1):
        location_name = f"Level {i}"
        
        # Pre-calculate constants for this level
        b_speed = (0.026 + i * 0.00096) * 1.5
        b_size = max(6.0, (53.2 - i * 0.88) * 0.7)
        
        if i == 1:
            set_rule(world.multiworld.get_location(location_name, player),
                     lambda state, p=player, level=i, bs=b_speed, bz=b_size: 
                        can_pass_level(state, level, p, bs, bz))
        else:
            prev_level = f"Level {i-1}"
            set_rule(world.multiworld.get_location(location_name, player),
                     lambda state, p=player, level=i, prev=prev_level, bs=b_speed, bz=b_size: 
                        state.can_reach_location(prev, p) and can_pass_level(state, level, p, bs, bz))

    # Goal condition: Player wins when they reach the required level (checked its location)
    # and has the Victory item (if Victory is a separate item)
    world.multiworld.completion_condition[player] = lambda state: state.has("Victory", player)
