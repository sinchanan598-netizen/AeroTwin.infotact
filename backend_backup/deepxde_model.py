
import os
import numpy as np
import pandas as pd
import deepxde as dde

# Project paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATA_PATH = os.path.join(
    BASE_DIR, "data", "temperature_data.csv"
)

MODEL_PATH = os.path.join(
    BASE_DIR, "deepxde_trained_model"
)

# Temperature normalization
TEMPERATURE_REFERENCE = 400.0
TEMPERATURE_SCALE = 400.0

# Physics equation
ALPHA = 0.05


def heat_equation(inputs, temperature):

    dT_dt = dde.grad.jacobian(
        temperature, inputs, i=0, j=3
    )

    d2T_dx2 = dde.grad.hessian(
        temperature, inputs, component=0, i=0, j=0
    )

    d2T_dy2 = dde.grad.hessian(
        temperature, inputs, component=0, i=1, j=1
    )

    d2T_dz2 = dde.grad.hessian(
        temperature, inputs, component=0, i=2, j=2
    )

    return dT_dt - ALPHA * (
        d2T_dx2 + d2T_dy2 + d2T_dz2
    )


def create_deepxde_model():

    # Load actual temperature observations
    df = pd.read_csv(DATA_PATH)

    coordinates = df[
        ["x", "y", "z", "t"]
    ].to_numpy(dtype=np.float32)

    temperatures = df[
        ["temperature"]
    ].to_numpy(dtype=np.float32)

    # Normalize temperature
    temperatures = (
        temperatures - TEMPERATURE_REFERENCE
    ) / TEMPERATURE_SCALE

    # Spatial domain based on CSV ranges
    spatial_domain = dde.geometry.Cuboid(
        [
            float(df["x"].min()),
            float(df["y"].min()),
            float(df["z"].min())
        ],
        [
            float(df["x"].max()),
            float(df["y"].max()),
            float(df["z"].max())
        ]
    )

    time_domain = dde.geometry.TimeDomain(
        float(df["t"].min()),
        float(df["t"].max())
    )

    geometry = dde.geometry.GeometryXTime(
        spatial_domain,
        time_domain
    )

    # Actual temperature observations
    temperature_data = dde.icbc.PointSetBC(
        coordinates,
        temperatures,
        component=0
    )

    # Physics-informed training data
    data = dde.data.TimePDE(
        geometry,
        heat_equation,
        [temperature_data],
        num_domain=2000,
        num_boundary=100,
        num_initial=100
    )

    # Neural network
    network = dde.nn.FNN(
        [4, 64, 64, 64, 64, 1],
        "tanh",
        "Glorot normal"
    )

    model = dde.Model(data, network)

    return model


if __name__ == "__main__":

    print("Creating DeepXDE PINN model...")

    model = create_deepxde_model()

    model.compile(
        "adam",
        lr=0.001
    )

    print("Starting DeepXDE training...")

    model.train(iterations=1000)

    # Save trained DeepXDE model
    model.save(MODEL_PATH)

    print("\nDeepXDE training completed!")
    print("Model saved at:", MODEL_PATH)
