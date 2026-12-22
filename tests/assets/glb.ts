import { readFileSync } from "node:fs";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

/**
 * Parses a GLB in Node. Images cannot be decoded here (GLTFLoader needs a browser for them), so a file with textures is
 * parsed with its images, textures and samplers left out: meshes, skins, morph targets and animations are untouched.
 */
export function parseGlb(file: string): Promise<GLTF> {
  const bytes = withoutTextures(readFileSync(file));
  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new Promise((resolve, reject) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(arrayBuffer, "", resolve, reject));
}

type Json = Record<string, unknown> & { images?: unknown[]; textures?: unknown[]; samplers?: unknown[]; materials?: Array<Record<string, unknown>> };

const TEXTURE_SLOTS = ["normalTexture", "occlusionTexture", "emissiveTexture"];
const PBR_SLOTS = ["baseColorTexture", "metallicRoughnessTexture"];
const TEXTURE_EXTENSIONS = ["EXT_texture_webp", "KHR_texture_basisu", "KHR_texture_transform"];

function withoutTextures(glb: Buffer): Buffer {
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.toString("utf8", 20, 20 + jsonLength)) as Json;
  if (!json.images?.length) return glb;
  delete json.images;
  delete json.textures;
  delete json.samplers;
  for (const material of json.materials ?? []) {
    for (const slot of TEXTURE_SLOTS) delete material[slot];
    const pbr = material.pbrMetallicRoughness as Record<string, unknown> | undefined;
    if (pbr) for (const slot of PBR_SLOTS) delete pbr[slot];
  }
  for (const key of ["extensionsUsed", "extensionsRequired"] as const) {
    const list = json[key] as string[] | undefined;
    if (list) json[key] = list.filter((name) => !TEXTURE_EXTENSIONS.includes(name));
  }
  let text = JSON.stringify(json);
  while (Buffer.byteLength(text) % 4 !== 0) text += " ";
  const jsonChunk = Buffer.from(text);
  const rest = glb.subarray(20 + jsonLength);
  const header = Buffer.alloc(20);
  header.write("glTF", 0, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(20 + jsonChunk.length + rest.length, 8);
  header.writeUInt32LE(jsonChunk.length, 12);
  header.writeUInt32LE(0x4e4f534a, 16); // "JSON"
  return Buffer.concat([header, jsonChunk, rest]);
}
