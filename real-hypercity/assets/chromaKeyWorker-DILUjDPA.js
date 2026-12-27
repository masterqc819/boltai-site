(function() {
	/**
	* Strips solid magenta (#FF00FF) chroma-key backgrounds and baked dark-magenta drop shadows
	* from pixel-art furniture sheets while strictly preserving vibrant pink/lavender artwork
	* (disco floor tiles, neon cocktails, glowing glass tops) that have G >= 75.
	*/
	function stripMagentaChromaKeyFromRgba(data, width, height) {
		const total = width * height;
		if (total === 0) return;
		const isMagentaChromaOrShadow = (r, g, b) => {
			if (g > 56) return false;
			const minRB = Math.min(r, b);
			return minRB >= 64 && Math.abs(r - b) <= 60 && minRB - g >= 42;
		};
		const visited = new Uint8Array(total);
		const removed = new Uint8Array(total);
		const queue = new Int32Array(total);
		let head = 0;
		let tail = 0;
		const enqueue = (x, y) => {
			const p = y * width + x;
			if (visited[p]) return;
			const i = p * 4;
			if (data[i + 3] === 0 || isMagentaChromaOrShadow(data[i], data[i + 1], data[i + 2])) {
				visited[p] = 1;
				removed[p] = 1;
				queue[tail++] = p;
			}
		};
		for (let x = 0; x < width; x++) {
			enqueue(x, 0);
			enqueue(x, height - 1);
		}
		for (let y = 1; y < height - 1; y++) {
			enqueue(0, y);
			enqueue(width - 1, y);
		}
		while (head < tail) {
			const p = queue[head++];
			const x = p % width;
			const y = (p - x) / width;
			if (x > 0) enqueue(x - 1, y);
			if (x < width - 1) enqueue(x + 1, y);
			if (y > 0) enqueue(x, y - 1);
			if (y < height - 1) enqueue(x, y + 1);
		}
		for (let p = 0; p < total; p++) {
			if (visited[p]) continue;
			const i = p * 4;
			if (isMagentaChromaOrShadow(data[i], data[i + 1], data[i + 2])) {
				visited[p] = 1;
				removed[p] = 1;
				queue[tail++] = p;
				while (head < tail) {
					const cp = queue[head++];
					const x = cp % width;
					const y = (cp - x) / width;
					if (x > 0) enqueue(x - 1, y);
					if (x < width - 1) enqueue(x + 1, y);
					if (y > 0) enqueue(x, y - 1);
					if (y < height - 1) enqueue(x, y + 1);
				}
			}
		}
		const fringeClear = new Uint8Array(total);
		for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
			const p = y * width + x;
			if (removed[p]) continue;
			if (!(x > 0 && removed[p - 1] === 1 || x < width - 1 && removed[p + 1] === 1 || y > 0 && removed[p - width] === 1 || y < height - 1 && removed[p + width] === 1)) continue;
			const i = p * 4;
			const r = data[i];
			const g = data[i + 1];
			const b = data[i + 2];
			const minRB = Math.min(r, b);
			if (g <= 66 && minRB >= 135 && minRB - g >= 68 && Math.abs(r - b) <= 60) fringeClear[p] = 1;
			else if (minRB > g + 8 && Math.abs(r - b) <= 65) {
				const cap = Math.min(255, g + 2);
				data[i] = Math.min(r, cap);
				data[i + 2] = Math.min(b, cap + 2);
			}
		}
		for (let p = 0; p < total; p++) if (removed[p] || fringeClear[p]) data[p * 4 + 3] = 0;
		for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
			const p = y * width + x;
			if (data[p * 4 + 3] === 0) continue;
			if (!(x > 0 && data[(p - 1) * 4 + 3] === 0 || x < width - 1 && data[(p + 1) * 4 + 3] === 0 || y > 0 && data[(p - width) * 4 + 3] === 0 || y < height - 1 && data[(p + width) * 4 + 3] === 0)) continue;
			const i = p * 4;
			const r = data[i];
			const g = data[i + 1];
			const b = data[i + 2];
			if (Math.min(r, b) > g + 8 && Math.abs(r - b) <= 55 && g <= 165) {
				const cap = Math.min(255, g + 2);
				data[i] = Math.min(r, cap);
				data[i + 2] = Math.min(b, cap + 2);
			}
		}
	}
	/**
	* Flood-fills exterior neutral light-gray baked shadows (common around legs in Atlas 3 & 4)
	* connected to the transparent exterior so furniture doesn't have a bright white/gray cloud around its base.
	*/
	function stripExteriorGrayShadowFromRgba(data, width, height) {
		const total = width * height;
		if (total === 0) return;
		const isGrayShadowCandidate = (idx) => {
			if (data[idx + 3] === 0) return false;
			const r = data[idx];
			const g = data[idx + 1];
			const b = data[idx + 2];
			const maxC = Math.max(r, g, b);
			const minC = Math.min(r, g, b);
			return minC >= 116 && maxC - minC <= 18;
		};
		const visited = new Uint8Array(total);
		const queue = new Int32Array(total);
		let head = 0;
		let tail = 0;
		for (let p = 0; p < total; p++) if (data[p * 4 + 3] < 28) {
			visited[p] = 1;
			queue[tail++] = p;
		}
		while (head < tail) {
			const curr = queue[head++];
			const x = curr % width;
			const y = (curr - x) / width;
			if (x > 0) {
				const n = curr - 1;
				if (!visited[n] && isGrayShadowCandidate(n * 4)) {
					visited[n] = 1;
					data[n * 4 + 3] = 0;
					queue[tail++] = n;
				}
			}
			if (x < width - 1) {
				const n = curr + 1;
				if (!visited[n] && isGrayShadowCandidate(n * 4)) {
					visited[n] = 1;
					data[n * 4 + 3] = 0;
					queue[tail++] = n;
				}
			}
			if (y > 0) {
				const n = curr - width;
				if (!visited[n] && isGrayShadowCandidate(n * 4)) {
					visited[n] = 1;
					data[n * 4 + 3] = 0;
					queue[tail++] = n;
				}
			}
			if (y < height - 1) {
				const n = curr + width;
				if (!visited[n] && isGrayShadowCandidate(n * 4)) {
					visited[n] = 1;
					data[n * 4 + 3] = 0;
					queue[tail++] = n;
				}
			}
		}
	}
	/**
	* Removes solid `#00FF00` green chroma-key background pixels (`g > 180 && g > r * 1.4 && g > b * 1.4`),
	* alpha-unblends translucent cyan/teal glass & hologram pixels against `#00FF00` so glass cases
	* never show green tint, and cleans up 2-pass JPEG green fringes on borders.
	*/
	function stripGreenChromaKeyInPlace(data, width, height) {
		const total = width * height;
		if (total === 0) return;
		for (let p = 0; p < total; p++) {
			const i = p * 4;
			const r = data[i];
			const g = data[i + 1];
			const b = data[i + 2];
			if (g > 118 && b >= 82 && b < g * .92 && r < 125 && g > r * 1.38) {
				const estAlpha = Math.max(.32, Math.min(.95, b / 235));
				data[i] = Math.min(255, Math.round(r / estAlpha));
				data[i + 1] = Math.min(255, Math.round(Math.min(246, b * .98 + 8)));
				data[i + 2] = Math.min(255, Math.round(Math.min(255, b / estAlpha)));
				data[i + 3] = Math.round(data[i + 3] * estAlpha);
				continue;
			}
			if (g > 180 && g > r * 1.4 && g > b * 1.4 || g > 115 && g > r * 1.55 && g > b * 1.55) data[i + 3] = 0;
		}
		for (let pass = 0; pass < 2; pass++) for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
			const p = y * width + x;
			const i = p * 4;
			if (data[i + 3] === 0) continue;
			if (!(x > 0 && data[(p - 1) * 4 + 3] < 32 || x < width - 1 && data[(p + 1) * 4 + 3] < 32 || y > 0 && data[(p - width) * 4 + 3] < 32 || y < height - 1 && data[(p + width) * 4 + 3] < 32)) continue;
			const r = data[i];
			const g = data[i + 1];
			const b = data[i + 2];
			const maxRB = Math.max(r, b);
			if (b >= 145 && g >= 145 && r <= 125) {
				data[i + 1] = Math.min(g, b);
				continue;
			}
			if (g > 90 && g > r * 1.32 && g > b * 1.32) {
				const greenExcess = g - maxRB;
				if (greenExcess > 52) data[i + 3] = 0;
				else {
					const alphaScale = Math.max(.25, 1 - greenExcess / 64);
					data[i + 1] = Math.min(g, Math.round(maxRB * 1.05));
					data[i + 3] = Math.round(data[i + 3] * alphaScale);
				}
			} else if (g > maxRB + 10 && b < g * .82) data[i + 1] = maxRB + 4;
		}
	}
	/**
	* 2-pass HiDPI edge cleanup:
	* Pass 1 removes stray semi-transparent sub-pixel alpha dust (< 44 alpha) touching transparent space.
	* Pass 2 restores crisp dark outline contrast on 1px border silhouette pixels so 2x/3x Retina scaling
	* never exhibits faded halo fringes.
	*/
	function defringeAlphaHaloAndRestoreOutlinesInPlace(data, width, height) {
		const total = width * height;
		if (total === 0) return;
		const clearDust = new Uint8Array(total);
		for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
			const p = y * width + x;
			const a = data[p * 4 + 3];
			if (a === 0 || a >= 52) continue;
			if (x > 0 && data[(p - 1) * 4 + 3] === 0 || x < width - 1 && data[(p + 1) * 4 + 3] === 0 || y > 0 && data[(p - width) * 4 + 3] === 0 || y < height - 1 && data[(p + width) * 4 + 3] === 0) clearDust[p] = 1;
		}
		for (let p = 0; p < total; p++) if (clearDust[p]) data[p * 4 + 3] = 0;
		for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
			const p = y * width + x;
			const i = p * 4;
			const a = data[i + 3];
			if (a < 52) continue;
			if (!(x > 0 && data[(p - 1) * 4 + 3] === 0 || x < width - 1 && data[(p + 1) * 4 + 3] === 0 || y > 0 && data[(p - width) * 4 + 3] === 0 || y < height - 1 && data[(p + width) * 4 + 3] === 0)) continue;
			const r = data[i];
			const g = data[i + 1];
			const b = data[i + 2];
			if (Math.max(r, g, b) <= 46) {
				data[i] = Math.min(r, 12);
				data[i + 1] = Math.min(g, 16);
				data[i + 2] = Math.min(b, 26);
				data[i + 3] = Math.max(a, 245);
			}
		}
	}
	function packRgbaAlphaBitmask(rgba, width, height, threshold = 28) {
		const total = width * height;
		const bits = new Uint8Array(total + 7 >> 3);
		for (let p = 0; p < total; p++) if (rgba[p * 4 + 3] >= threshold) bits[p >> 3] |= 1 << (p & 7);
		return {
			width,
			height,
			bits
		};
	}
	/**
	* Image Cache Manager to ensure sprite sheets are loaded once, keyed off-thread when possible,
	* and checked via compact 1-bit alpha hitmasks.
	*/
	var SpriteSheetCache = class {
		constructor() {
			this.cache = /* @__PURE__ */ new Map();
			this.loadingPromises = /* @__PURE__ */ new Map();
			this.keyedCanvasCache = /* @__PURE__ */ new Map();
			this.keyedPromises = /* @__PURE__ */ new Map();
			this.imageDataCache = /* @__PURE__ */ new Map();
			this.alphaBitmaskCache = /* @__PURE__ */ new Map();
			this.loadedVersion = 0;
			this.worker = null;
			this.workerReqId = 0;
			this.workerCallbacks = /* @__PURE__ */ new Map();
		}
		getLoadedVersion() {
			return this.loadedVersion;
		}
		getWorker() {
			if (typeof window === "undefined" || typeof Worker === "undefined") return null;
			if (this.worker) return this.worker;
			try {
				const worker = new Worker(self.location.href, { type: "module" });
				worker.onmessage = (ev) => {
					const cb = this.workerCallbacks.get(ev.data.id);
					if (cb) {
						this.workerCallbacks.delete(ev.data.id);
						cb.resolve(ev.data);
					}
				};
				worker.onerror = (err) => {
					for (const [, cb] of this.workerCallbacks) cb.reject(err);
					this.workerCallbacks.clear();
					this.worker = null;
				};
				this.worker = worker;
				return worker;
			} catch {
				return null;
			}
		}
		getImage(src) {
			const cached = this.cache.get(src);
			if (cached && cached.complete && cached.naturalWidth > 0) return cached;
			this.loadImage(src).catch(() => {});
			return null;
		}
		commitKeyedResult(cacheKey, width, height, rgbaData, bitmaskBits) {
			if (typeof document === "undefined") return null;
			const canvas = document.createElement("canvas");
			canvas.width = width;
			canvas.height = height;
			const ctx = canvas.getContext("2d", { willReadFrequently: true });
			if (!ctx) return null;
			const imgData = ctx.createImageData(width, height);
			imgData.data.set(rgbaData);
			ctx.putImageData(imgData, 0, 0);
			this.keyedCanvasCache.set(cacheKey, canvas);
			this.imageDataCache.set(cacheKey, imgData);
			this.alphaBitmaskCache.set(cacheKey, bitmaskBits ? {
				width,
				height,
				bits: bitmaskBits
			} : packRgbaAlphaBitmask(imgData.data, width, height, 28));
			this.loadedVersion++;
			return canvas;
		}
		/**
		* Non-blocking off-main-thread chroma-key pre-processing using Web Worker + transferable buffers.
		* Safe to invoke during idle room preloading; falls back cleanly to main thread if Worker is unavailable.
		*/
		async prekeySheetAsync(src, keyType) {
			const cacheKey = `${src}|${keyType}`;
			const existing = this.keyedCanvasCache.get(cacheKey);
			if (existing) return existing;
			const pending = this.keyedPromises.get(cacheKey);
			if (pending) return pending;
			const task = (async () => {
				try {
					const img = await this.loadImage(src);
					if (this.keyedCanvasCache.has(cacheKey)) return this.keyedCanvasCache.get(cacheKey) ?? null;
					if (typeof document === "undefined") return null;
					const w = img.naturalWidth;
					const h = img.naturalHeight;
					if (w <= 0 || h <= 0) return null;
					const worker = this.getWorker();
					if (!worker) return this.getKeyedCanvas(src, keyType);
					const scratch = document.createElement("canvas");
					scratch.width = w;
					scratch.height = h;
					const sCtx = scratch.getContext("2d", { willReadFrequently: true });
					if (!sCtx) return this.getKeyedCanvas(src, keyType);
					sCtx.imageSmoothingEnabled = false;
					sCtx.drawImage(img, 0, 0);
					const imgData = sCtx.getImageData(0, 0, w, h);
					const rawCopy = new Uint8ClampedArray(imgData.data);
					const reqId = ++this.workerReqId;
					const workerResult = await new Promise((resolve, reject) => {
						this.workerCallbacks.set(reqId, {
							resolve,
							reject
						});
						worker.postMessage({
							id: reqId,
							width: w,
							height: h,
							keyType,
							buffer: rawCopy.buffer
						}, [rawCopy.buffer]);
					});
					const raceWinner = this.keyedCanvasCache.get(cacheKey);
					if (raceWinner) return raceWinner;
					return this.commitKeyedResult(cacheKey, workerResult.width, workerResult.height, new Uint8ClampedArray(workerResult.buffer), new Uint8Array(workerResult.bitmaskBuffer));
				} catch {
					return this.getKeyedCanvas(src, keyType);
				} finally {
					this.keyedPromises.delete(cacheKey);
				}
			})();
			this.keyedPromises.set(cacheKey, task);
			return task;
		}
		getKeyedCanvas(src, keyType) {
			const cacheKey = `${src}|${keyType}`;
			const existing = this.keyedCanvasCache.get(cacheKey);
			if (existing) return existing;
			const img = this.getImage(src);
			if (!img || typeof document === "undefined") return null;
			const canvas = document.createElement("canvas");
			canvas.width = img.naturalWidth;
			canvas.height = img.naturalHeight;
			const ctx = canvas.getContext("2d", { willReadFrequently: true });
			if (!ctx) return null;
			ctx.imageSmoothingEnabled = false;
			ctx.drawImage(img, 0, 0);
			const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
			if (keyType === "magenta") stripMagentaChromaKeyFromRgba(imgData.data, canvas.width, canvas.height);
			else if (keyType === "gray_shadow") stripExteriorGrayShadowFromRgba(imgData.data, canvas.width, canvas.height);
			else if (keyType === "green") stripGreenChromaKeyInPlace(imgData.data, canvas.width, canvas.height);
			defringeAlphaHaloAndRestoreOutlinesInPlace(imgData.data, canvas.width, canvas.height);
			ctx.putImageData(imgData, 0, 0);
			this.keyedCanvasCache.set(cacheKey, canvas);
			this.imageDataCache.set(cacheKey, imgData);
			this.alphaBitmaskCache.set(cacheKey, packRgbaAlphaBitmask(imgData.data, canvas.width, canvas.height, 28));
			this.loadedVersion++;
			return canvas;
		}
		getKeyedImageData(src, keyType) {
			const cacheKey = `${src}|${keyType}`;
			const existing = this.imageDataCache.get(cacheKey);
			if (existing) return existing;
			this.getKeyedCanvas(src, keyType);
			return this.imageDataCache.get(cacheKey) ?? null;
		}
		/**
		* Compact 1-bit alpha-mask pixel lookup for O(1) per-pixel sprite hit-testing in isometric room view.
		*/
		isOpaquePixel(src, x, y, keyType, alphaThreshold = 28) {
			const cacheKey = `${src}|${keyType ?? "raw"}`;
			if (alphaThreshold === 28) {
				const bitmask = this.alphaBitmaskCache.get(cacheKey);
				if (bitmask) {
					const ix = Math.floor(x);
					const iy = Math.floor(y);
					if (ix < 0 || ix >= bitmask.width || iy < 0 || iy >= bitmask.height) return false;
					const p = iy * bitmask.width + ix;
					return (bitmask.bits[p >> 3] >> (p & 7) & 1) === 1;
				}
			}
			let imgData = this.imageDataCache.get(cacheKey);
			if (!imgData) {
				if (keyType) {
					this.getKeyedCanvas(src, keyType);
					imgData = this.imageDataCache.get(cacheKey);
				} else {
					const img = this.getImage(src);
					if (!img || typeof document === "undefined") return false;
					const canvas = document.createElement("canvas");
					canvas.width = img.naturalWidth;
					canvas.height = img.naturalHeight;
					const ctx = canvas.getContext("2d", { willReadFrequently: true });
					if (!ctx) return false;
					ctx.drawImage(img, 0, 0);
					imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
					this.imageDataCache.set(cacheKey, imgData);
					this.alphaBitmaskCache.set(cacheKey, packRgbaAlphaBitmask(imgData.data, canvas.width, canvas.height, 28));
				}
			}
			if (!imgData) return false;
			const ix = Math.floor(x);
			const iy = Math.floor(y);
			if (ix < 0 || ix >= imgData.width || iy < 0 || iy >= imgData.height) return false;
			if (alphaThreshold === 28) {
				let bitmask = this.alphaBitmaskCache.get(cacheKey);
				if (!bitmask) {
					bitmask = packRgbaAlphaBitmask(imgData.data, imgData.width, imgData.height, 28);
					this.alphaBitmaskCache.set(cacheKey, bitmask);
				}
				const p = iy * bitmask.width + ix;
				return (bitmask.bits[p >> 3] >> (p & 7) & 1) === 1;
			}
			return imgData.data[(iy * imgData.width + ix) * 4 + 3] >= alphaThreshold;
		}
		loadImage(src) {
			if (typeof window === "undefined") return Promise.reject(/* @__PURE__ */ new Error("Window not available"));
			if (this.cache.has(src)) {
				const img = this.cache.get(src);
				if (img.complete && img.naturalWidth > 0) return Promise.resolve(img);
			}
			if (this.loadingPromises.has(src)) return this.loadingPromises.get(src);
			const promise = new Promise((resolve, reject) => {
				const img = new Image();
				img.crossOrigin = "anonymous";
				img.onload = () => {
					this.cache.set(src, img);
					this.loadingPromises.delete(src);
					this.loadedVersion++;
					resolve(img);
				};
				img.onerror = (err) => {
					this.loadingPromises.delete(src);
					reject(err);
				};
				img.src = src;
			});
			this.loadingPromises.set(src, promise);
			return promise;
		}
		isLoaded(src) {
			const img = this.cache.get(src);
			return !!(img && img.complete && img.naturalWidth > 0);
		}
	};
	new SpriteSheetCache();
	// src/game/chromaKeyWorker.ts
	/**
	* Web Worker for off-main-thread RGBA chroma-keying, exterior shadow removal,
	* halo defringing, and #090d16 dark outline restoration.
	* Operates on transferred `Uint8ClampedArray` buffers with zero main-thread UI stalls.
	*/
	function buildOpaqueBitmask(rgba, width, height, threshold = 28) {
		const total = width * height;
		const bitmask = new Uint8Array(total + 7 >> 3);
		for (let p = 0; p < total; p++) if (rgba[p * 4 + 3] >= threshold) bitmask[p >> 3] |= 1 << (p & 7);
		return bitmask;
	}
	const workerScope = typeof self !== "undefined" ? self : null;
	if (workerScope && typeof window === "undefined" && typeof workerScope.postMessage === "function") workerScope.onmessage = (ev) => {
		const { id, width, height, keyType, buffer } = ev.data;
		const rgba = new Uint8ClampedArray(buffer);
		if (keyType === "magenta") stripMagentaChromaKeyFromRgba(rgba, width, height);
		else if (keyType === "gray_shadow") stripExteriorGrayShadowFromRgba(rgba, width, height);
		else if (keyType === "green") stripGreenChromaKeyInPlace(rgba, width, height);
		defringeAlphaHaloAndRestoreOutlinesInPlace(rgba, width, height);
		const bitmask = buildOpaqueBitmask(rgba, width, height, 28);
		const outRgbaBuf = rgba.buffer;
		const outMaskBuf = bitmask.buffer;
		workerScope.postMessage({
			id,
			width,
			height,
			buffer: outRgbaBuf,
			bitmaskBuffer: outMaskBuf
		}, [outRgbaBuf, outMaskBuf]);
	};
})();
