// Loads a GLB once and keeps it. Call it again for the same path and you get the same scene back,
// so clone it, or reuse its geometry, rather than changing it.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const cache = new Map();
export function loadModel(path) {
  if (!cache.has(path)) cache.set(path, new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(path).then(g => g.scene).catch(e => { cache.delete(path); throw e; }));
  return cache.get(path);
}
