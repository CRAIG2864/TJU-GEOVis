# Real Backend (Node.js + UMAP)

This backend implements the "MAP" (Manifold Approximation and Projection) requirement by:
1. Downloading the real **Fashion-MNIST** dataset.
2. Parsing the binary IDX format.
3. Running the **UMAP** algorithm (via `umap-js`) to generate real 2D embeddings.
4. Serving the coordinate data and raw pixels to the frontend.

## Setup

1. Open this folder in terminal:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run server:
   ```bash
   node index.js
   ```

## Troubleshooting
- The first run will download data, which might take a few seconds.
- UMAP in JavaScript is slower than Python. We limited samples to 1000 for smooth demonstration. You can increase `N_SAMPLES` in `index.js`.
