"""
Water Balance and Soil Moisture Tracking Model.

Implements the water balance equation at each timestep:

    ΔStorage = Precipitation - Runoff - ET - Deep_Percolation

Tracks soil moisture as a percentage (0–100%) per soil layer per timestep.

Routing logic (applied in order each timestep):
1. Add precipitation to soil storage.
2. Subtract ET (capped at available water above wilting point).
3. If soil moisture > field capacity, route excess to deep percolation.
4. If soil moisture > 100% (saturated), route excess as surface runoff.
5. Clamp soil moisture to [0, 100]%.

All water quantities are in mm.  Soil moisture is tracked as a percentage
of the total soil pore space (0–100%).

References
----------
Dingman, S. L. (2015). Physical Hydrology (3rd ed.). Waveland Press.
Allen, R. G., et al. (1998). FAO Irrigation and Drainage Paper No. 56.
"""


class WaterBalanceModel:
    """
    Water balance and soil moisture tracking model.

    Simulates daily (or sub-daily) soil moisture dynamics by partitioning
    precipitation into evapotranspiration, deep percolation, surface runoff,
    and change in storage.  Supports multiple soil layers with independent
    moisture tracking.

    Example
    -------
    >>> model = WaterBalanceModel()
    >>> params = {
    ...     "precipitation": [5.0, 10.0, 3.0],
    ...     "initial_moisture": 30.0,
    ...     "field_capacity": 40.0,
    ...     "wilting_point": 15.0,
    ...     "ET_rate": 2.0,
    ...     "deep_percolation_rate": 1.0,
    ...     "timestep": 1440,
    ...     "num_layers": 2,
    ... }
    >>> result = model.run(params)
    >>> len(result["time_series"]) == 3
    True
    """

    # ------------------------------------------------------------------
    # Public interface
    # ------------------------------------------------------------------

    def validate(self, params: dict) -> None:
        """
        Validate water balance input parameters.

        Parameters
        ----------
        params : dict
            Expected keys:

            - ``precipitation``       (list[float]): Precipitation per timestep (mm).
                                                     Must be a non-empty list of non-negative values.
            - ``initial_moisture``    (float): Initial soil moisture (%). Must be in [0, 100].
            - ``field_capacity``      (float): Field capacity (%). Must be in (0, 100].
            - ``wilting_point``       (float): Wilting point (%). Must be in [0, field_capacity).
            - ``ET_rate``             (float): Evapotranspiration rate per timestep (mm). Must be >= 0.
            - ``deep_percolation_rate``(float): Deep percolation rate per timestep (mm). Must be >= 0.
            - ``timestep``            (int | float): Timestep duration (minutes). Must be > 0.
            - ``num_layers``          (int): Number of soil layers. Must be in [1, 5].

        Raises
        ------
        ValueError
            If any parameter is missing, non-numeric, or outside its valid range.
            Specifically raises if ``wilting_point >= field_capacity``.
        """
        # --- precipitation ---
        precip = params.get("precipitation")
        if precip is None:
            raise ValueError("precipitation is required.")
        if not isinstance(precip, (list, tuple)) or len(precip) == 0:
            raise ValueError("precipitation must be a non-empty list of values.")
        for i, v in enumerate(precip):
            try:
                v = float(v)
            except (TypeError, ValueError):
                raise ValueError(f"precipitation[{i}] must be a number, got: {v!r}")
            if v < 0:
                raise ValueError(f"precipitation[{i}] must be >= 0, got {v}.")

        # --- initial_moisture ---
        im = params.get("initial_moisture")
        if im is None:
            raise ValueError("initial_moisture is required.")
        try:
            im = float(im)
        except (TypeError, ValueError):
            raise ValueError(f"initial_moisture must be a number, got: {im!r}")
        if not (0.0 <= im <= 100.0):
            raise ValueError(f"initial_moisture must be in [0, 100], got {im}.")

        # --- field_capacity ---
        fc = params.get("field_capacity")
        if fc is None:
            raise ValueError("field_capacity is required.")
        try:
            fc = float(fc)
        except (TypeError, ValueError):
            raise ValueError(f"field_capacity must be a number, got: {fc!r}")
        if not (0.0 < fc <= 100.0):
            raise ValueError(f"field_capacity must be in (0, 100], got {fc}.")

        # --- wilting_point ---
        wp = params.get("wilting_point")
        if wp is None:
            raise ValueError("wilting_point is required.")
        try:
            wp = float(wp)
        except (TypeError, ValueError):
            raise ValueError(f"wilting_point must be a number, got: {wp!r}")
        if wp < 0.0:
            raise ValueError(f"wilting_point must be >= 0, got {wp}.")
        if wp >= fc:
            raise ValueError(
                f"wilting_point ({wp}) must be less than field_capacity ({fc})."
            )

        # --- ET_rate ---
        et = params.get("ET_rate")
        if et is None:
            raise ValueError("ET_rate is required.")
        try:
            et = float(et)
        except (TypeError, ValueError):
            raise ValueError(f"ET_rate must be a number, got: {et!r}")
        if et < 0.0:
            raise ValueError(f"ET_rate must be >= 0, got {et}.")

        # --- deep_percolation_rate ---
        dp = params.get("deep_percolation_rate")
        if dp is None:
            raise ValueError("deep_percolation_rate is required.")
        try:
            dp = float(dp)
        except (TypeError, ValueError):
            raise ValueError(f"deep_percolation_rate must be a number, got: {dp!r}")
        if dp < 0.0:
            raise ValueError(f"deep_percolation_rate must be >= 0, got {dp}.")

        # --- timestep ---
        ts = params.get("timestep")
        if ts is None:
            raise ValueError("timestep is required.")
        try:
            ts = float(ts)
        except (TypeError, ValueError):
            raise ValueError(f"timestep must be a number, got: {ts!r}")
        if ts <= 0.0:
            raise ValueError(f"timestep must be > 0, got {ts}.")

        # --- num_layers ---
        nl = params.get("num_layers")
        if nl is None:
            raise ValueError("num_layers is required.")
        try:
            nl = int(nl)
        except (TypeError, ValueError):
            raise ValueError(f"num_layers must be an integer, got: {nl!r}")
        if not (1 <= nl <= 5):
            raise ValueError(f"num_layers must be in [1, 5], got {nl}.")

    def run(self, params: dict) -> dict:
        """
        Execute the water balance model.

        Parameters
        ----------
        params : dict
            See :meth:`validate` for full parameter descriptions.

        Returns
        -------
        dict
            - ``time_series`` (list[dict]): One entry per timestep, each containing:

              - ``timestep``              (int): Timestep index (1-based).
              - ``precipitation_mm``      (float): Precipitation this step (mm).
              - ``ET_mm``                 (float): Actual ET this step (mm).
              - ``deep_percolation_mm``   (float): Deep percolation this step (mm).
              - ``runoff_mm``             (float): Surface runoff this step (mm).
              - ``soil_moisture_pct``     (float): Mean soil moisture (%) after this step.
              - ``moisture_pct_per_layer``(list[float]): Moisture (%) per layer.
              - ``storage_mm``            (float): Soil water storage (mm) after this step.

            - ``summary`` (dict): Totals over the full simulation:

              - ``total_precipitation_mm``
              - ``total_ET_mm``
              - ``total_deep_percolation_mm``
              - ``total_runoff_mm``
              - ``delta_storage_mm``  (final storage − initial storage)

        Raises
        ------
        ValueError
            Propagated from :meth:`validate`.

        Notes
        -----
        Routing order per timestep:

        1. Add precipitation to each layer (distributed equally).
        2. Subtract ET from the top layer first, then lower layers,
           capped at water available above wilting point.
        3. If any layer exceeds field capacity, route excess to deep percolation.
        4. If any layer exceeds 100%, route excess as surface runoff.
        5. Clamp all layers to [0, 100]%.
        """
        self.validate(params)

        precipitation = [float(v) for v in params["precipitation"]]
        initial_moisture = float(params["initial_moisture"])
        field_capacity = float(params["field_capacity"])
        wilting_point = float(params["wilting_point"])
        et_rate = float(params["ET_rate"])
        dp_rate = float(params["deep_percolation_rate"])
        num_layers = int(params["num_layers"])

        # Initialise each layer at the same initial moisture
        layers = [initial_moisture] * num_layers

        # Compute initial storage (mm) — treat 100% moisture as soil_depth_mm
        # We work in % units throughout; storage_mm = mean_moisture_pct (proxy)
        initial_storage = sum(layers) / num_layers

        time_series = []
        total_et = 0.0
        total_dp = 0.0
        total_runoff = 0.0
        total_precip = sum(precipitation)

        for step_idx, precip in enumerate(precipitation):
            precip_per_layer = precip / num_layers

            # 1. Add precipitation to each layer
            layers = [min(m + precip_per_layer, 100.0) for m in layers]

            # 2. Subtract ET (top layer first, then lower layers)
            et_remaining = et_rate
            actual_et = 0.0
            for i in range(num_layers):
                available = max(0.0, layers[i] - wilting_point)
                et_taken = min(et_remaining, available)
                layers[i] -= et_taken
                actual_et += et_taken
                et_remaining -= et_taken
                if et_remaining <= 0.0:
                    break

            # 3. Deep percolation from layers above field capacity
            actual_dp = 0.0
            for i in range(num_layers):
                if layers[i] > field_capacity:
                    excess = layers[i] - field_capacity
                    dp_taken = min(excess, dp_rate / num_layers)
                    layers[i] -= dp_taken
                    actual_dp += dp_taken

            # 4. Surface runoff from fully saturated layers (> 100%)
            actual_runoff = 0.0
            for i in range(num_layers):
                if layers[i] > 100.0:
                    actual_runoff += layers[i] - 100.0
                    layers[i] = 100.0

            # 5. Clamp to [0, 100]
            layers = [max(0.0, min(100.0, m)) for m in layers]

            mean_moisture = sum(layers) / num_layers
            storage_mm = mean_moisture  # proxy: mean % as mm equivalent

            total_et += actual_et
            total_dp += actual_dp
            total_runoff += actual_runoff

            time_series.append({
                "timestep": step_idx + 1,
                "precipitation_mm": precip,
                "ET_mm": actual_et,
                "deep_percolation_mm": actual_dp,
                "runoff_mm": actual_runoff,
                "soil_moisture_pct": mean_moisture,
                "moisture_pct_per_layer": list(layers),
                "storage_mm": storage_mm,
            })

        final_storage = sum(layers) / num_layers
        delta_storage = final_storage - initial_storage

        return {
            "time_series": time_series,
            "summary": {
                "total_precipitation_mm": total_precip,
                "total_ET_mm": total_et,
                "total_deep_percolation_mm": total_dp,
                "total_runoff_mm": total_runoff,
                "delta_storage_mm": delta_storage,
            },
        }

    def pretty_print(self, result: dict) -> str:
        """
        Return a human-readable summary of a water balance model result.

        Parameters
        ----------
        result : dict
            A result dictionary as returned by :meth:`run`.

        Returns
        -------
        str
            Multi-line formatted summary.
        """
        s = result.get("summary", {})
        ts = result.get("time_series", [])
        lines = [
            "Water Balance Model Results",
            "============================",
            f"Timesteps simulated     : {len(ts):>6d}",
            f"Total Precipitation     : {s.get('total_precipitation_mm', 0):>10.2f} mm",
            f"Total ET                : {s.get('total_ET_mm', 0):>10.2f} mm",
            f"Total Deep Percolation  : {s.get('total_deep_percolation_mm', 0):>10.2f} mm",
            f"Total Runoff            : {s.get('total_runoff_mm', 0):>10.2f} mm",
            f"ΔStorage                : {s.get('delta_storage_mm', 0):>10.2f} mm",
        ]
        if ts:
            last = ts[-1]
            lines += [
                "",
                f"Final Soil Moisture     : {last['soil_moisture_pct']:>10.2f} %",
            ]
        return "\n".join(lines)
