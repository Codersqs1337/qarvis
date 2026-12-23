# Core brain

The animated 3D brain at the centre of Qarvis: transparent white glass on black,
drawn live with three.js. It is the visual only; abilities get connected to it later.

    npm install
    npm start        # then open http://127.0.0.1:8123

| File | What it does |
|---|---|
| `src/main.ts` | Scene, opening sequence, controls |
| `src/shape.ts` | Grows the folds and lobes |
| `src/fibres.ts` | Nerve fibres and the bridge between the halves |
| `src/shaders.ts` | Glass, pulses, sparks, incoming particles |
| `src/bloom.ts` | Glow |
| `src/title.ts` | 3D title |
| `src/util.ts` | Shared helpers |
