const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const zlib = require('zlib');
const { UMAP } = require('umap-js');

const app = express();
app.use(cors());

const PORT = 8000;
const DATA_DIR = path.join(__dirname, 'data');
const N_SAMPLES = 1000; // 处理样本数 (NodeJS做UMAP比较慢，限制在1000-2000体验较好)

// Fashion-MNIST URLs
const BASE_URL = 'http://fashion-mnist.s3-website.eu-central-1.amazonaws.com/';
const FILES = {
    images: 'train-images-idx3-ubyte.gz',
    labels: 'train-labels-idx1-ubyte.gz'
};

const CLASS_NAMES = [
  "T-shirt/top", "Trouser", "Pullover", "Dress", "Coat", 
  "Sandal", "Shirt", "Sneaker", "Bag", "Ankle boot"
];

// 缓存计算结果
let CACHED_RESULT = null;

// --- Helper: Download File ---
async function downloadFile(filename) {
    const filePath = path.join(DATA_DIR, filename);
    if (fs.existsSync(filePath)) {
        console.log(`File ${filename} exists.`);
        return;
    }
    console.log(`Downloading ${filename}...`);
    const writer = fs.createWriteStream(filePath);
    const response = await axios({
        url: BASE_URL + filename,
        method: 'GET',
        responseType: 'stream'
    });
    response.data.pipe(writer);
    return new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
    });
}

// --- Helper: Parse IDX Format ---
function parseImages(buffer, n) {
    // Magic: 4 bytes, Count: 4 bytes, Rows: 4 bytes, Cols: 4 bytes
    const count = buffer.readUInt32BE(4);
    const rows = buffer.readUInt32BE(8);
    const cols = buffer.readUInt32BE(12);
    const imageSize = rows * cols; // 28*28 = 784
    
    const images = [];
    let offset = 16;
    
    const limit = Math.min(n, count);
    
    for (let i = 0; i < limit; i++) {
        const img = [];
        for (let j = 0; j < imageSize; j++) {
            img.push(buffer.readUInt8(offset++));
        }
        images.push(img);
    }
    return images; // Array of [784]
}

function parseLabels(buffer, n) {
    // Magic: 4 bytes, Count: 4 bytes
    const count = buffer.readUInt32BE(4);
    const labels = [];
    let offset = 8;
    const limit = Math.min(n, count);
    
    for (let i = 0; i < limit; i++) {
        labels.push(buffer.readUInt8(offset++));
    }
    return labels;
}

// --- Helper: Simple Feature Extraction (Pooling 784 -> 16) ---
// Min, Max pooling or Average pooling per block to get 16 dims for Parallel Coordinates
function reduceDimensionality(pixels, gridSize=4) {
    // 28x28 -> 4x4 grid (roughly 7x7 pixels per block)
    const features = [];
    const blockSize = 7; 
    
    for(let r=0; r<gridSize; r++) {
        for(let c=0; c<gridSize; c++) {
            let sum = 0;
            let count = 0;
            for(let y=r*blockSize; y<(r+1)*blockSize; y++) {
                for(let x=c*blockSize; x<(c+1)*blockSize; x++) {
                    if(y<28 && x<28) {
                        sum += pixels[y*28 + x];
                        count++;
                    }
                }
            }
            // Normalize 0-1
            features.push((sum/count)/255);
        }
    }
    return features;
}

// --- Main Pipeline ---
async function prepareData() {
    if (CACHED_RESULT) return CACHED_RESULT;
    
    // 1. Ensure Data
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
    await downloadFile(FILES.images);
    await downloadFile(FILES.labels);

    // 2. Read & Gunzip
    console.log("Reading data...");
    const imgBuf = zlib.gunzipSync(fs.readFileSync(path.join(DATA_DIR, FILES.images)));
    const lblBuf = zlib.gunzipSync(fs.readFileSync(path.join(DATA_DIR, FILES.labels)));

    // 3. Parse Samples
    console.log(`Parsing ${N_SAMPLES} samples...`);
    const rawImages = parseImages(imgBuf, N_SAMPLES);
    const rawLabels = parseLabels(lblBuf, N_SAMPLES);

    // 4. Feature Extraction for ParCoords
    const features16 = rawImages.map(px => reduceDimensionality(px));

    // 5. Run UMAP
    // Normalize Data for UMAP (0-1)
    const normalizedData = rawImages.map(img => img.map(v => v/255));
    
    console.log("Running UMAP (This may take a while in JS)...");
    const umap = new UMAP({
        nNeighbors: 15,
        minDist: 0.1,
        nComponents: 2,
        spread: 1.0,
    });
    
    const embedding = umap.fit(normalizedData);
    console.log("UMAP Complete.");

    // 6. Format Output
    CACHED_RESULT = rawImages.map((px, i) => ({
        id: i,
        label: rawLabels[i],
        labelName: CLASS_NAMES[rawLabels[i]],
        x: embedding[i][0],
        y: embedding[i][1],
        features: features16[i], // For Parallel Coords
        pixels: px // For Image Grid (Full 784)
    }));

    return CACHED_RESULT;
}

// --- Routes ---

app.get('/api/data', async (req, res) => {
    try {
        const data = await prepareData();
        res.json({
            points: data,
            meta: {
                n_samples: N_SAMPLES,
                classes: CLASS_NAMES,
                algorithm: "UMAP (JS Implementation)"
            }
        });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

app.listen(PORT, () => {
    console.log(`Real Backend Server running on http://localhost:${PORT}`);
    // Trigger preparation immediately on start
    prepareData().catch(console.error);
});
