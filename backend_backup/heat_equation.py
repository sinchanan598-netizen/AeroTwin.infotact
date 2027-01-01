
import torch

# Illustrative turbine material properties
THERMAL_CONDUCTIVITY = 20.0
DENSITY = 8000.0
SPECIFIC_HEAT = 500.0

# Physical reference scales
LENGTH_SCALE = 0.1       # metres
TIME_SCALE = 100.0       # seconds

# Thermal diffusivity
ALPHA_PHYSICAL = (
    THERMAL_CONDUCTIVITY /
    (DENSITY * SPECIFIC_HEAT)
)

# Dimensionless thermal diffusivity
ALPHA_DIMENSIONLESS = (
    ALPHA_PHYSICAL * TIME_SCALE /
    (LENGTH_SCALE ** 2)
)


def heat_equation_residual(model, coordinates):

    coordinates = (
        coordinates.clone()
        .detach()
        .requires_grad_(True)
    )

    temperature = model(coordinates)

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

    laplacian = (
        d2T_dx2 +
        d2T_dy2 +
        d2T_dz2
    )

    # Dimensionless transient heat equation
    residual = (
        dT_dt -
        ALPHA_DIMENSIONLESS * laplacian
    )

    return residual
