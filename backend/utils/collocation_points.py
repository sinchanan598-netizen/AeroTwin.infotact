
import torch


def generate_collocation_points(
    count=5000,
    device="cpu"
):
    """
    Generate random space-time collocation points.

    Inputs:
        x, y, z: Normalized spatial coordinates [0, 1]
        t: Normalized time coordinate [0, 1]

    Output:
        Tensor with shape (count, 4)
    """

    points = torch.rand(
        count,
        4,
        dtype=torch.float32,
        device=device
    )

    return points


if __name__ == "__main__":

    DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

    points = generate_collocation_points(
        count=5000,
        device=DEVICE
    )

    print("Collocation points generated successfully!")
    print("Shape:", points.shape)
    print("First five points:")
    print(points[:5])
    print("Minimum:", points.min().item())
    print("Maximum:", points.max().item())
