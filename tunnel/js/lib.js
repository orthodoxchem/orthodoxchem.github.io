// 모든 모듈은 three 를 여기서만 가져온다 (THREE 인스턴스가 둘이 되면 안 된다).
import * as THREE from '../vendor/three.module.min.js';
export { THREE };
export { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
export * as SkeletonUtils from '../vendor/jsm/utils/SkeletonUtils.js';
export * as BufferGeometryUtils from '../vendor/jsm/utils/BufferGeometryUtils.js';
export { VRMLoaderPlugin, VRMUtils, MToonMaterial } from '../vendor/three-vrm.module.min.js';
