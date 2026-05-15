# Named preset lookup tables for simulation models
# Implemented in Tasks 2 and 4

# SCS Curve Number soil group presets
# Representative CN values for average antecedent moisture condition (AMC II)
SCS_CN_SOIL_GROUP_PRESETS = {
    'A': {
        'description': 'Sandy soils — high infiltration, low runoff potential',
        'row_crops': 67,
        'small_grain': 63,
        'close_seeded_legumes': 58,
        'pasture_good': 39,
        'woods_good': 30,
        'impervious': 98,
    },
    'B': {
        'description': 'Loamy soils — moderate infiltration',
        'row_crops': 78,
        'small_grain': 75,
        'close_seeded_legumes': 72,
        'pasture_good': 61,
        'woods_good': 55,
        'impervious': 98,
    },
    'C': {
        'description': 'Clay loam soils — slow infiltration',
        'row_crops': 85,
        'small_grain': 83,
        'close_seeded_legumes': 81,
        'pasture_good': 74,
        'woods_good': 70,
        'impervious': 98,
    },
    'D': {
        'description': 'Clay soils — very slow infiltration, high runoff potential',
        'row_crops': 91,
        'small_grain': 87,
        'close_seeded_legumes': 85,
        'pasture_good': 80,
        'woods_good': 77,
        'impervious': 98,
    },
}

# Default representative CN per soil group (pasture, good condition)
SCS_CN_DEFAULT_BY_GROUP = {
    'A': 39,
    'B': 61,
    'C': 74,
    'D': 80,
}

# Manning's n lookup table for common channel types
MANNINGS_N_PRESETS = {
    'concrete_channel': {'n': 0.013, 'description': 'Concrete-lined channel, smooth'},
    'concrete_channel_rough': {'n': 0.017, 'description': 'Concrete-lined channel, rough'},
    'natural_stream_clean': {'n': 0.030, 'description': 'Natural stream, clean, straight'},
    'natural_stream_winding': {'n': 0.040, 'description': 'Natural stream, winding, some pools'},
    'natural_stream_sluggish': {'n': 0.070, 'description': 'Natural stream, sluggish, weedy'},
    'grassed_waterway': {'n': 0.035, 'description': 'Grassed waterway, good stand'},
    'earth_channel_clean': {'n': 0.022, 'description': 'Earth channel, clean, straight'},
    'earth_channel_weedy': {'n': 0.030, 'description': 'Earth channel, some weeds'},
    'rock_cut': {'n': 0.040, 'description': 'Rock-cut channel'},
    'riprap': {'n': 0.035, 'description': 'Riprap-lined channel'},
}
