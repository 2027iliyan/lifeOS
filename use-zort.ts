// Load the WASM module compiled from ZortScript
export async function loadZort() {
  const res = await fetch('/math.wasm');
  const { instance } = await WebAssembly.instantiateStreaming(res);
  return instance.exports as {
    add: (a: number, b: number) => number;
    mul: (a: number, b: number) => number;
  };
}

// Example usage:
// const zort = await loadZort();
// console.log(zort.add(2, 3)); // 5
