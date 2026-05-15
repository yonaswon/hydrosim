"""
Management command to seed the database with public SimulationPresets.
Implemented in Task 8.2.
"""
from django.core.management.base import BaseCommand
from sessions_app.models import SimulationPreset


PRESETS = [
    {
        'name': 'Urban Catchment — High Runoff',
        'category': 'SCS-CN',
        'is_public': True,
        'parameters': {
            'scs_cn': {'CN': 90, 'P': 5.0, 'unit': 'inches', 'soil_group': 'D'},
            'green_ampt': {'Ke': 3.0, 'psi': 60.0, 'delta_theta': 0.2, 'rainfall_rate': 30.0, 'duration': 2.0, 'timestep': 10},
            'mannings': {'n': 0.013, 'area': 8.0, 'wetted_perimeter': 6.0, 'slope': 0.005},
            'water_balance': {
                'precipitation': [10.0, 15.0, 20.0, 12.0, 5.0],
                'initial_moisture': 50.0,
                'field_capacity': 55.0,
                'wilting_point': 20.0,
                'ET_rate': 1.5,
                'deep_percolation_rate': 0.5,
                'timestep': 60,
                'num_layers': 2,
            },
        },
    },
    {
        'name': 'Agricultural Field — Sandy Loam',
        'category': 'Water Balance',
        'is_public': True,
        'parameters': {
            'scs_cn': {'CN': 67, 'P': 3.0, 'unit': 'inches', 'soil_group': 'A'},
            'green_ampt': {'Ke': 11.0, 'psi': 95.0, 'delta_theta': 0.35, 'rainfall_rate': 20.0, 'duration': 3.0, 'timestep': 15},
            'mannings': {'n': 0.035, 'area': 12.0, 'wetted_perimeter': 7.0, 'slope': 0.001},
            'water_balance': {
                'precipitation': [5.0, 8.0, 12.0, 6.0, 3.0],
                'initial_moisture': 30.0,
                'field_capacity': 40.0,
                'wilting_point': 15.0,
                'ET_rate': 2.0,
                'deep_percolation_rate': 1.0,
                'timestep': 60,
                'num_layers': 3,
            },
        },
    },
    {
        'name': 'Forest Watershed — Low Runoff',
        'category': 'SCS-CN',
        'is_public': True,
        'parameters': {
            'scs_cn': {'CN': 55, 'P': 4.0, 'unit': 'inches', 'soil_group': 'B'},
            'green_ampt': {'Ke': 15.0, 'psi': 120.0, 'delta_theta': 0.4, 'rainfall_rate': 15.0, 'duration': 4.0, 'timestep': 20},
            'mannings': {'n': 0.070, 'area': 20.0, 'wetted_perimeter': 10.0, 'slope': 0.002},
            'water_balance': {
                'precipitation': [3.0, 5.0, 8.0, 4.0, 2.0],
                'initial_moisture': 25.0,
                'field_capacity': 45.0,
                'wilting_point': 10.0,
                'ET_rate': 3.0,
                'deep_percolation_rate': 2.0,
                'timestep': 60,
                'num_layers': 4,
            },
        },
    },
    {
        'name': 'Clay Soil — Heavy Storm',
        'category': 'Green-Ampt',
        'is_public': True,
        'parameters': {
            'scs_cn': {'CN': 85, 'P': 6.0, 'unit': 'inches', 'soil_group': 'C'},
            'green_ampt': {'Ke': 2.0, 'psi': 200.0, 'delta_theta': 0.15, 'rainfall_rate': 50.0, 'duration': 1.5, 'timestep': 5},
            'mannings': {'n': 0.040, 'area': 15.0, 'wetted_perimeter': 8.0, 'slope': 0.003},
            'water_balance': {
                'precipitation': [15.0, 25.0, 30.0, 20.0, 10.0],
                'initial_moisture': 60.0,
                'field_capacity': 65.0,
                'wilting_point': 25.0,
                'ET_rate': 1.0,
                'deep_percolation_rate': 0.3,
                'timestep': 30,
                'num_layers': 2,
            },
        },
    },
    {
        'name': 'Concrete Channel — Flood Routing',
        'category': "Manning's",
        'is_public': True,
        'parameters': {
            'scs_cn': {'CN': 98, 'P': 2.0, 'unit': 'inches', 'soil_group': 'D'},
            'green_ampt': {'Ke': 1.0, 'psi': 30.0, 'delta_theta': 0.1, 'rainfall_rate': 40.0, 'duration': 1.0, 'timestep': 5},
            'mannings': {'n': 0.013, 'area': 25.0, 'wetted_perimeter': 12.0, 'slope': 0.008},
            'water_balance': {
                'precipitation': [8.0, 12.0, 10.0, 6.0, 4.0],
                'initial_moisture': 70.0,
                'field_capacity': 75.0,
                'wilting_point': 30.0,
                'ET_rate': 0.5,
                'deep_percolation_rate': 0.2,
                'timestep': 30,
                'num_layers': 1,
            },
        },
    },
]


class Command(BaseCommand):
    help = 'Seed the database with public SimulationPresets'

    def handle(self, *args, **options):
        created_count = 0
        for preset_data in PRESETS:
            obj, created = SimulationPreset.objects.get_or_create(
                name=preset_data['name'],
                defaults=preset_data,
            )
            if created:
                created_count += 1
                self.stdout.write(self.style.SUCCESS(f"  Created preset: {obj.name}"))
            else:
                self.stdout.write(f"  Already exists: {obj.name}")

        self.stdout.write(
            self.style.SUCCESS(f"\nDone. Created {created_count} new preset(s).")
        )
