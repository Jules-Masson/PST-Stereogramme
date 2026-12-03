"use strict";

async function loadImage(filename) {
    return new Promise((resolve, reject) => {
        const img = new window.Image();
        img.onload = () => {
            try {
                const canvas = document.createElement("canvas");
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0);
                const rawData = ctx.getImageData(0, 0, img.width, img.height).data;
                resolve({
                    width: img.width,
                    height: img.height,
                    data: rawData
                });
            } catch (err) {
                reject(err);
            }
        };
        img.onerror = () => resolve(null);
        img.src = filename;
    });
}

function saveJpeg(filename, img, quality) {
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    ctx.putImageData(new ImageData(img.data, img.width, img.height), 0, 0);
    const link = document.createElement("a");
    link.download = filename;
    link.href = canvas.toDataURL("image/jpeg", quality / 100);
    link.click();
}

function createWiderDepth(depthOriginal, patternWidth) {
    const numRepetitions = 10;
    let newWidth = patternWidth * numRepetitions;
    if (newWidth < depthOriginal.width * 1.5) {
        newWidth = Math.floor(depthOriginal.width * 1.5);
        newWidth = Math.floor((newWidth / patternWidth) + 1) * patternWidth;
    }

    const height = depthOriginal.height;
    const origWidth = depthOriginal.width;
    const data = new Uint8ClampedArray(newWidth * height * 4);
    const offsetX = Math.floor((newWidth - origWidth) / 2);

    for (let y = 0; y < height; y++) {
        const srcStart = y * origWidth * 4;
        const srcEnd = srcStart + origWidth * 4;
        const dstStart = (y * newWidth + offsetX) * 4;
        data.set(depthOriginal.data.subarray(srcStart, srcEnd), dstStart);
    }

    return {
        width: newWidth,
        height: height,
        data: data
    };
}

function findRoot(same, x) {
    let root = x;
    while (same[root] !== root) {
        root = same[root];
    }
    while (same[x] !== root) {
        const next = same[x];
        same[x] = root;
        x = next;
    }
    return root;
}

function generateStereogram(pattern, depth) {
    const width = depth.width;
    const height = depth.height;
    const patternWidth = pattern.width;
    const patternHeight = pattern.height;
    const patternData = pattern.data;
    const depthData = depth.data;
    const data = new Uint8ClampedArray(width * height * 4);

    const mu = 1.0 / 3.0;
    const separation = patternWidth;
    const maxS = Math.floor(separation * 1.5);
    const minS = Math.floor(separation * 0.5);
    const same = new Int32Array(width);

    for (let y = 0; y < height; y++) {
        for (let i = 0; i < width; i++) {
            same[i] = i;
        }

        const rowOffset = y * width;
        for (let x = width - 1; x >= 0; x--) {
            const dIdx = (rowOffset + x) * 4;
            const z = 1.0 - (depthData[dIdx] + depthData[dIdx + 1] + depthData[dIdx + 2]) / 765.0;
            let s = Math.floor(separation + separation * mu * z);
            if (s > maxS) s = maxS;
            if (s < minS) s = minS;

            const left = x - s;
            if (left >= 0) {
                const rootLeft = findRoot(same, left);
                const rootX = findRoot(same, x);
                if (rootLeft !== rootX) {
                    if (rootLeft < rootX) same[rootX] = rootLeft;
                    else same[rootLeft] = rootX;
                }
            }
        }

        const py = y % patternHeight;
        const patRowOffset = py * patternWidth;
        for (let x = 0; x < width; x++) {
            const root = findRoot(same, x);
            const dstIdx = (rowOffset + x) * 4;
            if (root < x && same[root] === root) {
                const srcIdx = (rowOffset + root) * 4;
                data[dstIdx] = data[srcIdx];
                data[dstIdx + 1] = data[srcIdx + 1];
                data[dstIdx + 2] = data[srcIdx + 2];
                data[dstIdx + 3] = 255;
            } else {
                const px = x % patternWidth;
                const patIdx = (patRowOffset + px) * 4;
                data[dstIdx] = patternData[patIdx];
                data[dstIdx + 1] = patternData[patIdx + 1];
                data[dstIdx + 2] = patternData[patIdx + 2];
                data[dstIdx + 3] = 255;
            }
        }
    }

    return { width, height, data };
}

async function main(patternFile, depthFile, output = "stereogram.jpg") {
    const pattern = await loadImage(URL.createObjectURL(patternFile));
    if (!pattern) {
        console.error("Cannot load pattern");
        return;
    }
    const depthOriginal = await loadImage(URL.createObjectURL(depthFile));
    if (!depthOriginal) {
        console.error("Cannot load depth map");
        return;
    }
    const depth = createWiderDepth(depthOriginal, pattern.width);
    const stereo = generateStereogram(pattern, depth);
    saveJpeg(output, stereo, 95);
}
