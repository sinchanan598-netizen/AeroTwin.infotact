
import torch

from model import TurbinePINN
from heat_equation import (
    heat_equation_residual,
    ALPHA_DIMENSIONLESS
)


def test_heat_equation():

    print("Starting heat-equation validation...")

    # Initialize the existing PINN
    model = TurbinePINN()

    # Generate 128 test coordinates
    coordinates = torch.rand(
        128,
        4,
        dtype=torch.float32
    )

    # Calculate physics residual
    residual = heat_equation_residual(
        model,
        coordinates
    )

    # Verification
    print("\nValidation Results")
    print("-------------------------")

    print("Input shape:", coordinates.shape)
    print("Residual shape:", residual.shape)

    print(
        "Dimensionless diffusivity:",
        ALPHA_DIMENSIONLESS
    )

    print(
        "Mean absolute residual:",
        residual.abs().mean().item()
    )

    print(
        "Maximum absolute residual:",
        residual.abs().max().item()
    )

    print(
        "All residuals finite:",
        torch.isfinite(residual).all().item()
    )

    assert residual.shape == (128, 1)
    assert torch.isfinite(residual).all()

    print("\nHeat-equation validation PASSED!")


if __name__ == "__main__":
    test_heat_equation()
