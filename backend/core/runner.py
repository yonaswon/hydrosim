"""
Simulation Runner — orchestrates all four hydrological models.
"""

import time

from core.models_sim.scs_cn import SCSCurveNumberModel
from core.models_sim.green_ampt import GreenAmptModel
from core.models_sim.mannings import ManningsModel
from core.models_sim.water_balance import WaterBalanceModel

_MODELS = {
    "scs_cn": SCSCurveNumberModel,
    "green_ampt": GreenAmptModel,
    "mannings": ManningsModel,
    "water_balance": WaterBalanceModel,
}


class SimulationRunner:
    """
    Orchestrates all four hydrological simulation models.

    Accepts a unified parameter dict with sub-dicts for each model,
    executes them in order, records per-model execution times (ms),
    and returns aggregated results.  On the first error, halts and
    returns an error dict with the failing model name.
    """

    def run(self, params: dict) -> dict:
        """
        Execute all four models and return aggregated results.

        Parameters
        ----------
        params : dict
            Keys: ``scs_cn``, ``green_ampt``, ``mannings``, ``water_balance``

        Returns
        -------
        dict
            On success: model results + ``execution_times_ms``.
            On error: ``{"error": ..., "model": ..., "detail": ...}``
        """
        results = {}
        execution_times = {}

        for model_name, model_cls in _MODELS.items():
            model_params = params.get(model_name)
            if model_params is None:
                return {
                    "error": "model_validation_error",
                    "model": model_name,
                    "detail": f"Parameters for '{model_name}' are missing.",
                }

            model = model_cls()
            t_start = time.perf_counter()
            try:
                result = model.run(model_params)
            except (ValueError, TypeError) as exc:
                return {
                    "error": "model_validation_error",
                    "model": model_name,
                    "detail": str(exc),
                }
            except Exception as exc:
                return {
                    "error": "model_runtime_error",
                    "model": model_name,
                    "detail": str(exc),
                }
            t_end = time.perf_counter()

            results[model_name] = result
            execution_times[model_name] = max(0, round((t_end - t_start) * 1000))

        results["execution_times_ms"] = execution_times
        return results
