/* Passes microphone samples to the page in small blocks. Outputs silence. */
registerProcessor('mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(1024); this.n = 0; }
  process(inputs) {
    const c = inputs[0][0]; if (!c) return true;
    for (const v of c) { this.buf[this.n++] = v; if (this.n === 1024) { this.port.postMessage(this.buf.slice(0)); this.n = 0; } }
    return true;
  }
});
