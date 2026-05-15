# Green-Ampt Infiltration Model
# Implemented in Task 3.1
"""
Green-Ampt Infiltration Model for computing infiltration rate and cumulative
infiltration over time during a rainfall event.

Background
----------
The Green-Ampt model (Green & Ampt, 1911) is a physically-based infiltration
model that describes the movement of a sharp wetting front through the soil
profile.  It assumes a homogeneous soil with a distinct wetting front that
advances downward as water infiltrates.

Equations
---------
Infiltration rate at time t:

    f(t) = Ke * (1 + (ψ × Δθ) / F(t))

where:
    f(t)  — infiltration rate at time t (mm/hr)
    Ke    — effective hydraulic conductivity (mm/hr)
    ψ     — wetting front suction head (mm), positive value
    Δθ    — moisture deficit = (porosity - initial moisture content), dimensionless ∈ (0, 1)
    F(t)  — cumulative infiltration at time t (mm)

Cumulative infiltration (implicit equation, solved iteratively):

    F(t) = Ke * t + ψ * Δθ * ln(1 + F(t) / (ψ * Δθ))

This implicit equation is solved using Newton-Raphson iteration at each
timestep where ponding occurs (rainfall_rate ≥ f(t)).

Ponding Condition
-----------------
At each timestep, the potential infiltration rate f(t) is compared to the
rainfall rate:

- If rainfall_rate < f(t): the soil can absorb all incoming rain.
  No ponding; F(t) = F(t-1) + rainfall_rate * dt.
  Surface runoff = 0.

- If rainfall_rate ≥ f(t): the soil cannot absorb rain fast enough.
  Ponding begins; F(t) is solved from the implicit Green-Ampt equation.
  Surface runoff = max(0, rainfall_rate - f(t)) * dt.

Ponding Time
------------
The ponding time is the first timestep (in hours) at which
rainfall_rate > f(t), i.e., the first moment the soil infiltration
capacity is exceeded by the rainfall intensity.

Newton-Raphson Solver
---------------------
The implicit equation for F(t) is rewritten as:

    g(F) = F - Ke * t_elapsed - ψ * Δθ * ln(1 + F / (ψ * Δθ)) = 0

Its derivative:

    g'(F) = 1 - (ψ * Δθ) / (F + ψ * Δθ)
           = F / (F + ψ * Δθ)

Newton-Raphson update:

    F_new = F_old - g(F_old) / g'(F_old)

Convergence is declared when |F_new - F_old| < 0.001 mm.
Maximum iterations: 50.

References
----------
Green, W. H., & Ampt, G. A. (1911). Studies on soil physics, Part I: The
flow of air and water through soils. Journal of Agricultural Science, 4(1), 1–24.

Rawls, W. J., Brakensiek, D. L., & Miller, N. (1983). Green-Ampt infiltration
parameters from soils data. Journal of Hydraulic Engineering, 109(1), 62–70.
"""

import math


# Newton-Raphson solver settings
_NR_MAX_ITER = 50
_NR_TOLERANCE = 0.001   # mm
_EPSILON = 1e-6          # small value to avoid division by zero at F=0


class GreenAmptModel:
    """
    Green-Ampt infiltration model.

    Computes infiltration rate, cumulative infiltration, and surface runoff
    at each timestep over a rainfall event duration.  Identifies the ponding
    time — the first moment at which rainfall intensity exceeds the soil's
    infiltration capacity.

    The model uses a Newton-Raphson iterative solver to resolve the implicit
    Green-Ampt equation for cumulative infiltration F(t) during ponded
    conditions.

    Example
    -------
    >>> model = GreenAmptModel()
    >>> params = {
    ...     "Ke": 10.0,
    ...     "psi": 110.0,
    ...     "delta_theta": 0.3,
    ...     "rainfall_rate": 25.0,
    ...     "duration": 2.0,
    ...     "timestep": 10,
    ... }
    >>> result = model.run(params)
    >>> result["ponding_time"] is not None
    True
    >>> len(result["time_series"]) > 0
    True
    """

    # ------------------------------------------------------------------
    # Public interface
    # ------------------------------------------------------------------

    def validate(self, params: dict) -> None:
        """
        Validate Green-Ampt input parameters.

        Parameters
        ----------
        params : dict
            Expected keys:

            - ``Ke``           (float): Effective hydraulic conductivity (mm/hr).
                                        Must be > 0.
            - ``psi``          (float): Wetting front suction head (mm).
                                        Must be > 0.
            - ``delta_theta``  (float): Moisture deficit (porosity minus initial
                                        moisture content), dimensionless.
                                        Must be in the open interval (0, 1).
            - ``rainfall_rate``(float): Rainfall intensity (mm/hr). Must be > 0.
            - ``duration``     (float): Total simulation duration (hours). Must be > 0.
            - ``timestep``     (float | int): Simulation timestep (minutes). Must be > 0.

        Raises
        ------
        ValueError
            If any parameter is missing, non-numeric, or outside its valid range.
        """
        # --- delta_theta ---
        delta_theta = params.get("delta_theta")
        if delta_theta is None:
            raise ValueError("delta_theta is required.")
        try:
            delta_theta = float(delta_theta)
        except (TypeError, ValueError):
            raise ValueError(f"delta_theta must be a number, got: {delta_theta!r}")
        if not (0.0 < delta_theta < 1.0):
            raise ValueError(
                f"delta_theta (Δθ) must be in the open interval (0, 1), got {delta_theta}."
            )

        # --- Ke ---
        ke = params.get("Ke")
        if ke is None:
            raise ValueError("Ke (effective hydraulic conductivity) is required.")
        try:
            ke = float(ke)
        except (TypeError, ValueError):
            raise ValueError(f"Ke must be a number, got: {ke!r}")
        if ke <= 0.0:
            raise ValueError(
                f"Ke (effective hydraulic conductivity) must be > 0, got {ke}."
            )

        # --- psi ---
        psi = params.get("psi")
        if psi is None:
            raise ValueError("psi (wetting front suction head) is required.")
        try:
            psi = float(psi)
        except (TypeError, ValueError):
            raise ValueError(f"psi must be a number, got: {psi!r}")
        if psi <= 0.0:
            raise ValueError(
                f"psi (wetting front suction head) must be > 0, got {psi}."
            )

        # --- rainfall_rate ---
        rainfall_rate = params.get("rainfall_rate")
        if rainfall_rate is None:
            raise ValueError("rainfall_rate is required.")
        try:
            rainfall_rate = float(rainfall_rate)
        except (TypeError, ValueError):
            raise ValueError(f"rainfall_rate must be a number, got: {rainfall_rate!r}")
        if rainfall_rate <= 0.0:
            raise ValueError(
                f"rainfall_rate must be > 0, got {rainfall_rate}."
            )

        # --- duration ---
        duration = params.get("duration")
        if duration is None:
            raise ValueError("duration is required.")
        try:
            duration = float(duration)
        except (TypeError, ValueError):
            raise ValueError(f"duration must be a number, got: {duration!r}")
        if duration <= 0.0:
            raise ValueError(
                f"duration must be > 0, got {duration}."
            )

        # --- timestep ---
        timestep = params.get("timestep")
        if timestep is None:
            raise ValueError("timestep is required.")
        try:
            timestep = float(timestep)
        except (TypeError, ValueError):
            raise ValueError(f"timestep must be a number, got: {timestep!r}")
        if timestep <= 0.0:
            raise ValueError(
                f"timestep must be > 0, got {timestep}."
            )

    def run(self, params: dict) -> dict:
        """
        Execute the Green-Ampt infiltration model.

        Iterates through the simulation timestep by timestep, computing the
        infiltration rate and cumulative infiltration at each step.  When the
        rainfall rate exceeds the infiltration capacity (ponding), the implicit
        Green-Ampt equation is solved via Newton-Raphson iteration.

        Parameters
        ----------
        params : dict
            - ``Ke``           (float): Effective hydraulic conductivity (mm/hr).
            - ``psi``          (float): Wetting front suction head (mm).
            - ``delta_theta``  (float): Moisture deficit, dimensionless ∈ (0, 1).
            - ``rainfall_rate``(float): Rainfall intensity (mm/hr).
            - ``duration``     (float): Total simulation duration (hours).
            - ``timestep``     (int | float): Simulation timestep (minutes).

        Returns
        -------
        dict
            - ``ponding_time`` (float | None):
                Time (hours) of the first timestep at which rainfall_rate
                exceeds the infiltration capacity.  ``None`` if no ponding
                occurs during the simulation.
            - ``time_series`` (list[dict]):
                One entry per timestep, each containing:

                - ``time_hr``                  (float): Time in hours.
                - ``infiltration_rate_mm_hr``  (float): f(t) in mm/hr.
                - ``cumulative_infiltration_mm``(float): F(t) in mm.
                - ``surface_runoff_mm``        (float): Runoff depth this step (mm).

        Raises
        ------
        ValueError
            Propagated from :meth:`validate` if any parameter is invalid.

        Notes
        -----
        Algorithm outline per timestep:

        1. Compute f(t) = Ke * (1 + ψ * Δθ / F(t)).
           Use F = ε (1e-6) if F(t) = 0 to avoid division by zero.
        2. If rainfall_rate < f(t): no ponding.
           F(t) = F(t-1) + rainfall_rate * dt; runoff = 0.
        3. Else: ponding.  Solve F(t) from the implicit equation using
           Newton-Raphson.  runoff = max(0, rainfall_rate - f(t)) * dt.
        4. Record ponding_time at the first ponded step.
        """
        self.validate(params)

        ke = float(params["Ke"])
        psi = float(params["psi"])
        delta_theta = float(params["delta_theta"])
        rainfall_rate = float(params["rainfall_rate"])
        duration = float(params["duration"])
        timestep_min = float(params["timestep"])

        dt = timestep_min / 60.0          # convert minutes → hours
        psi_dtheta = psi * delta_theta    # ψ × Δθ  (mm), used repeatedly

        # Number of timesteps (at least 1)
        n_steps = max(1, round(duration / dt))

        ponding_time = None
        cumulative_F = 0.0   # F(t) in mm
        time_series = []

        for step in range(1, n_steps + 1):
            t_hr = step * dt

            # --- Step 1: compute infiltration rate f(t) ---
            F_safe = cumulative_F if cumulative_F > 0.0 else _EPSILON
            f_t = ke * (1.0 + psi_dtheta / F_safe)

            # --- Step 2 / 3: ponding check ---
            if rainfall_rate < f_t:
                # No ponding: all rain infiltrates
                cumulative_F = cumulative_F + rainfall_rate * dt
                # Recompute f(t) with updated F for accurate reporting
                F_safe2 = cumulative_F if cumulative_F > 0.0 else _EPSILON
                f_t = ke * (1.0 + psi_dtheta / F_safe2)
                surface_runoff = 0.0
            else:
                # Ponding: solve F(t) via Newton-Raphson
                if ponding_time is None:
                    ponding_time = t_hr

                # Elapsed ponded time: use t_hr as the time variable in the
                # Green-Ampt implicit equation.  The equation is:
                #   F = Ke * t_elapsed + ψΔθ * ln(1 + F / (ψΔθ))
                # We track cumulative elapsed time via t_hr (total time from
                # simulation start), which is consistent with the standard
                # Green-Ampt formulation when ponding begins at t=0.
                cumulative_F = self._newton_raphson(
                    F_prev=cumulative_F,
                    ke=ke,
                    t_elapsed=t_hr,
                    psi_dtheta=psi_dtheta,
                )

                # Recompute f(t) with solved F
                F_safe2 = cumulative_F if cumulative_F > 0.0 else _EPSILON
                f_t = ke * (1.0 + psi_dtheta / F_safe2)
                surface_runoff = max(0.0, rainfall_rate - f_t) * dt

            time_series.append({
                "time_hr": t_hr,
                "infiltration_rate_mm_hr": f_t,
                "cumulative_infiltration_mm": cumulative_F,
                "surface_runoff_mm": surface_runoff,
            })

        return {
            "ponding_time": ponding_time,
            "time_series": time_series,
        }

    def pretty_print(self, result: dict) -> str:
        """
        Return a human-readable summary of a Green-Ampt model result.

        Parameters
        ----------
        result : dict
            A result dictionary as returned by :meth:`run`.

        Returns
        -------
        str
            Multi-line formatted summary suitable for console output or logging.
            Includes ponding time and the first/last entries of the time series.

        Example
        -------
        >>> model = GreenAmptModel()
        >>> result = model.run({
        ...     "Ke": 10.0, "psi": 110.0, "delta_theta": 0.3,
        ...     "rainfall_rate": 25.0, "duration": 1.0, "timestep": 10,
        ... })
        >>> print(model.pretty_print(result))  # doctest: +SKIP
        Green-Ampt Infiltration Model Results
        ======================================
        Ponding Time            :   0.17 hr
        Time-series entries     :      6
        ...
        """
        ponding_time = result.get("ponding_time")
        ts = result.get("time_series", [])

        pt_str = f"{ponding_time:.4f} hr" if ponding_time is not None else "None (no ponding)"

        lines = [
            "Green-Ampt Infiltration Model Results",
            "======================================",
            f"Ponding Time            : {pt_str}",
            f"Time-series entries     : {len(ts):>6d}",
        ]

        if ts:
            first = ts[0]
            last = ts[-1]
            lines += [
                "",
                "First timestep:",
                f"  Time (hr)             : {first['time_hr']:>10.4f}",
                f"  Infiltration rate     : {first['infiltration_rate_mm_hr']:>10.4f} mm/hr",
                f"  Cumulative infilt.    : {first['cumulative_infiltration_mm']:>10.4f} mm",
                f"  Surface runoff        : {first['surface_runoff_mm']:>10.4f} mm",
                "",
                "Last timestep:",
                f"  Time (hr)             : {last['time_hr']:>10.4f}",
                f"  Infiltration rate     : {last['infiltration_rate_mm_hr']:>10.4f} mm/hr",
                f"  Cumulative infilt.    : {last['cumulative_infiltration_mm']:>10.4f} mm",
                f"  Surface runoff        : {last['surface_runoff_mm']:>10.4f} mm",
            ]

        return "\n".join(lines)

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _newton_raphson(
        self,
        F_prev: float,
        ke: float,
        t_elapsed: float,
        psi_dtheta: float,
    ) -> float:
        """
        Solve the implicit Green-Ampt equation for F(t) using Newton-Raphson.

        The implicit equation is:

            F = Ke * t + ψΔθ * ln(1 + F / (ψΔθ))

        Rewritten as a root-finding problem g(F) = 0:

            g(F)  = F - Ke * t - ψΔθ * ln(1 + F / (ψΔθ))
            g'(F) = 1 - ψΔθ / (F + ψΔθ)
                  = F / (F + ψΔθ)

        Newton-Raphson update:

            F_new = F_old - g(F_old) / g'(F_old)

        Parameters
        ----------
        F_prev : float
            Cumulative infiltration from the previous timestep (mm).
            Used as the initial guess.
        ke : float
            Effective hydraulic conductivity (mm/hr).
        t_elapsed : float
            Elapsed time (hours) since simulation start.
        psi_dtheta : float
            Product ψ × Δθ (mm).

        Returns
        -------
        float
            Converged cumulative infiltration F(t) in mm.

        Notes
        -----
        Convergence tolerance: 0.001 mm.
        Maximum iterations: 50.
        Initial guess: max(F_prev, ε) to avoid log(0) or division by zero.
        """
        # Initial guess: use previous F (or small epsilon to avoid singularity)
        F = max(F_prev, _EPSILON)

        for _ in range(_NR_MAX_ITER):
            # g(F) = F - Ke*t - ψΔθ * ln(1 + F/ψΔθ)
            g = F - ke * t_elapsed - psi_dtheta * math.log(1.0 + F / psi_dtheta)

            # g'(F) = F / (F + ψΔθ)
            g_prime = F / (F + psi_dtheta)

            # Guard against zero derivative (shouldn't happen for valid inputs)
            if abs(g_prime) < _EPSILON:
                break

            F_new = F - g / g_prime

            # Clamp to positive values (F must be > 0)
            F_new = max(F_new, _EPSILON)

            if abs(F_new - F) < _NR_TOLERANCE:
                return F_new

            F = F_new

        # Return best estimate after max iterations
        return F
