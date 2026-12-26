
import os
import torch
import pandas as pd
import torch.nn as nn

from model import TurbinePINN
from heat_equation import heat_equation_residual
from utils.collocation_points import generate_collocation_points


# Training configuration
EPOCHS = 1000
LEARNING_RATE = 0.001
COLLOCATION_COUNT = 2000

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATA_PATH = os.path.join(
    BASE_DIR, "data", "temperature_data.csv"
)

MODEL_PATH = os.path.join(
    BASE_DIR, "model.pth"
)

# Temperature normalization
TEMPERATURE_REFERENCE = 400.0
TEMPERATURE_SCALE = 400.0


def train():

    print("Device:", DEVICE)

    # Load dataset
    data = pd.read_csv(DATA_PATH)

    # Check required columns
    required_columns = [
        "x", "y", "z", "t", "temperature"
    ]

    if not all(col in data.columns for col in required_columns):
        raise ValueError("Dataset is missing required columns.")

    if data.empty:
        raise ValueError("Temperature dataset is empty.")

    # Input coordinates
    x = torch.tensor(
        data[["x", "y", "z", "t"]].values,
        dtype=torch.float32,
        device=DEVICE
    )

    # Convert Kelvin to normalized temperature
    temperature_kelvin = torch.tensor(
        data[["temperature"]].values,
        dtype=torch.float32,
        device=DEVICE
    )

    y = (
        temperature_kelvin - TEMPERATURE_REFERENCE
    ) / TEMPERATURE_SCALE

    # Create neural network
    model = TurbinePINN().to(DEVICE)

    optimizer = torch.optim.Adam(
        model.parameters(),
        lr=LEARNING_RATE
    )

    # Generate physics collocation points
    collocation_points = generate_collocation_points(
        COLLOCATION_COUNT,
        DEVICE
    )

    data_loss_function = nn.MSELoss()

    physics_weight = 1.0

    print("Training dataset size:", len(data))
    print("Collocation points:", COLLOCATION_COUNT)
    print("Starting normalized PINN training...")

    for epoch in range(EPOCHS):

        model.train()
        optimizer.zero_grad()

        # Data loss
        predictions = model(x)

        data_loss = data_loss_function(
            predictions,
            y
        )

        # Physics loss
        residual = heat_equation_residual(
            model,
            collocation_points
        )

        physics_loss = torch.mean(
            residual ** 2
        )

        # Combined loss
        total_loss = (
            data_loss +
            physics_weight * physics_loss
        )

        # Backpropagation
        total_loss.backward()

        torch.nn.utils.clip_grad_norm_(
            model.parameters(),
            max_norm=1.0
        )

        optimizer.step()

        # Display training progress
        if (epoch + 1) % 100 == 0:

            print(
                f"Epoch [{epoch + 1}/{EPOCHS}] "
                f"Data Loss: {data_loss.item():.6e} "
                f"Physics Loss: {physics_loss.item():.6e} "
                f"Total Loss: {total_loss.item():.6e}"
            )

    # Evaluate training data
    model.eval()

    with torch.no_grad():

        normalized_predictions = model(x)

        predicted_kelvin = (
            normalized_predictions * TEMPERATURE_SCALE
            + TEMPERATURE_REFERENCE
        )

        rmse = torch.sqrt(
            torch.mean(
                (predicted_kelvin - temperature_kelvin) ** 2
            )
        )

    # Save model weights
    torch.save(
        model.state_dict(),
        MODEL_PATH
    )

    print("\nTraining completed!")
    print("Final data loss:", data_loss.item())
    print("Final physics loss:", physics_loss.item())
    print("Training RMSE:", rmse.item(), "K")
    print("Model saved at:", MODEL_PATH)


if __name__ == "__main__":
    train()
