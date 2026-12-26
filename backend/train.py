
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


def train():

    print("Device:", DEVICE)

    # Load temperature dataset
    data = pd.read_csv(DATA_PATH)

    x = torch.tensor(
        data[["x", "y", "z", "t"]].values,
        dtype=torch.float32,
        device=DEVICE
    )

    y = torch.tensor(
        data[["temperature"]].values,
        dtype=torch.float32,
        device=DEVICE
    )

    # Create PyTorch neural network
    model = TurbinePINN().to(DEVICE)

    optimizer = torch.optim.Adam(
        model.parameters(),
        lr=LEARNING_RATE
    )

    # Generate collocation points
    collocation_points = generate_collocation_points(
        COLLOCATION_COUNT,
        DEVICE
    )

    data_loss_function = nn.MSELoss()

    print("Starting PINN training...")

    for epoch in range(EPOCHS):

        optimizer.zero_grad()

        # Temperature prediction loss
        predictions = model(x)

        data_loss = data_loss_function(
            predictions,
            y
        )

        # Physics-based loss
        residual = heat_equation_residual(
            model,
            collocation_points
        )

        physics_loss = torch.mean(residual ** 2)

        # Combined loss
        total_loss = data_loss + physics_loss

        total_loss.backward()

        optimizer.step()

        if (epoch + 1) % 100 == 0:

            print(
                f"Epoch [{epoch + 1}/{EPOCHS}] "
                f"Data Loss: {data_loss.item():.6f} "
                f"Physics Loss: {physics_loss.item():.6f} "
                f"Total Loss: {total_loss.item():.6f}"
            )

    # Save trained model
    torch.save(
        model.state_dict(),
        MODEL_PATH
    )

    print("Training completed!")
    print("Model saved at:", MODEL_PATH)


if __name__ == "__main__":
    train()
