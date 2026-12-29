// Lazy-loaded Three.js piece: a procedural APPROVED stamp press coming down on a
// paper certificate. Palette: bone paper, ink press, vermilion only for the mark.
import {
  AmbientLight,
  Box3,
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";

export interface Stamp3DHandle {
  press: () => void;
  dispose: () => void;
}

const INK = "#14161a";
const BONE = "#f3efe7";
const VERMILION = "#ff4b1f";

function makePaperTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 680;
  const g = c.getContext("2d")!;
  g.fillStyle = BONE;
  g.fillRect(0, 0, c.width, c.height);
  // Subtle paper grain: fixed pseudo-random dots in warm grey.
  let seed = 7;
  const rnd = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(20, 22, 26, ${0.02 + rnd() * 0.035})`;
    g.fillRect(rnd() * c.width, rnd() * c.height, 2 + rnd() * 3, 1 + rnd() * 2);
  }
  // Double ruled border.
  g.strokeStyle = INK;
  g.lineWidth = 4;
  g.strokeRect(38, 38, c.width - 76, c.height - 76);
  g.lineWidth = 1.5;
  g.strokeRect(50, 50, c.width - 100, c.height - 100);
  // Heading.
  g.fillStyle = INK;
  g.textAlign = "center";
  g.font = '400 64px "Instrument Serif", Georgia, serif';
  g.fillText("Certificate of Insurance", c.width / 2, 142);
  g.font = '500 17px "JetBrains Mono", ui-monospace, monospace';
  g.fillStyle = "rgba(20,22,26,.62)";
  g.fillText("SAMPLE · NOT A REAL CERTIFICATE", c.width / 2, 176);
  // Field grid on the left half.
  const fields: [string, string][] = [
    ["HOLDER", "Harbor Point Builders"],
    ["INSURED", "Northgate Mechanical LLC"],
    ["PROJECT", "44 Mill Road · Rooftop unit"],
    ["LIMITS TO CONFIRM", "$1M / $2M · Auto $1M · WC statutory"],
  ];
  g.textAlign = "left";
  let y = 250;
  for (const [label, value] of fields) {
    g.fillStyle = "rgba(20,22,26,.55)";
    g.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
    g.fillText(label, 86, y);
    g.fillStyle = INK;
    g.font = '500 24px "Instrument Sans", Arial, sans-serif';
    g.fillText(value, 86, y + 32);
    g.fillStyle = "rgba(20,22,26,.16)";
    g.fillRect(86, y + 48, 430, 1.5);
    y += 84;
  }
  // Signature area bottom-left: plain printed rule, no scribble or smudge (Part 3).
  g.fillStyle = "rgba(20,22,26,.55)";
  g.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
  g.fillText("AUTHORISED BY · HUMAN SIGN-OFF", 86, 606);
  g.strokeStyle = "rgba(20,22,26,.35)";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(86, 586);
  g.lineTo(316, 586);
  g.stroke();
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeMarkTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 420;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, c.width, c.height);
  g.strokeStyle = VERMILION;
  g.fillStyle = VERMILION;
  g.lineCap = "round";
  g.lineJoin = "round";
  // Rough double frame with slightly uneven corners.
  const frame = (inset: number, width: number): void => {
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(inset + 6, inset + 10);
    g.lineTo(c.width - inset - 10, inset + 2);
    g.lineTo(c.width - inset, c.height - inset - 6);
    g.lineTo(inset + 2, c.height - inset);
    g.closePath();
    g.stroke();
  };
  // Part 3 fix: thicker ink so the mark reads at small sizes.
  frame(24, 18);
  frame(52, 7);
  // Text.
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = '700 176px "Instrument Serif", Georgia, serif';
  g.fillText("APPROVED", c.width / 2, 196);
  g.font = '600 28px "JetBrains Mono", ui-monospace, monospace';
  g.fillText("FLOWPOINT AI · HUMAN SIGN-OFF", c.width / 2, 332);
  // Ink gaps: erase small deterministic flecks so it reads as stamped ink.
  let seed = 19;
  const rnd = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 240; i++) {
    g.beginPath();
    g.arc(rnd() * c.width, rnd() * c.height, 0.8 + rnd() * 3.2, 0, Math.PI * 2);
    g.fill();
  }
  g.globalCompositeOperation = "source-over";
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeShadowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 64, 8, 128, 64, 120);
  grad.addColorStop(0, "rgba(10,11,13,0.55)");
  grad.addColorStop(0.55, "rgba(10,11,13,0.22)");
  grad.addColorStop(1, "rgba(10,11,13,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 128);
  return new CanvasTexture(c);
}

export function mountStamp3D(host: HTMLElement): Stamp3DHandle {
  const canvas = document.createElement("canvas");
  canvas.className = "stamp3d-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1.6, 0.1, 60);
  // Part 3: frame the whole stamp, handle included, with ~24px of padding. The fit is
  // computed from the scene bounding box in fitCamera() below.
  const camBase = new Vector3(0, 3.15, 5.25);
  const camTarget = new Vector3(0, 0.9, 0);
  camera.position.copy(camBase);
  camera.lookAt(camTarget);

  scene.add(new AmbientLight(0xffffff, 1.55));
  const key = new DirectionalLight(0xfff3e0, 2.1);
  key.position.set(-3, 6, 4);
  scene.add(key);
  const rim = new DirectionalLight(0xffe6cf, 0.7);
  rim.position.set(4, 2.5, -3);
  scene.add(rim);

  const paperTex = makePaperTexture();
  const markTex = makeMarkTexture();
  const shadowTex = makeShadowTexture();

  const root = new Group();
  scene.add(root);

  const paperMat = new MeshStandardMaterial({ map: paperTex, roughness: 0.96, metalness: 0 });
  const paper = new Mesh(new PlaneGeometry(3.3, 2.19), paperMat);
  paper.rotation.x = -Math.PI / 2;
  root.add(paper);

  // Flat contact shadow under the press: a plain soft rectangle, not a blurred smudge.
  const shadowMat = new MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.3, depthWrite: false });
  const shadow = new Mesh(new PlaneGeometry(1.86, 0.78), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.012, 0.05);
  root.add(shadow);

  // Vermilion APPROVED mark, hidden until the press lands.
  const markMat = new MeshBasicMaterial({ map: markTex, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide });
  const mark = new Mesh(new PlaneGeometry(1.62, 0.665), markMat);
  mark.rotation.x = -Math.PI / 2;
  mark.rotation.z = -0.055;
  mark.position.set(0.02, 0.014, 0.05);
  mark.visible = false;
  root.add(mark);

  // The stamp press: handle knob, neck, collar, body block and base plate.
  const press = new Group();
  const bodyMat = new MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.45, metalness: 0.25 });
  const knobMat = new MeshStandardMaterial({ color: 0x22252b, roughness: 0.35, metalness: 0.3 });
  const collarMat = new MeshStandardMaterial({ color: 0x3a2f28, roughness: 0.55, metalness: 0.35 });
  const baseMat = new MeshStandardMaterial({ color: INK, roughness: 0.7, metalness: 0.1 });

  const block = new Mesh(new BoxGeometry(1.72, 0.34, 0.68), bodyMat);
  block.position.y = 0;
  press.add(block);
  const plate = new Mesh(new BoxGeometry(1.78, 0.07, 0.73), baseMat);
  plate.position.y = -0.2;
  press.add(plate);
  const collar = new Mesh(new CylinderGeometry(0.27, 0.34, 0.14, 28), collarMat);
  collar.position.y = 0.24;
  press.add(collar);
  const neck = new Mesh(new CylinderGeometry(0.13, 0.17, 0.72, 24), bodyMat);
  neck.position.y = 0.66;
  press.add(neck);
  const knob = new Mesh(new SphereGeometry(0.3, 28, 18), knobMat);
  knob.scale.y = 0.82;
  knob.position.y = 1.1;
  press.add(knob);

  const REST_Y = 1.2;
  const DOWN_Y = 0.44;
  press.position.set(0, REST_Y, 0.05);
  root.add(press);

  // Press state.
  const DURATION = 1600;
  const IMPACT = 0.44;
  const RELEASE = 0.62;
  let pressStart = -1;
  let running = false;
  let visible = true;
  let raf = 0;
  let tiltTX = 0;
  let tiltTY = 0;
  let tiltX = 0;
  let tiltY = 0;
  let lastT = 0;

  const easeIn = (t: number): number => t * t;
  const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);
  const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

  // Fit the camera so the whole scene (press at rest + paper) is inside the frame with
  // about 24px of padding on every side of the canvas.
  const fitCamera = (): void => {
    root.updateWorldMatrix(true, true);
    const box = new Box3().setFromObject(root);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const vFov = (camera.fov * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    // Part 3 fix: fit by the projected bounding-box corners, not by its width and height
    // alone. A corner that sits closer to the camera looks larger, which clipped the press.
    const padPx = 26;
    const padRatio = host.clientHeight > 0 ? Math.max(0.05, padPx / host.clientHeight) : 0.09;
    const limit = 1 - padRatio * 2;
    const dir = camBase.clone().sub(camTarget).normalize();
    const corners: Vector3[] = [];
    for (const x of [box.min.x, box.max.x])
      for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z]) corners.push(new Vector3(x, y, z));
    const place = (dist: number): void => {
      camera.position.copy(dir.clone().multiplyScalar(dist).add(center));
      camera.lookAt(center);
      camera.updateMatrixWorld(true);
    };
    const inside = (): boolean =>
      corners.every((c) => {
        const p = c.clone().project(camera);
        return Math.abs(p.x) <= limit && Math.abs(p.y) <= limit;
      });
    const distV = size.y / 2 / Math.tan(vFov / 2) / limit;
    const distH = size.x / 2 / Math.tan(hFov / 2) / limit;
    let dist = Math.max(distV, distH, 3) * 1.05;
    place(dist);
    for (let i = 0; i < 40 && !inside(); i++) {
      dist *= 1.04;
      place(dist);
    }
    camBase.copy(camera.position);
    camTarget.copy(center);
  };

  const applyTilt = (): void => {
    camera.position.x = camBase.x + tiltX * 0.36;
    camera.position.y = camBase.y + tiltY * 0.2;
    camera.lookAt(camTarget);
  };

  const frame = (now: number): void => {
    raf = 0;
    if (!visible) {
      running = false;
      return;
    }
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
    lastT = now;
    let busy = false;

    // Smooth pointer tilt.
    tiltX += (tiltTX - tiltX) * Math.min(1, dt * 7);
    tiltY += (tiltTY - tiltY) * Math.min(1, dt * 7);
    if (Math.abs(tiltTX - tiltX) > 0.001 || Math.abs(tiltTY - tiltY) > 0.001) busy = true;
    applyTilt();

    if (pressStart >= 0) {
      const t = (now - pressStart) / DURATION;
      if (t >= 1) {
        press.position.y = REST_Y;
        press.scale.set(1, 1, 1);
        mark.visible = true;
        markMat.opacity = 1;
        mark.scale.set(1, 1, 1);
        pressStart = -1;
      } else {
        busy = true;
        if (t < IMPACT) {
          const k = easeIn(t / IMPACT);
          press.position.y = REST_Y - (REST_Y - DOWN_Y) * k;
          mark.visible = false;
          markMat.opacity = 0;
        } else if (t < RELEASE) {
          press.position.y = DOWN_Y;
          const k = clamp01((t - IMPACT) / 0.06);
          mark.visible = true;
          markMat.opacity = k;
          const s = 1.1 - 0.1 * easeOut(k);
          mark.scale.set(s, s, s);
          // Small paper bounce on impact.
          paper.position.y = -0.018 * Math.sin(clamp01((t - IMPACT) / 0.12) * Math.PI);
        } else {
          const k = easeOut(clamp01((t - RELEASE) / (1 - RELEASE)));
          press.position.y = DOWN_Y + (REST_Y - DOWN_Y) * k;
          paper.position.y = 0;
          mark.visible = true;
          markMat.opacity = 1;
          mark.scale.set(1, 1, 1);
        }
      }
    }
    renderer.render(scene, camera);
    if (busy) {
      raf = requestAnimationFrame(frame);
    } else {
      running = false;
    }
  };

  const ensureLoop = (): void => {
    if (running || !visible) return;
    running = true;
    lastT = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const pressNow = (): void => {
    pressStart = performance.now();
    host.classList.add("is-pressed");
    ensureLoop();
  };

  const resize = (): void => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fitCamera();
    renderer.render(scene, camera);
  };

  // First press happens when the scene scrolls into view.
  const viewObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        visible = entry.isIntersecting;
        if (visible) {
          if (pressStart < 0 && !host.dataset.pressed) {
            host.dataset.pressed = "1";
            // Wait two frames so the canvas has been painted before the press starts.
            requestAnimationFrame(() => requestAnimationFrame(pressNow));
          } else {
            ensureLoop();
          }
        } else {
          running = false;
          if (raf) cancelAnimationFrame(raf);
          raf = 0;
        }
      }
    },
    { threshold: 0.35 },
  );
  viewObserver.observe(host);

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // Hover and tap trigger the press again. Pointer tilt only on fine pointers.
  host.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") pressNow();
  });
  host.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).closest("[data-stamp3d-btn]")) return;
    pressNow();
  });
  // The button sits below the scene, outside the paper (Part 3).
  const button =
    host.querySelector<HTMLButtonElement>("[data-stamp3d-btn]") ??
    host.parentElement?.querySelector<HTMLButtonElement>("[data-stamp3d-btn]") ??
    undefined;
  button?.addEventListener("click", pressNow);
  const onMove = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse") return;
    const rect = host.getBoundingClientRect();
    tiltTX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    tiltTY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    ensureLoop();
  };
  const onLeave = (): void => {
    tiltTX = 0;
    tiltTY = 0;
    ensureLoop();
  };
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerleave", onLeave);

  // Redraw textures once web fonts are ready, then render.
  if (document.fonts?.ready) {
    document.fonts.ready
      .then(() => {
        paperTex.image = makePaperTexture().image;
        paperTex.needsUpdate = true;
        markTex.image = makeMarkTexture().image;
        markTex.needsUpdate = true;
        renderer.render(scene, camera);
      })
      .catch(() => undefined);
  }

  host.classList.add("is-live");

  return {
    press: pressNow,
    dispose: () => {
      viewObserver.disconnect();
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      paperTex.dispose();
      markTex.dispose();
      shadowTex.dispose();
      paperMat.dispose();
      markMat.dispose();
      shadowMat.dispose();
      bodyMat.dispose();
      knobMat.dispose();
      collarMat.dispose();
      baseMat.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
