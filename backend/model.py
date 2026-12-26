
import torch
import torch.nn as nn


class TurbinePINN(nn.Module):

    def __init__(self, input_features=4, hidden_features=64, output_features=1):
        super().__init__()

        self.network = nn.Sequential(
            nn.Linear(input_features, hidden_features),
            nn.Tanh(),

            nn.Linear(hidden_features, hidden_features),
            nn.Tanh(),

            nn.Linear(hidden_features, hidden_features),
            nn.Tanh(),

            nn.Linear(hidden_features, hidden_features),
            nn.Tanh(),

            nn.Linear(hidden_features, output_features)
        )

    def forward(self, coordinates):
        return self.network(coordinates)


if __name__ == "__main__":

    model = TurbinePINN()

    # Example input: x, y, z, t
    sample = torch.tensor([
        [0.1, 0.2, 0.3, 0.0],
        [0.4, 0.5, 0.6, 0.5],
        [0.7, 0.8, 0.9, 1.0]
    ], dtype=torch.float32)

    prediction = model(sample)

    print("Input coordinates:")
    print(sample)

    print("Predicted temperature:")
    print(prediction)
