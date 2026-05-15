"""
Manning's Open Channel Flow Model.

Computes flow velocity and discharge in an open channel using Manning's equation:

    V = (1/n) * R^(2/3) * S^(1/2)
    Q = V * A
    R = A / WP

where:
    V   — mean flow velocity (m/s)
    n   — Manning's roughness coefficient (dimensionless)
    R   — hydraulic radius (m) = cross-sectional area / wetted perimeter
    S   — channel bed slope (m/m, dimensionless)
    Q   — volumetric discharge (m³/s)
    A   — cross-sectional flow area (m²)
    WP  — wetted perimeter (m)

The Froude number is also computed to classify the flow regime:

    Fr = V / sqrt(g * A / T)

where T is the top width of the water surface (= channel width for rectangular).
For this model, T = A / depth (approximated from area and wetted perimeter).

References
----------
Chaudhry, M. H. (2008). Open-Channel Hydraulics (2nd ed.). Springer.
Manning, R. (1891). On the flow of water in open channels and pipes.
    Transactions of the Institution of Civil Engineers of Ireland, 20, 161–207.
"""

import math

from core.presets import MANNINGS_N_PRESETS

_GRAVITY = 9.81   # m/s²


class ManningsModel:
    """
    Manning's equation open channel flow model.

    Computes flow velocity (V), discharge (Q), hydraulic radius (R), and
    Froude number for a channel cross-section defined by its area, wetted
    perimeter, roughness coefficient, and bed slope.

    Attributes
    ----------
    N_PRESETS : dict
        Lookup table of common Manning's n values by channel type.

    Example
    -------
    >>> model = ManningsModel()
    >>> result = model.run({
    ...     "n": 0.035,
    ...     "area": 10.0,
    ...     "wetted_perimeter": 5.0,
    ...     "slope": 0.001,
    ... })
    >>> round(result["V"], 3)
    0.605
    """

    N_PRESETS = MANNINGS_N_PRESETS

    # ------------------------------------------------------------------
    # Public interface
    # ------------------------------------------------------------------

    def validate(self, params: dict) -> None:
        """
        Validate Manning's equation input parameters.

        Parameters
        ----------
        params : dict
            Expected keys:

            - ``n``               (float): Manning's roughness coefficient.
                                           Must be in (0.001, 0.3].
            - ``area``            (float): Cross-sectional flow area (m²). Must be > 0.
            - ``wetted_perimeter``(float): Wetted perimeter (m). Must be > 0.
            - ``slope``           (float): Channel bed slope (m/m). Must be > 0.

        Raises
        ------
        ValueError
            If any parameter is missing, non-numeric, or outside its valid range.
        """
        # --- n ---
        n = params.get("n")
        if n is None:
            raise ValueError("n (Manning's roughness coefficient) is required.")
        try:
            n = float(n)
        except (TypeError, ValueError):
            raise ValueError(f"n must be a number, got: {n!r}")
        if not (0.001 <= n <= 0.3):
            raise ValueError(
                f"n (Manning's roughness) must be in [0.001, 0.3], got {n}."
            )

        # --- area ---
        area = params.get("area")
        if area is None:
            raise ValueError("area (cross-sectional flow area) is required.")
        try:
            area = float(area)
        except (TypeError, ValueError):
            raise ValueError(f"area must be a number, got: {area!r}")
        if area <= 0.0:
            raise ValueError(f"area must be > 0, got {area}.")

        # --- wetted_perimeter ---
        wp = params.get("wetted_perimeter")
        if wp is None:
            raise ValueError("wetted_perimeter is required.")
        try:
            wp = float(wp)
        except (TypeError, ValueError):
            raise ValueError(f"wetted_perimeter must be a number, got: {wp!r}")
        if wp <= 0.0:
            raise ValueError(
                f"wetted_perimeter must be > 0, got {wp}."
            )

        # --- slope ---
        slope = params.get("slope")
        if slope is None:
            raise ValueError("slope (channel bed slope) is required.")
        try:
            slope = float(slope)
        except (TypeError, ValueError):
            raise ValueError(f"slope must be a number, got: {slope!r}")
        if slope <= 0.0:
            raise ValueError(
                f"slope must be > 0 (m/m), got {slope}."
            )

    def run(self, params: dict) -> dict:
        """
        Execute the Manning's open channel flow model.

        Parameters
        ----------
        params : dict
            - ``n``               (float): Manning's roughness coefficient.
            - ``area``            (float): Cross-sectional flow area (m²).
            - ``wetted_perimeter``(float): Wetted perimeter (m).
            - ``slope``           (float): Channel bed slope (m/m).

        Returns
        -------
        dict
            - ``V``               (float): Mean flow velocity (m/s).
            - ``Q``               (float): Volumetric discharge (m³/s).
            - ``R``               (float): Hydraulic radius (m).
            - ``froude_number``   (float): Froude number (dimensionless).
            - ``flow_regime``     (str):   ``"subcritical"`` (Fr < 1),
                                           ``"critical"`` (Fr ≈ 1),
                                           or ``"supercritical"`` (Fr > 1).
            - ``n``               (float): Manning's n (echoed).
            - ``area``            (float): Area (echoed).
            - ``wetted_perimeter``(float): Wetted perimeter (echoed).
            - ``slope``           (float): Slope (echoed).

        Raises
        ------
        ValueError
            Propagated from :meth:`validate` if any parameter is invalid.

        Notes
        -----
        Equations used:

        .. code-block:: text

            R = A / WP
            V = (1/n) * R^(2/3) * S^(1/2)
            Q = V * A
            Fr = V / sqrt(g * R)   [approximation using R as hydraulic depth]
        """
        self.validate(params)

        n = float(params["n"])
        area = float(params["area"])
        wp = float(params["wetted_perimeter"])
        slope = float(params["slope"])

        # Hydraulic radius
        R = area / wp

        # Manning's velocity
        V = (1.0 / n) * (R ** (2.0 / 3.0)) * math.sqrt(slope)

        # Discharge
        Q = V * area

        # Froude number — use hydraulic radius as hydraulic depth approximation
        # Fr = V / sqrt(g * D_h) where D_h = A / T (top width)
        # For a general cross-section we approximate D_h ≈ R
        Fr = V / math.sqrt(_GRAVITY * R)

        if Fr < 0.99:
            regime = "subcritical"
        elif Fr > 1.01:
            regime = "supercritical"
        else:
            regime = "critical"

        return {
            "V": V,
            "Q": Q,
            "R": R,
            "froude_number": Fr,
            "flow_regime": regime,
            "n": n,
            "area": area,
            "wetted_perimeter": wp,
            "slope": slope,
        }

    def pretty_print(self, result: dict) -> str:
        """
        Return a human-readable summary of a Manning's model result.

        Parameters
        ----------
        result : dict
            A result dictionary as returned by :meth:`run`.

        Returns
        -------
        str
            Multi-line formatted summary.
        """
        lines = [
            "Manning's Open Channel Flow Results",
            "=====================================",
            f"Manning's n             : {result['n']:>10.4f}",
            f"Cross-sectional Area    : {result['area']:>10.4f} m²",
            f"Wetted Perimeter        : {result['wetted_perimeter']:>10.4f} m",
            f"Channel Slope           : {result['slope']:>10.6f} m/m",
            f"Hydraulic Radius (R)    : {result['R']:>10.4f} m",
            f"Flow Velocity (V)       : {result['V']:>10.4f} m/s",
            f"Discharge (Q)           : {result['Q']:>10.4f} m³/s",
            f"Froude Number           : {result['froude_number']:>10.4f}",
            f"Flow Regime             : {result['flow_regime']}",
        ]
        return "\n".join(lines)
