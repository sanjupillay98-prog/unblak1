import * as THREE from "three";
import type { MuseumSlot } from "./circular-layout";

export type SceneExhibit = { slot: MuseumSlot; name: string; image: string; occupied: boolean };
type View = { x: number; z: number; yaw: number; pitch: number };
export type MuseumScene = {
  focus: (index: number) => void;
  restore: () => void;
  reset: () => void;
  key: (key: string, down: boolean) => void;
  pause: (paused: boolean) => void;
  dispose: () => void;
};

const TAU = Math.PI * 2;
const radial = (a: number, r: number, y: number) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const initial = (): View => ({ x: 0, z: 15.4, yaw: -.95, pitch: .01 });

function canvasTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function stoneTexture() {
  return canvasTexture(256, 256, c => {
    const pixels = c.createImageData(256, 256);
    let seed = 3811;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const v = 89 + (seed >>> 27) * .65;
      pixels.data[i] = v;
      pixels.data[i + 1] = v + 1;
      pixels.data[i + 2] = v + 3;
      pixels.data[i + 3] = 255;
    }
    c.putImageData(pixels, 0, 0);
  });
}

function studyArtwork(index: number) {
  return canvasTexture(768, 512, c => {
    const gradient = c.createRadialGradient(384, 245, 20, 384, 245, 470);
    gradient.addColorStop(0, "#30343b");
    gradient.addColorStop(1, "#0a0c11");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 768, 512);
    c.save();
    c.beginPath(); c.rect(32, 22, 704, 420); c.clip();
    c.translate(384, 230);
    const line = (points: number[][], opacity = .4, width = 1) => {
      c.beginPath(); c.moveTo(points[0][0], points[0][1]);
      points.slice(1).forEach(p => c.lineTo(p[0], p[1]));
      c.strokeStyle = "rgba(194,202,213," + opacity + ")";
      c.lineWidth = width; c.stroke();
    };
    const variation = index % 7;
    if (variation === 0) {
      for (let j = 0; j < 30; j++) {
        c.beginPath(); c.ellipse(0, 0, 34 + j * 8, 18 + j * 3.6, -.18, 0, TAU);
        c.strokeStyle = "rgba(204,214,229," + (.24 + j % 5 * .06) + ")";
        c.lineWidth = j % 7 === 0 ? 2 : 1; c.stroke();
      }
    } else if (variation === 1) {
      for (let j = -13; j <= 13; j++) {
        line([[j * 25, 205], [j * 7, -140]], .3, j % 4 === 0 ? 2 : 1);
      }
      for (let j = 0; j < 17; j++) {
        const y = -140 + j * j * 1.35;
        line([[-360, y], [360, y]], .4);
      }
      line([[-105, 170], [-105, -70], [0, -160], [105, -70], [105, 170]], .8, 2);
    } else if (variation === 2) {
      for (let j = -20; j <= 20; j++) {
        const points = [];
        for (let x = -370; x <= 370; x += 8) points.push([x, j * 9 + Math.sin(x * .013 + index) * 36 + Math.cos(x * .026 + j * .11) * 15]);
        line(points, .24 + (j + 20) % 4 * .11);
      }
    } else if (variation === 3) {
      for (let x = -350; x < 350; x += 9) {
        for (let y = -200; y < 200; y += 18) {
          const offset = (Math.floor(x / 9) % 2) * 8;
          line([[x, y + offset], [x + 5, y + offset + 9]], .3 + ((x + 350) % 5) * .08, 1.3);
        }
      }
    } else if (variation === 4) {
      for (let j = 0; j < 19; j++) {
        const r = 20 + j * 10;
        line([[0, -r], [r * 1.55, 0], [0, r], [-r * 1.55, 0], [0, -r]], .26 + j % 4 * .1);
      }
    } else if (variation === 5) {
      let seed = index * 1007 + 9;
      const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      for (let j = 0; j < 240; j++) {
        const x = random() * 680 - 340, y = random() * 390 - 195, r = .4 + random() * 1.8;
        c.fillStyle = "rgba(212,221,236," + (.2 + random() * .65) + ")";
        c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      }
      for (let j = 0; j < 4; j++) line([[-250 + j * 26, 90], [0, -55], [180 + j * 26, 30]], .24);
    } else {
      for (let j = -32; j <= 32; j++) {
        const points = [];
        for (let y = -220; y <= 220; y += 8) points.push([j * 10 + Math.sin(y * .018 + j * .07) * 32, y]);
        line(points, .24 + (j + 32) % 5 * .075);
      }
    }
    c.restore();
    c.fillStyle = "#a5aab4";
    c.font = "13px sans-serif";
    c.letterSpacing = "3px";
    c.fillText("UNBLAK  /  STUDY " + String(index + 1).padStart(2, "0"), 25, 484);
  });
}

function labelTexture(index: number, name: string) {
  return canvasTexture(640, 112, c => {
    c.fillStyle = "#101217";
    c.fillRect(0, 0, 640, 112);
    c.fillStyle = "#a8abb3";
    c.font = "18px sans-serif";
    c.fillText("UNBLAK  /  " + String(index + 1).padStart(2, "0"), 22, 32);
    c.fillStyle = "#efefed";
    c.font = "32px Georgia, serif";
    c.fillText(name || "FUTURE EXHIBITION", 22, 78, 592);
  });
}

export function createMuseumScene(
  host: HTMLElement,
  exhibits: SceneExhibit[],
  onInspect: (index: number) => void,
  reducedMotion: boolean,
  onUnavailable: () => void,
): MuseumScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const smallDevice = (navigator.hardwareConcurrency || 8) <= 4;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smallDevice ? 1 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;
  renderer.shadowMap.enabled = !reducedMotion && !smallDevice;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute("aria-label", "Circular museum view. Drag to look around.");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x080a10);
  scene.fog = new THREE.FogExp2(0x080a10, .012);
  const camera = new THREE.PerspectiveCamera(72, 1, .08, 100);
  camera.rotation.order = "YXZ";
  const textures: THREE.Texture[] = [];
  const stone = stoneTexture();
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  stone.repeat.set(14, 14);
  textures.push(stone);
  const wall = new THREE.MeshStandardMaterial({ color: 0x90939b, map: stone, roughness: .88, side: THREE.BackSide });
  const floor = new THREE.MeshStandardMaterial({ color: 0x606570, map: stone, roughness: .32, metalness: .24, side: THREE.DoubleSide });
  const graphite = new THREE.MeshStandardMaterial({ color: 0x171a21, roughness: .63, metalness: .32 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x343a44, roughness: .3, metalness: .72 });
  const glow = new THREE.MeshStandardMaterial({ color: 0xc9d5e7, emissive: 0x657c9a, emissiveIntensity: 1.8, roughness: .5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x080a0f, roughness: .8 });
  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, position?: THREE.Vector3) {
    const object = new THREE.Mesh(geometry, material);
    if (position) object.position.copy(position);
    scene.add(object);
    return object;
  }
  function ring(radius: number, y: number, tube: number, material: THREE.Material) {
    const o = mesh(new THREE.TorusGeometry(radius, tube, 8, 160), material, new THREE.Vector3(0, y, 0));
    o.rotation.x = Math.PI / 2;
    return o;
  }
  const ground = mesh(new THREE.CircleGeometry(22.2, 160), floor);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const ceiling = mesh(new THREE.RingGeometry(11.8, 22.15, 160), new THREE.MeshStandardMaterial({
    color: 0x171b23, roughness: .78, metalness: .2, side: THREE.DoubleSide,
  }), new THREE.Vector3(0, 7.2, 0));
  ceiling.rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(22.1, 22.1, 7.2, 160, 1, true), wall, new THREE.Vector3(0, 3.6, 0));
  ring(21.96, .14, .065, metal);
  ring(21.96, 6.9, .08, metal);
  ring(21.86, 6.55, .035, glow);
  ring(12.0, .84, .045, metal);
  ring(12.0, .14, .065, metal);
  ring(12.0, .04, .026, glow);
  ring(13.0, 7.12, .055, glow);
  ring(19.1, 7.12, .055, glow);
  const seamPoints: number[] = [];
  const line = (a: THREE.Vector3, b: THREE.Vector3) => seamPoints.push(a.x, a.y, a.z, b.x, b.y, b.z);
  for (let i = 0; i < 100; i++) {
    const a = i * TAU / 100;
    line(radial(a, 22.06, .15), radial(a, 22.06, 7.1));
    if (i % 2 === 0) {
      line(radial(a, 12.05, .012), radial(a, 22, .012));
      line(radial(a, 12, .03), radial(a, 12, .84));
    }
  }
  const seams = new THREE.BufferGeometry();
  seams.setAttribute("position", new THREE.Float32BufferAttribute(seamPoints, 3));
  scene.add(new THREE.LineSegments(seams, new THREE.LineBasicMaterial({ color: 0x14171d, transparent: true, opacity: .65 })));

  const hits: THREE.Object3D[] = [];
  const loader = new THREE.TextureLoader();
  let disposed = false;
  for (let i = 0; i < 20; i++) {
    const a = i * TAU / 20;
    const exhibit = exhibits[i];
    const rib = mesh(new THREE.BoxGeometry(.12, .18, 10.05), metal, radial(a, 17.05, 7.06));
    rib.rotation.y = a;
    const platform = mesh(new THREE.BoxGeometry(4.6, .28, 1.15), graphite, radial(a, 20.75, .14));
    platform.rotation.y = a;
    platform.receiveShadow = true;
    platform.castShadow = true;
    const trim = mesh(new THREE.BoxGeometry(4.55, .025, .025), glow, radial(a, 20.16, .19));
    trim.rotation.y = a;
    const frame = mesh(new THREE.BoxGeometry(4.55, 3.55, .17), metal, radial(a, 21.78, 2.8));
    frame.rotation.y = a;
    const backing = mesh(new THREE.PlaneGeometry(4.34, 3.34), dark, radial(a, 21.675, 2.8));
    backing.rotation.y = a + Math.PI;
    const artwork = studyArtwork(i);
    textures.push(artwork);
    const pictureMaterial = new THREE.MeshBasicMaterial({
      map: artwork, color: new THREE.Color().setScalar(exhibit.slot.light), transparent: true,
      side: THREE.DoubleSide, toneMapped: false,
    });
    const picture = mesh(new THREE.PlaneGeometry(1, 1), pictureMaterial, radial(a, 21.66, 2.8));
    picture.rotation.y = a + Math.PI;
    const fit = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      const width = Math.min(4.12, 3.12 * aspect);
      picture.scale.set(width, width / aspect, 1);
    };
    fit(768, 512);
    if (exhibit.slot.active && exhibit.image) {
      loader.load(exhibit.image, texture => {
        if (disposed) { texture.dispose(); return; }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        textures.push(texture);
        pictureMaterial.map = texture;
        pictureMaterial.needsUpdate = true;
        fit(texture.image.width, texture.image.height);
      }, undefined, () => { if (!disposed) { pictureMaterial.color.set(0x262b34); } });
    }
    const label = labelTexture(i, exhibit.occupied ? exhibit.name : "");
    textures.push(label);
    const tag = mesh(new THREE.PlaneGeometry(2.35, .41), new THREE.MeshBasicMaterial({ map: label, toneMapped: false }), radial(a, 20.07, .58));
    tag.rotation.y = a + Math.PI;
    const hit = mesh(new THREE.PlaneGeometry(4.5, 3.7), new THREE.MeshBasicMaterial({
      transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
    }), radial(a, 21.58, 2.8));
    hit.rotation.y = a + Math.PI;
    hit.userData.index = i;
    hits.push(hit);
  }

  const sculpture = new THREE.Group();
  sculpture.position.y = 4.7;
  scene.add(sculpture);
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(2.45, 64, 48), new THREE.MeshPhysicalMaterial({
    color: 0x030408, metalness: .87, roughness: .16, clearcoat: 1, clearcoatRoughness: .12,
  }));
  sphere.castShadow = true;
  sculpture.add(sphere);
  const halo = new THREE.Group();
  halo.rotation.set(.12, 0, -.13);
  sculpture.add(halo);
  for (let j = 0; j < 6; j++) {
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(3.05 + j * .34, j === 0 ? .045 : .012, 8, 120),
      new THREE.MeshStandardMaterial({ color: 0xa7bddd, emissive: 0x607a9b, emissiveIntensity: 1.8 - j * .19, metalness: .4 }));
    ringMesh.rotation.x = Math.PI / 2;
    halo.add(ringMesh);
  }
  const dustPositions = new Float32Array(230 * 3);
  let seed = 24;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 230; i++) {
    const a = random() * TAU, r = 3.0 + random() * 2.25;
    dustPositions.set([Math.sin(a) * r, (random() - .5) * .35, Math.cos(a) * r], i * 3);
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  halo.add(new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: 0xb7cbea, size: .024, transparent: true, opacity: .65 })));
  scene.add(new THREE.HemisphereLight(0xb9c9e4, 0x393442, 1.55));
  const key = new THREE.DirectionalLight(0xd9e5ff, 2.6);
  key.position.set(7, 13, 8);
  key.castShadow = !reducedMotion && !smallDevice;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -23;
  key.shadow.camera.right = key.shadow.camera.top = 23;
  key.shadow.bias = -.0005;
  scene.add(key);
  const accents = Array.from({ length: 4 }, () => {
    const light = new THREE.PointLight(0xb8d0f3, 24, 10, 2);
    scene.add(light);
    return light;
  });
  const coreLight = new THREE.PointLight(0xb4d0ff, 65, 15, 2);
  coreLight.position.set(0, 6, 0);
  scene.add(coreLight);

  let view = initial(), saved: View | null = null, paused = false;
  let flight: { target: View; done?: () => void } | null = null;
  const keys = new Set<string>();
  const allowed = new Set(["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright", "q", "e"]);
  const keyDown = (e: KeyboardEvent) => {
    if (paused || e.ctrlKey || e.metaKey || e.altKey || !allowed.has(e.key.toLowerCase())) return;
    if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    e.preventDefault(); keys.add(e.key.toLowerCase()); flight = null;
  };
  const keyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const blur = () => { keys.clear(); drag = null; };
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", blur);
  const raycaster = new THREE.Raycaster();
  let drag: { id: number; x: number; y: number; lastX: number; lastY: number; moved: boolean } | null = null;
  const down = (e: PointerEvent) => {
    if (paused || e.button !== 0) return;
    renderer.domElement.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, moved: false };
    flight = null;
  };
  const move = (e: PointerEvent) => {
    if (!drag || drag.id !== e.pointerId || paused) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
    if (drag.moved) {
      view.yaw -= (e.clientX - drag.lastX) * .0032;
      view.pitch = Math.max(-1.1, Math.min(1.1, view.pitch - (e.clientY - drag.lastY) * .0032));
    }
    drag.lastX = e.clientX; drag.lastY = e.clientY;
  };
  const up = (e: PointerEvent) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved && !paused) {
      const box = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2((e.clientX - box.left) / box.width * 2 - 1, -(e.clientY - box.top) / box.height * 2 + 1), camera);
      const hit = raycaster.intersectObjects(hits)[0];
      if (hit && exhibits[hit.object.userData.index]?.occupied) focus(hit.object.userData.index);
    }
    drag = null;
  };
  renderer.domElement.addEventListener("pointerdown", down);
  renderer.domElement.addEventListener("pointermove", move);
  renderer.domElement.addEventListener("pointerup", up);
  renderer.domElement.addEventListener("pointercancel", () => { drag = null; });
  const contextLost = (event: Event) => { event.preventDefault(); onUnavailable(); };
  renderer.domElement.addEventListener("webglcontextlost", contextLost);
  function travel(target: View, done?: () => void) {
    keys.clear();
    if (reducedMotion) { view = { ...target }; done?.(); }
    else flight = { target, done };
  }
  function focus(index: number) {
    if (index < 0 || index >= 20) return;
    const a = index * TAU / 20;
    saved = exhibits[index].occupied ? { ...view } : null;
    const p = radial(a, 17.1, 0);
    travel({ x: p.x, z: p.z, yaw: a + Math.PI, pitch: .015 }, () => {
      if (exhibits[index].occupied) { paused = true; onInspect(index); }
    });
  }
  function step(x: number, z: number) {
    const r = Math.hypot(x, z);
    if (r < 12.55 || r > 19.45) return;
    view.x = x; view.z = z;
  }
  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  let previous = 0, frameId = 0, nearest = -1;
  let sampleStart = 0, sampleFrames = 0, qualityReduced = smallDevice;
  function frame(time: number) {
    if (disposed) return;
    if (!sampleStart) sampleStart = time;
    sampleFrames++;
    if (!qualityReduced && time - sampleStart > 3500) {
      if ((time - sampleStart) / sampleFrames > 34) {
        qualityReduced = true;
        renderer.setPixelRatio(1);
        renderer.shadowMap.enabled = false;
        key.castShadow = false;
      }
      sampleStart = time; sampleFrames = 0;
    }
    const dt = previous ? Math.min(.05, (time - previous) / 1000) : 0;
    previous = time;
    if (flight && !paused) {
      const t = flight.target, f = 1 - Math.exp(-dt * 7);
      const angle = Math.atan2(view.x, view.z);
      const targetAngle = Math.atan2(t.x, t.z);
      const nextAngle = angle + wrap(targetAngle - angle) * f;
      const radius = Math.hypot(view.x, view.z);
      const nextRadius = radius + (Math.hypot(t.x, t.z) - radius) * f;
      view.x = Math.sin(nextAngle) * nextRadius;
      view.z = Math.cos(nextAngle) * nextRadius;
      view.yaw += wrap(t.yaw - view.yaw) * f;
      view.pitch += (t.pitch - view.pitch) * f;
      if (Math.hypot(t.x - view.x, t.z - view.z) < .025 && Math.abs(wrap(t.yaw - view.yaw)) < .015) {
        const done = flight.done;
        view = { ...t }; flight = null; done?.();
      }
    } else if (!paused) {
      const has = (...k: string[]) => k.some(x => keys.has(x)) ? 1 : 0;
      const forward = has("w", "arrowup") - has("s", "arrowdown");
      const right = has("d", "arrowright") - has("a", "arrowleft");
      const scale = 2.6 * dt / Math.max(1, Math.hypot(forward, right));
      step(view.x + (-Math.sin(view.yaw) * forward + Math.cos(view.yaw) * right) * scale,
        view.z + (-Math.cos(view.yaw) * forward - Math.sin(view.yaw) * right) * scale);
      view.yaw += (has("q") - has("e")) * dt * 1.45;
    }
    camera.position.set(view.x, 1.67, view.z);
    camera.rotation.set(view.pitch, view.yaw, 0, "YXZ");
    const sector = Math.round(Math.atan2(view.x, view.z) / TAU * 20);
    if (sector !== nearest) {
      nearest = sector;
      accents.forEach((light, j) => {
        const i = (sector + j - 1 + 20) % 20;
        light.position.copy(radial(i * TAU / 20, 19.6, 4.9));
        light.intensity = 24 * exhibits[i].slot.light;
      });
    }
    if (!reducedMotion) halo.rotation.y = Math.sin(time * .00012) * .045;
    renderer.render(scene, camera);
    frameId = requestAnimationFrame(frame);
  }
  frameId = requestAnimationFrame(frame);
  return {
    focus,
    restore() { paused = false; if (saved) { const old = saved; saved = null; travel(old); } },
    reset() { paused = false; saved = null; travel(initial()); },
    key(k, down) { if (down && !paused) { flight = null; keys.add(k); } else keys.delete(k); },
    pause(value) { paused = value; if (value) keys.clear(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", blur);
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      scene.traverse(object => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments || object instanceof THREE.Points) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material.dispose());
        }
      });
      textures.forEach(texture => texture.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
