"""
DRF serializers for simulation parameter validation.
Each serializer validates one model's input parameters with field-level errors.
"""

from rest_framework import serializers


class SCSCNParamsSerializer(serializers.Serializer):
    CN = serializers.FloatField(min_value=30, max_value=100)
    P = serializers.FloatField(min_value=0)
    unit = serializers.ChoiceField(choices=["inches", "mm"])


class GreenAmptParamsSerializer(serializers.Serializer):
    Ke = serializers.FloatField(min_value=0.001)
    psi = serializers.FloatField(min_value=0.001)
    delta_theta = serializers.FloatField(min_value=0.001, max_value=0.999)
    rainfall_rate = serializers.FloatField(min_value=0.001)
    duration = serializers.FloatField(min_value=0.001)
    timestep = serializers.FloatField(min_value=0.001)


class ManningsParamsSerializer(serializers.Serializer):
    n = serializers.FloatField(min_value=0.001, max_value=0.3)
    area = serializers.FloatField(min_value=0.001)
    wetted_perimeter = serializers.FloatField(min_value=0.001)
    slope = serializers.FloatField(min_value=0.0001, max_value=0.5)


class WaterBalanceParamsSerializer(serializers.Serializer):
    precipitation = serializers.ListField(
        child=serializers.FloatField(min_value=0),
        min_length=1,
    )
    initial_moisture = serializers.FloatField(min_value=0, max_value=100)
    field_capacity = serializers.FloatField(min_value=0.1, max_value=100)
    wilting_point = serializers.FloatField(min_value=0, max_value=99)
    ET_rate = serializers.FloatField(min_value=0)
    deep_percolation_rate = serializers.FloatField(min_value=0)
    timestep = serializers.FloatField(min_value=1)
    num_layers = serializers.IntegerField(min_value=1, max_value=5)

    def validate(self, data):
        if data.get("wilting_point", 0) >= data.get("field_capacity", 100):
            raise serializers.ValidationError(
                {"wilting_point": "wilting_point must be less than field_capacity."}
            )
        return data


class SimulationInputSerializer(serializers.Serializer):
    scs_cn = SCSCNParamsSerializer()
    green_ampt = GreenAmptParamsSerializer()
    mannings = ManningsParamsSerializer()
    water_balance = WaterBalanceParamsSerializer()
    session_name = serializers.CharField(max_length=255, required=False, allow_blank=True)
