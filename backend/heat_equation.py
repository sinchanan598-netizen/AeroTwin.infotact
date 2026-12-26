
import torch

# Material properties
THERMAL_CONDUCTIVITY = 20.0
DENSITY = 8000.0
SPECIFIC_HEAT = 500.0
HEAT_SOURCE = 0.0


def heat_equation_residual(model, coordinates):

    # Enable gradient calculation
    coordinates = (
        coordinates.clone()
        .detach()
        .requires_grad_(True)
    )

    temperature = model(coordinates)

    # First derivatives
    gradients = torch.autograd.grad(
        temperature,
        coordinates,
        grad_outputs=torch.ones_like(temperature),
        create_graph=True
    )[0]

    dT_dx = gradients[:, 0:1]
    dT_dy = gradients[:, 1:2]
    dT_dz = gradients[:, 2:3]
    dT_dt = gradients[:, 3:4]

    # Second derivatives
    d2T_dx2 = torch.autograd.grad(
        dT_dx,
        coordinates,
        grad_outputs=torch.ones_like(dT_dx),
        create_graph=True
    )[0][:, 0:1]

    d2T_dy2 = torch.autograd.grad(
        dT_dy,
        coordinates,
        grad_outputs=torch.ones_like(dT_dy),
        create_graph=True
    )[0][:, 1:2]

    d2T_dz2 = torch.autograd.grad(
        dT_dz,
        coordinates,
        grad_outputs=torch.ones_like(dT_dz),
        create_graph=True
    )[0][:, 2:3]

    # Laplacian
    laplacian = (
        d2T_dx2 + d2T_dy2 + d2T_dz2
    )

    # Thermal diffusivity
    alpha = THERMAL_CONDUCTIVITY / (
        DENSITY * SPECIFIC_HEAT
    )

    # Normalized heat equation residual
    residual = (
        dT_dt
        - alpha * laplacian
        - HEAT_SOURCE / (DENSITY * SPECIFIC_HEAT)
    )

    return residual
