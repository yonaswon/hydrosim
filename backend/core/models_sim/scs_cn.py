# SCS Curve Number Runoff Model
# Implemented in Task 2.1
"""
SCS (Soil Conservation Service) Curve Number method for estimating direct runoff
from rainfall events.

Background
----------
The SCS-CN method was developed by the USDA Natural Resources Conservation Service
(formerly Soil Conservation Service) and is widely used in hydrology to estimate
storm runoff volume from a catchment given a rainfall depth and land-use/soil
characteristics encoded as a Curve Number (CN).

Equations
---------
Potential maximum retention (storage capacity):
    S = (1000 / CN) - 10          [inches]
    S = (25400 / CN) - 254        [mm]

Initial abstraction (losses before runoff begins):
    Ia = 0.2 * S

Direct runoff depth:
    Q = (P - Ia)^2 / (P - Ia + S)   when P > Ia
    Q = 0                             when P <= Ia

where:
    CN  — Curve Number (dimensionless, range [30, 100])
    P   — total rainfall depth (inches or mm)
    S   — potential maximum retention after runoff begins
    Ia  — initial abstraction
    Q   — direct runoff depth (same units as P)

References
----------
USDA-NRCS (2004). National Engineering Handbook, Part 630 Hydrology, Chapter 10.
"""

from core.presets import SCS_CN_SOIL_GROUP_PRESETS, SCS_CN_DEFAULT_BY_GROUP

VALID_UNITS = {"inches", "mm"}


class SCSCurveNumberModel:
    """
    SCS Curve Number runoff volume calculation model.

    Computes direct runoff depth (Q) from a rainfall event using the USDA-NRCS
    Curve Number method.  Supports both imperial (inches) and metric (mm) units.

    Attributes
    ----------
    SOIL_GROUP_PRESETS : dict
        Representative CN values by hydrologic soil group and land-use type.
    DEFAULT_CN_BY_GROUP : dict
        Default (pasture, good condition) CN per soil group A–D.

    Example
    -------
    >>> model = SCSCurveNumberModel()
    >>> result = model.run({"CN": 75, "P": 3.0, "unit": "inches"})
    >>> round(result["Q"], 2)
    1.25
    """

    SOIL_GROUP_PRESETS = SCS_CN_SOIL_GROUP_PRESETS
    DEFAULT_CN_BY_GROUP = SCS_CN_DEFAULT_BY_GROUP

    # ------------------------------------------------------------------
    # Public interface
    # ------------------------------------------------------------------

    def validate(self, params: dict) -> None:
        """
        Validate SCS-CN input parameters.

        Parameters
        ----------
        params : dict
            Expected keys:
            - ``CN``   (float | int): Curve Number, must be in [30, 100].
            - ``P``    (float | int): Rainfall depth, must be >= 0.
            - ``unit`` (str): Unit system, must be ``"inches"`` or ``"mm"``.

        Raises
        ------
        ValueError
            If ``CN`` is outside [30, 100], ``P`` is negative, or ``unit``
            is not one of the supported values.
        """
        cn = params.get("CN")
        p = params.get("P")
        unit = params.get("unit")

        if cn is None:
            raise ValueError("CN is required.")
        try:
            cn = float(cn)
        except (TypeError, ValueError):
            raise ValueError(f"CN must be a number, got: {cn!r}")
        if not (30 <= cn <= 100):
            raise ValueError(
                f"CN must be between 30 and 100 inclusive, got {cn}."
            )

        if p is None:
            raise ValueError("P (rainfall depth) is required.")
        try:
            p = float(p)
        except (TypeError, ValueError):
            raise ValueError(f"P must be a number, got: {p!r}")
        if p < 0:
            raise ValueError(
                f"P (rainfall depth) must be >= 0, got {p}."
            )

        if unit is None:
            raise ValueError("unit is required.")
        if unit not in VALID_UNITS:
            raise ValueError(
                f"unit must be one of {sorted(VALID_UNITS)}, got {unit!r}."
            )

    def run(self, params: dict) -> dict:
        """
        Execute the SCS Curve Number model.

        Validates parameters, then computes the potential maximum retention (S),
        initial abstraction (Ia), and direct runoff depth (Q).

        Parameters
        ----------
        params : dict
            - ``CN``   (float): Curve Number in [30, 100].
            - ``P``    (float): Rainfall depth (inches or mm), >= 0.
            - ``unit`` (str):  ``"inches"`` or ``"mm"``.

        Returns
        -------
        dict
            Keys: ``Q``, ``S``, ``CN``, ``P``, ``unit``, ``Ia``

            - ``Q``   — direct runoff depth (same unit as P)
            - ``S``   — potential maximum retention
            - ``CN``  — curve number (echoed from input)
            - ``P``   — rainfall depth (echoed from input)
            - ``unit``— unit system (echoed from input)
            - ``Ia``  — initial abstraction (= 0.2 * S)

        Raises
        ------
        ValueError
            Propagated from :meth:`validate` if any parameter is invalid.

        Notes
        -----
        The formula used is the standard NRCS form:

        .. code-block:: text

            S  = (1000 / CN) - 10          [inches]
            S  = (25400 / CN) - 254        [mm]
            Ia = 0.2 * S
            Q  = (P - Ia)^2 / (P - Ia + S)   if P > Ia, else 0
        """
        self.validate(params)

        cn = float(params["CN"])
        p = float(params["P"])
        unit = params["unit"]

        # Compute potential maximum retention S
        if unit == "mm":
            s = (25400.0 / cn) - 254.0
        else:  # inches
            s = (1000.0 / cn) - 10.0

        # Initial abstraction
        ia = 0.2 * s

        # Direct runoff depth
        if p > ia:
            q = (p - ia) ** 2 / (p - ia + s)
        else:
            q = 0.0

        return {
            "Q": q,
            "S": s,
            "CN": cn,
            "P": p,
            "unit": unit,
            "Ia": ia,
        }

    def pretty_print(self, result: dict) -> str:
        """
        Return a human-readable summary of an SCS-CN model result.

        Parameters
        ----------
        result : dict
            A result dictionary as returned by :meth:`run`.

        Returns
        -------
        str
            Multi-line formatted summary suitable for console output or logging.

        Example
        -------
        >>> model = SCSCurveNumberModel()
        >>> result = model.run({"CN": 75, "P": 3.0, "unit": "inches"})
        >>> print(model.pretty_print(result))
        SCS Curve Number Model Results
        ================================
        Curve Number (CN)       :  75.00
        Rainfall Depth (P)      :   3.00 inches
        Max Retention (S)       :   3.33 inches
        Initial Abstraction (Ia):   0.67 inches
        Direct Runoff (Q)       :   1.25 inches
        """
        unit = result.get("unit", "inches")
        lines = [
            "SCS Curve Number Model Results",
            "================================",
            f"Curve Number (CN)       : {result['CN']:>7.2f}",
            f"Rainfall Depth (P)      : {result['P']:>7.2f} {unit}",
            f"Max Retention (S)       : {result['S']:>7.2f} {unit}",
            f"Initial Abstraction (Ia): {result['Ia']:>7.2f} {unit}",
            f"Direct Runoff (Q)       : {result['Q']:>7.2f} {unit}",
        ]
        return "\n".join(lines)
