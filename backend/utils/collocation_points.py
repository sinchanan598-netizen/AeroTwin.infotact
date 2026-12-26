
import torch


def generate_collocation_points(
    number_of_points=5000,
    device="cpu"
):
    """
    Generate random x, y, z, t coordinates.

    Coordinates are normalized between 0 and 1.
    """

    points = torch.rand(
        number_of_points,
        4,
        dtype=torch.float32,
        device=device
    )

    return points


if __name__ == "__main__":

    points = generate_collocation_points(5000)

    print("Collocation points generated:", points.shape)
    print("First five points:")
    print(points[:5])

    print("Minimum:", points.min().item())
    print("Maximum:", points.max().item())
