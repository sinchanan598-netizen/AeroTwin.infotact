export default function About() {
  return (
    <section className="page about">
      <h1>How This Project Works</h1>

      <h2>Goal</h2>
      <p>A physics-informed neural network (PINN) learns how heat moves through a turbine blade and discovers an unknown material property from sensor data.</p>

      <h2>1. Heat equation</h2>
      <pre>∂T/∂t = a (∂²T/∂x² + ∂²T/∂y² + ∂²T/∂z²)</pre>
      <p>T is temperature, t is time, x, y, z are positions and a is thermal diffusivity. All values are scaled to 0–1; time 1 means 10 seconds. In this box, x runs along the blade chord from the leading edge.</p>

      <h2>2. Mock sensor data</h2>
      <pre>T(x, t) = erfc( x / (2 √(a (t + 0.05))) )</pre>
      <p>This exact solution describes heat entering from the leading edge. With a = 0.05, it gives 30 sensor positions × 20 readings, plus 1% random noise. There are no real sensors.</p>

      <h2>3. Neural network</h2>
      <p>Inputs are x, y, z and t; the output is T. There are 4 hidden layers of 64 neurons with tanh activation, built with DeepXDE and PyTorch.</p>

      <h2>4. Loss function</h2>
      <pre>Loss = 1·L_physics + 10·L_boundary + 10·L_initial + 20·L_sensor</pre>
      <p>Each term is a mean squared error. The physics term is ∂T/∂t − a∇²T, computed by automatic differentiation at 4,000 collocation points. Boundary and initial terms use 1,000 and 500 points.</p>

      <h2>5. Inverse discovery</h2>
      <p>The diffusivity is also trained, starting from 0.01. The network learns log(a), so a stays positive. Training uses Adam, then L-BFGS. The first full run (15,000 iterations) found a = 0.04977 against 0.05, an error of 0.47%.</p>

      <h2>6. Thermal conductivity</h2>
      <pre>α = a × L² / 10 s{"\n"}k = α × ρ × c</pre>
      <p>L is chord length, ρ density and c specific heat. With assumed values L = 0.05 m, ρ = 8190 kg/m³ and c = 435 J/(kg·K), k is about 44 W/(m·K). This reflects the mock data, not a real alloy.</p>

      <h2>7. Time playback</h2>
      <p>The trained network predicts every blade point at 101 times, 0.1 s apart, saved in frames.json. The slider colours the blade from blue (0) to red (1).</p>

      <h2>Demo values</h2>
      <pre>T = base + 100·e^(−((u − 0.15)/0.23)²) + 220·v + 45·sin(πv)</pre>
      <p>The temperature cards, profile chart and base temperature control use this simple formula, not the PINN. u is the chord position and v the height, both 0–1.</p>

      <h2>Limitations</h2>
      <p>The blade is treated as a stretched box, the sensor data is mock data, and the result is not validated against a real turbine blade.</p>

      <h2>How to run</h2>
      <pre>{`cd backend
$env:DDE_BACKEND="pytorch"
python inverse_pinn.py
Copy-Item frames.json ..\\public\\ -Force
cd ..
npm run dev`}</pre>
    </section>
  );
}
