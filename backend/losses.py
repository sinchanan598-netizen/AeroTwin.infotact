
import torch
import torch.nn.functional as F

from heat_equation import heat_equation_residual


def compute_pinn_loss(
    model,
    data_coordinates,
    actual_temperatures,
    physics_coordinates,
    physics_weight=1.0,
    temperature_scale=1000.0
):
    """
    Calculate combined data-driven and physics-driven PINN loss.

    Args:
        model: TurbinePINN neural network
        data_coordinates: Measured x, y, z, t coordinates
        actual_temperatures: Measured temperatures
        physics_coordinates: Collocation points
        physics_weight: Weight assigned to physics loss
        temperature_scale: Temperature normalization scale

    Returns:
        Dictionary containing individual and total losses.
    """

    # Predict temperatures at measurement locations
    predicted_temperatures = model(data_coordinates)

    # Normalize temperature errors
    data_loss = F.mse_loss(
        predicted_temperatures / temperature_scale,
        actual_temperatures / temperature_scale
    )

    # Calculate heat-equation residual
    residual = heat_equation_residual(
        model,
        physics_coordinates
    )

    # Normalize physics residual
    physics_loss = torch.mean(
        (residual / temperature_scale) ** 2
    )

    # Combined PINN objective
    total_loss = (
        data_loss +
        physics_weight * physics_loss
    )

    return {
        "total_loss": total_loss,
        "data_loss": data_loss,
        "physics_loss": physics_loss
    }
