interface RGB {
    r : number;
    g : number;
    b : number;
}

interface Image {
    width : number;
    height : number;
    data : RGB[];
}

async function loadImage(filename: string): Promise<Image | null>
{
    return new Promise((resolve, reject) =>
    {
        const img = new window.Image();

        img.onload = () => 
            {
                try {
                    const canvas = document.createElement("canvas");
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext("2d")!;
                    ctx.drawImage(img, 0, 0);
                    const rawData = ctx.getImageData(0, 0, img.width, img.height).data;

                    const pixels: RGB[] = [];
                    for (let i = 0; i < img.width * img.height; i++)
                    {
                        pixels.push(
                        {
                            r: rawData[i * 4 + 0],
                            g: rawData[i * 4 + 1],
                            b: rawData[i * 4 + 2],
                        }
                    );
                    }
                    resolve({
                        width: img.width,
                        height: img.height,
                        data: pixels
                    });
                } catch (err) {
                    reject(err);
                }
            }
        img.onerror = () => resolve(null);
        img.src = filename;
    });

}

function saveJpeg(filename: string, img: Image, quality: number): void
{
    const data = new Uint8Array(img.width * img.height * 3);
    for (let i = 0; i < img.width * img.height; i++)
    {
        data[i * 3 + 0] = img.data[i].r;
        data[i * 3 + 1] = img.data[i].g;
        data[i * 3 + 2] = img.data[i].b;
    }

    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d")!;

    const rgba = new Uint8ClampedArray(img.width * img.height * 4);
    for (let i = 0; i < img.width * img.height; i++)
    {
        rgba[i * 4 + 0] = img.data[i].r;
        rgba[i * 4 + 1] = img.data[i].g;
        rgba[i * 4 + 2] = img.data[i].b;
        rgba[i * 4 + 3] = 255;
    }
    ctx.putImageData(new ImageData(rgba, img.width, img.height), 0, 0);

    const link = document.createElement("a");
    link.download = filename;
    link.href = canvas.toDataURL("image/jpeg", quality / 100);
    link.click();
}

function createWiderDepth(deathOriginal: Image, patternWidth: number): Image
{
    const numRepetitions = 10;
    let newWidth = patternWidth * numRepetitions;
    if (newWidth < deathOriginal.width * 1.5)
    {
        newWidth = Math.floor(deathOriginal.width * 1.5);
        newWidth = Math.floor((newWidth / patternWidth) +1 ) * patternWidth;
    }
    
    const data: RGB[] = new Array(newWidth * deathOriginal.height).fill(null).map(() => ({ r: 0, g: 0, b: 0 }));

    const offsetX = Math.floor((newWidth - deathOriginal.width) / 2);

    for (let y = 0; y < deathOriginal.height; y++)
    {
        for (let x = 0; x < deathOriginal.width; x++)
        {
            const idx = y * newWidth + x + offsetX;
            data[idx] = deathOriginal.data[y * deathOriginal.width + x];
        }
    }

    return {
        width: newWidth,
        height: deathOriginal.height,
        data: data
    };
}

function findRoot(same: number[], x: number): number {
    if (same[x] !== x) {
        same[x] = findRoot(same, same[x]);
    }
    return same[x];
}

function generateStereogram(pattern: Image, depth: Image): Image
{
    const width = depth.width;
    const height = depth.height;
    const patternWidth = pattern.width;

    const data: RGB[] = new Array(width * height).fill(null).map(() => ({ r: 0, g: 0, b: 0 }));

    const mu = 1.0 / 3.0;
    const separation = patternWidth;

    for (let y = 0; y < height; y++)
    {
        const same: number[] = Array.from({ length: width }, (_, i) => i);

        for (let x = width - 1; x >= 0; x--)
            {
                const dPixel = depth.data[y * width + x];
                const z = 1.0 - (dPixel.r + dPixel.g + dPixel.b) / (3.0 * 255.0);

                let s = Math.floor(separation + separation * mu * z);
                if (s > separation * 1.5) s = Math.floor(separation * 1.5);
                if (s < separation * 0.5) s = Math.floor(separation * 0.5);

                const left = x - s;
                if (left >= 0)
                {
                    const rootLeft = findRoot(same, left);
                    const rootX = findRoot(same, x);

                    if (rootLeft !== rootX)
                    {
                        if (rootLeft < rootX) same[rootX] = rootLeft;
                        else same[rootLeft] = rootX;
                    }
                }
            }
            for (let x = 0; x < width; x++)
            {
                const root = findRoot(same, x);

                if (root < x && same[root] === root)
                {
                    data[y * width + x] ={...data[y * width + root]};
                }else
                {
                    const px = x % patternWidth;
                    const py = y % pattern.height;
                    data[y * width + x] = { ...pattern.data[py * pattern.width + px] };
                }
            }
        

    }
    return {width, height, data};
}

async function main(patternFile: File, depthFile: File, output: string = "stereogram.jpg") {
    const pattern = await loadImage(URL.createObjectURL(patternFile));
    if (!pattern) { console.error("Cannot load pattern"); return; }

    const depthOriginal = await loadImage(URL.createObjectURL(depthFile));
    if (!depthOriginal) { console.error("Cannot load depth map"); return; }

    const depth = createWiderDepth(depthOriginal, pattern.width);
    const stereo = generateStereogram(pattern, depth);
    saveJpeg(output, stereo, 95);

}