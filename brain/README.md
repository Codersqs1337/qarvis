# Core brain

The animated 3D brain at the centre of Qarvis: fine white points over faint clear glass, on black,
drawn live with three.js. It is the visual only; abilities get connected to it later.

    npm install
    npm start        # then open http://127.0.0.1:8123

| File | What it does |
|---|---|
| `src/main.ts` | Scene, opening sequence, controls |
| `src/shape.ts` | Grows the folds and lobes |
| `src/shaders.ts` | Points of light, clear glass shell, tap signals |
| `src/bloom.ts` | Glow |
| `src/title.ts` | 3D title |
| `src/util.ts` | Shared helpers |
