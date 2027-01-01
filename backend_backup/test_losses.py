
import csv
import io
import torch

from model import TurbinePINN
from losses import compute_pinn_loss
from utils.collocation_points import generate_collocation_points


def load_temperature_data():

    coordinates = []
    temperatures = []

    with open(
        "backend/data/temperature_data.csv",
        newline="",
        encoding="utf-8-sig"
    ) as file:

        clean_lines = [
            line for line in file if line.strip()
        ]

        reader = csv.DictReader(
            io.StringIO("".join(clean_lines))
        )

        print("CSV columns detected:", reader.fieldnames)

        for row in reader:

            coordinates.append([
                float(row["x"]),
                float(row["y"]),
                float(row["z"]),
                float(row["t"])
            ])

            temperatures.append([
                float(row["temperature"])
            ])

    return (
        torch.tensor(coordinates, dtype=torch.float32),
        torch.tensor(temperatures, dtype=torch.float32)
    )


def test_losses():

    print("Starting combined PINN loss test...")

    model = TurbinePINN()

    data_coordinates, actual_temperatures = (
        load_temperature_data()
    )

    physics_coordinates = generate_collocation_points(
        count=5000
    )

    losses = compute_pinn_loss(
        model,
        data_coordinates,
        actual_temperatures,
        physics_coordinates
    )

    print("\nPINN Loss Results")

    for name, value in losses.items():
        print(name, ":", value.item())

    model.zero_grad()

    losses["total_loss"].backward()

    gradients_exist = any(
        parameter.grad is not None
        for parameter in model.parameters()
    )

    print("\nGradients calculated:", gradients_exist)

    assert gradients_exist

    print("\nCombined PINN loss test PASSED!")


if __name__ == "__main__":
    test_losses()
