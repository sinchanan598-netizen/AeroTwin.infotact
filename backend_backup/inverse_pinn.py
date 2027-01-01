"""Week 3: recover thermal diffusivity from mock sensor data, then export frames.
Run: DDE_BACKEND=pytorch python inverse_pinn.py
Everything is non-dimensional: coordinates in [0,1], time in [0,1] (= your 10 s).
"""
import json, os
import numpy as np
import torch
import deepxde as dde
from scipy.special import erfc

dde.config.set_random_seed(42)
A_TRUE, T0 = 0.05, 0.05          # hidden value the network must discover

def exact(X):
    """Heat entering from the x=0 face; an exact solution of T_t = a * laplacian(T)."""
    x, t = X[:, 0:1], X[:, 3:4]
    return erfc(x / (2 * np.sqrt(A_TRUE * (t + T0))))

# Unknown parameter, learned as log(a) so it stays positive (initial guess 0.01)
log_a = dde.Variable(float(np.log(0.01)))

def pde(X, T):
    T_t = dde.grad.jacobian(T, X, i=0, j=3)
    lap = sum(dde.grad.hessian(T, X, i=d, j=d) for d in range(3))
    return T_t - torch.exp(log_a) * lap

geom = dde.geometry.Cuboid([0, 0, 0], [1, 1, 1])
geomtime = dde.geometry.GeometryXTime(geom, dde.geometry.TimeDomain(0, 1))

# Mock sensors: 30 fixed locations, 20 readings each, 1% noise
rng = np.random.default_rng(0)
pos = rng.uniform([0, 0, 0], [0.7, 1, 1], size=(30, 3))
times = np.linspace(0, 1, 20)
sensor_X = np.array([[*p, t] for p in pos for t in times])
sensor_T = exact(sensor_X) + rng.normal(0, 0.01, (len(sensor_X), 1))

bc = dde.icbc.DirichletBC(geomtime, exact, lambda X, on_b: on_b)
ic = dde.icbc.IC(geomtime, exact, lambda X, on_i: on_i)
obs = dde.icbc.PointSetBC(sensor_X, sensor_T, component=0)

data = dde.data.TimePDE(geomtime, pde, [bc, ic, obs],
                        num_domain=4000, num_boundary=1000, num_initial=500,
                        anchors=sensor_X)
net = dde.nn.FNN([4] + [64] * 4 + [1], "tanh", "Glorot uniform")
model = dde.Model(data, net)

weights = [1, 10, 10, 20]        # pde, boundary, initial, sensors
history = dde.callbacks.VariableValue([log_a], period=500,
                                      filename="log_a.dat", precision=6)
model.compile("adam", lr=1e-3, loss_weights=weights,
              external_trainable_variables=[log_a])
model.train(iterations=15000, callbacks=[history], display_every=500)
model.compile("L-BFGS", loss_weights=weights,
              external_trainable_variables=[log_a])
model.train(callbacks=[history])

a_found = float(torch.exp(log_a).detach().cpu())
print(f"a true={A_TRUE}, found={a_found:.5f}, "
      f"error={abs(a_found - A_TRUE) / A_TRUE:.2%}")

# Export 101 frames (0.1 s apart) for the slider
if os.path.exists("vertices.json"):
    v = np.array(json.load(open("vertices.json"))).reshape(-1, 3)
    v = (v - v.min(0)) / (v.max(0) - v.min(0))   # same [0,1] box as training
else:
    print("vertices.json not found: exporting random points instead")
    v = rng.uniform(0, 1, (2000, 3))

frames = []
for t in np.linspace(0, 1, 101):
    X = np.hstack([v, np.full((len(v), 1), t)])
    frames.append(np.round(model.predict(X)[:, 0], 4).tolist())
json.dump({"duration": 10, "frames": frames}, open("frames.json", "w"))
