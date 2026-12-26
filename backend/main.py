
import os
import torch

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from model import TurbinePINN


app = FastAPI(title="AeroTwin PINN API")

# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

model = TurbinePINN().to(DEVICE)

MODEL_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "model.pth"
)

if os.path.exists(MODEL_PATH):
    model.load_state_dict(
        torch.load(MODEL_PATH, map_location=DEVICE)
    )
    model.eval()
    MODEL_LOADED = True
else:
    MODEL_LOADED = False


class PredictionInput(BaseModel):
    x: float
    y: float
    z: float
    t: float


@app.get("/")
def home():
    return {
        "project": "AeroTwin",
        "status": "Backend running",
        "model_loaded": MODEL_LOADED
    }


@app.post("/predict")
def predict_temperature(data: PredictionInput):

    if not MODEL_LOADED:
        return {
            "error": "Model not trained yet. Run train.py first."
        }

    coordinates = torch.tensor(
        [[data.x, data.y, data.z, data.t]],
        dtype=torch.float32,
        device=DEVICE
    )

    with torch.no_grad():
        temperature = model(coordinates).item()

    return {
        "temperature": temperature,
        "unit": "Kelvin",
        "coordinates": data.model_dump()
    }
