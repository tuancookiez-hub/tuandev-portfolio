// Mirage inference worker: keeps the 22 MB model download and the multi-second
// inference off the page's main thread. Protocol:
//   in:  { type: "load" }
//        { type: "describe", id, rgb: ArrayBuffer, width, height, options }
//   out: { type: "progress", loaded, total }  (model download)
//        { type: "ready" } | { type: "error", id?, message }
//        { type: "result", id, json }
importScripts("cactus.js");

const OUT_CAPACITY = 4 * 1024 * 1024;
let engine = null;
let loading = null;
let output = 0;
const utf8 = new TextEncoder();
const text = new TextDecoder();

function readString(ptr, max) {
  const heap = engine.HEAPU8;
  let end = ptr;
  const limit = Math.min(ptr + max, heap.length);
  while (end < limit && heap[end] !== 0) end++;
  return text.decode(heap.subarray(ptr, end));
}

function writeString(value) {
  const bytes = utf8.encode(value + "\0");
  const ptr = engine._malloc(bytes.length);
  engine.HEAPU8.set(bytes, ptr);
  return ptr;
}

function lastError() {
  return readString(engine._cactus_last_error(), 4096) || "the vision engine failed";
}

async function load() {
  if (engine) return;
  if (loading) return loading;
  loading = (async () => {
    const module = await createCactus();
    const response = await fetch("mirage.cact");
    if (!response.ok) throw new Error(`the model download failed (${response.status})`);
    // Never size the buffer by content-length: hosts that gzip the transfer
    // report the compressed length, which is smaller than the bytes the browser
    // hands back after decompression. Chunks are joined once at the end.
    const total = 21611043;
    let bytes;
    let loaded;
    if (response.body && response.body.getReader) {
      const reader = response.body.getReader();
      const chunks = [];
      loaded = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.length;
        postMessage({ type: "progress", loaded: Math.min(loaded, total), total });
      }
      bytes = new Uint8Array(loaded);
      let at = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, at);
        at += chunk.length;
      }
    } else {
      // Older Safari: no response streaming, so no progress — one wait instead.
      bytes = new Uint8Array(await response.arrayBuffer());
      loaded = bytes.length;
      postMessage({ type: "progress", loaded, total: loaded });
    }
    const weights = module._malloc(loaded);
    module.HEAPU8.set(bytes.subarray(0, loaded), weights);
    const rc = module._cactus_load(weights, BigInt(loaded));
    module._free(weights);
    if (rc < 0) {
      engine = null;
      throw new Error(readString(module._cactus_last_error(), 4096) || "the model would not load");
    }
    if (!(module._cactus_models() & 4)) throw new Error("the loaded model is not a vision model");
    output = module._malloc(OUT_CAPACITY);
    engine = module;
  })();
  try {
    await loading;
  } finally {
    loading = null;
  }
}

function describe(message) {
  const rgb = new Uint8Array(message.rgb);
  const input = engine._malloc(rgb.length);
  engine.HEAPU8.set(rgb, input);
  const options = writeString(JSON.stringify(message.options || {}));
  const written = engine._cactus_describe(
    input,
    message.width,
    message.height,
    options,
    0,
    0,
    output,
    OUT_CAPACITY,
  );
  engine._free(input);
  engine._free(options);
  if (written < 0) throw new Error(lastError());
  return readString(output, OUT_CAPACITY);
}

onmessage = (event) => {
  const message = event.data;
  if (message.type === "load") {
    load()
      .then(() => postMessage({ type: "ready" }))
      .catch((error) => postMessage({ type: "error", message: String(error.message || error) }));
    return;
  }
  if (message.type === "describe") {
    load()
      .then(() => describe(message))
      .then((json) => postMessage({ type: "result", id: message.id, json }))
      .catch((error) =>
        postMessage({ type: "error", id: message.id, message: String(error.message || error) }),
      );
  }
};
