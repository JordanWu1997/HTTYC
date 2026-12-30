import * as THREE from 'three';

export interface Noir3DOptions {
  container: HTMLElement;
  coat?: 'calico' | 'obsidian';
  /** @deprecated Use `coat` ('calico' | 'obsidian') instead — decoupled from page light/dark theme! */
  theme?: 'light' | 'dark';
  width?: number;
  height?: number;
  interactiveOrbit?: boolean;
  transparent?: boolean;
}

/**
 * Generates a crisp procedural Calico or Obsidian PBR/Toon coat texture using Canvas2D
 * so 3D Noir needs zero external image assets and switches coats instantaneously!
 */
function createCoatTexture(theme: 'light' | 'dark'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (theme === 'dark') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#363330');
    grad.addColorStop(0.55, '#1f1d1c');
    grad.addColorStop(1, '#131211');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    // Subtle velvety fur micro-texture
    ctx.fillStyle = 'rgba(255,248,236,0.03)';
    for (let i = 0; i < 420; i++) {
      const x = (i * 73) % 512;
      const y = (i * 137) % 512;
      ctx.fillRect(x, y, 3, 1);
    }
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#fffdf8');
    grad.addColorStop(0.65, '#f8f0e2');
    grad.addColorStop(1, '#ebe0cc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Warm Calico Ginger patches
    ctx.fillStyle = '#c9673b';
    const gingerPatches = [
      [110, 140, 88, 66, 0.3],
      [370, 175, 95, 72, -0.25],
      [250, 85, 70, 48, 0.1],
      [410, 340, 74, 52, 0.4],
    ];
    for (const [x, y, rx, ry, rot] of gingerPatches) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }

    // Calico Charcoal patches
    ctx.fillStyle = '#262422';
    const darkPatches = [
      [185, 115, 68, 52, -0.35],
      [310, 260, 78, 58, 0.2],
      [95, 315, 66, 48, -0.15],
    ];
    for (const [x, y, rx, ry, rot] of darkPatches) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * True 3D Stylized Feline Renderer for HTTYC powered by Three.js!
 * Strictly 2 articulated ears, 4 articulated legs + paws + pink toe beans,
 * 5-segment articulated tail, glowing 3D amber eyes with pupils & lids,
 * live Calico/Obsidian coat switching, drag-to-orbit camera, and all 58 behaviors.
 */
export class Noir3DRenderer {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private rafId = 0;
  private lastTs = 0;
  private elapsed = 0;
  private behavior = 'idle';
  private theme: 'light' | 'dark';
  private destroyed = false;

  // Interactive 3D Orbit State
  private orbitYaw = 0.24;
  private orbitPitch = 0.16;
  private targetYaw = 0.24;
  private targetPitch = 0.16;
  private dragging = false;
  private lastPtrX = 0;
  private lastPtrY = 0;

  // Materials swapped on coat change
  private coatMat: THREE.MeshStandardMaterial;
  private earLMat: THREE.MeshStandardMaterial;
  private earRMat: THREE.MeshStandardMaterial;
  private pawAccentMat: THREE.MeshStandardMaterial;
  private innerEarMat: THREE.MeshStandardMaterial;
  private coatTex: THREE.CanvasTexture;

  // Articulated 3D Rig Nodes (Strictly 2 ears, 4 legs, 5-segment tail)
  private catRoot = new THREE.Group();
  private bodyPivot = new THREE.Group();
  private headPivot = new THREE.Group();
  private earLPivot = new THREE.Group();
  private earRPivot = new THREE.Group();
  private legFL = new THREE.Group();
  private legFR = new THREE.Group();
  private legBL = new THREE.Group();
  private legBR = new THREE.Group();
  private tailSegs: THREE.Group[] = [];
  private pupilL!: THREE.Mesh;
  private pupilR!: THREE.Mesh;
  private eyeOpenL!: THREE.Group;
  private eyeOpenR!: THREE.Group;
  private eyeClosedL!: THREE.Mesh;
  private eyeClosedR!: THREE.Mesh;
  private tongueMesh!: THREE.Mesh;
  private yawnMouthGroup!: THREE.Group;
  private hissMouthGroup!: THREE.Group;
  private shadowDisc!: THREE.Mesh;

  // Action-specific 3D props
  private heartProp!: THREE.Group;
  private luckyProp!: THREE.Group;
  private foodBowlProp!: THREE.Group;
  private waterDishProp!: THREE.Group;
  private litterBoxProp!: THREE.Group;
  private yarnProp!: THREE.Group;
  private bookProp!: THREE.Group;
  private catnipProp!: THREE.Group;
  private sunbeamProp!: THREE.Mesh;
  private puffSpikes!: THREE.Group;
  private waterDrops!: THREE.Group;

  constructor(opts: Noir3DOptions) {
    this.container = opts.container;
    this.theme = opts.coat
      ? (opts.coat === 'obsidian' ? 'dark' : 'light')
      : (opts.theme ?? 'light');

    const w = opts.width || Math.max(220, this.container.clientWidth || 320);
    const h = opts.height || Math.max(190, this.container.clientHeight || 220);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 40);
    this.camera.position.set(0.7, 1.05, 4.15);
    this.camera.lookAt(0, 0.52, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: opts.transparent !== false,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.cursor = opts.interactiveOrbit !== false ? 'grab' : 'default';
    this.container.appendChild(this.renderer.domElement);

    // Warm 3-Point Observatory Studio Lighting
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0x6b5c4d, 1.15);
    this.scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
    keyLight.position.set(2.8, 4.4, 3.6);
    this.scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xf6b292, 0.96);
    rimLight.position.set(-3.2, 2.7, -2.6);
    this.scene.add(rimLight);

    // Coat & Accent Materials
    this.coatTex = createCoatTexture(this.theme);
    this.coatMat = new THREE.MeshStandardMaterial({
      map: this.coatTex,
      roughness: 0.76,
      metalness: 0.04,
    });
    this.earLMat = new THREE.MeshStandardMaterial({
      color: this.theme === 'dark' ? 0x1a1918 : 0x262422,
      roughness: 0.78,
    });
    this.earRMat = new THREE.MeshStandardMaterial({
      color: this.theme === 'dark' ? 0x1a1918 : 0xc9673b,
      roughness: 0.78,
    });
    this.pawAccentMat = new THREE.MeshStandardMaterial({
      color: this.theme === 'dark' ? 0x1a1918 : 0xfff8ec,
      roughness: 0.78,
    });
    this.innerEarMat = new THREE.MeshStandardMaterial({
      color: this.theme === 'dark' ? 0x7a4c56 : 0xf0aeb8,
      roughness: 0.85,
    });

    this.buildCatRig();
    this.buildActionProps();
    this.scene.add(this.catRoot);

    if (opts.interactiveOrbit !== false) {
      this.bindOrbit();
    }
    this.start();
  }

  private buildCatRig(): void {
    const pinkPadMat = new THREE.MeshStandardMaterial({ color: 0xf29ab0, roughness: 0.55 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x100f0f, roughness: 0.15, metalness: 0.1 });
    const amberMat = new THREE.MeshStandardMaterial({
      color: 0xf5bf34,
      emissive: 0x9c6500,
      emissiveIntensity: 0.25,
      roughness: 0.2,
    });
    const closedLidMat = new THREE.MeshStandardMaterial({ color: 0x3b3732, roughness: 0.7 });
    const whiskerMat = new THREE.MeshBasicMaterial({ color: 0x8f897e });

    // Soft 3D Ground Contact Shadow Disc
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d')!;
    const sgrad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    sgrad.addColorStop(0, 'rgba(28,22,16,0.36)');
    sgrad.addColorStop(0.65, 'rgba(28,22,16,0.14)');
    sgrad.addColorStop(1, 'rgba(28,22,16,0)');
    sctx.fillStyle = sgrad;
    sctx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    this.shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.45),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    this.shadowDisc.rotation.x = -Math.PI / 2;
    this.shadowDisc.position.y = 0.004;
    this.catRoot.add(this.shadowDisc);

    // Body Pivot (center of feline mass)
    this.bodyPivot.position.set(0, 0.56, 0);
    this.catRoot.add(this.bodyPivot);

    // Plump 3D Feline Torso (rounded capsule/ellipsoid)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 22), this.coatMat);
    torso.scale.set(0.95, 0.88, 1.38);
    this.bodyPivot.add(torso);

    // Soft Chest Fluff
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), this.pawAccentMat);
    chest.position.set(0, -0.02, 0.36);
    chest.scale.set(0.92, 0.96, 0.72);
    this.bodyPivot.add(chest);

    // Rounded Hind Haunches (left & right hip depth)
    const haunchGeo = new THREE.SphereGeometry(0.23, 18, 14);
    const haunchL = new THREE.Mesh(haunchGeo, this.coatMat);
    haunchL.position.set(-0.24, -0.09, -0.32);
    haunchL.scale.set(0.85, 1.05, 1.1);
    const haunchR = new THREE.Mesh(haunchGeo, this.coatMat);
    haunchR.position.set(0.24, -0.09, -0.32);
    haunchR.scale.set(0.85, 1.05, 1.1);
    this.bodyPivot.add(haunchL, haunchR);

    // Helper: Build 1 Articulated Leg with Paw & Pink 3D Toe Beans underneath (called strictly 4 times!)
    const makeLeg = (isFront: boolean): THREE.Group => {
      const g = new THREE.Group();
      const legMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.088, isFront ? 0.32 : 0.28, 8, 14),
        isFront ? this.pawAccentMat : this.coatMat
      );
      legMesh.position.y = -0.22;
      g.add(legMesh);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), this.pawAccentMat);
      paw.scale.set(1.0, 0.68, 1.24);
      paw.position.set(0, -0.43, 0.045);
      g.add(paw);

      // Pink Toe Beans on underside of paw (visible when raising paws or rolling belly-up!)
      const mainPad = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), pinkPadMat);
      mainPad.scale.set(1.1, 0.4, 1.0);
      mainPad.position.set(0, -0.495, 0.045);
      g.add(mainPad);
      for (const tx of [-0.042, 0, 0.042]) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), pinkPadMat);
        toe.position.set(tx, -0.492, 0.105);
        g.add(toe);
      }
      return g;
    };

    // Strictly 4 Articulated Legs anchored at shoulders & hips!
    this.legFL = makeLeg(true);
    this.legFL.position.set(-0.2, -0.08, 0.34);
    this.legFR = makeLeg(true);
    this.legFR.position.set(0.2, -0.08, 0.34);
    this.legBL = makeLeg(false);
    this.legBL.position.set(-0.23, -0.08, -0.34);
    this.legBR = makeLeg(false);
    this.legBR.position.set(0.23, -0.08, -0.34);
    this.bodyPivot.add(this.legFL, this.legFR, this.legBL, this.legBR);

    // 5-Segment Articulated Curved 3D Tail
    let parentTail: THREE.Object3D = this.bodyPivot;
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Group();
      if (i === 0) seg.position.set(0, 0.06, -0.54);
      else seg.position.set(0, 0.16, -0.03);
      const radius = 0.066 - i * 0.005;
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, 0.13, 6, 12), i >= 3 ? this.earRMat : this.coatMat);
      mesh.position.y = 0.08;
      seg.add(mesh);
      parentTail.add(seg);
      this.tailSegs.push(seg);
      parentTail = seg;
    }

    // Articulated 3D Head Pivot
    this.headPivot.position.set(0, 0.3, 0.44);
    this.bodyPivot.add(this.headPivot);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.39, 30, 24), this.coatMat);
    headMesh.scale.set(1.08, 0.94, 0.98);
    this.headPivot.add(headMesh);

    // Soft Plump Cheeks + Muzzle Snout
    const cheekGeo = new THREE.SphereGeometry(0.14, 14, 12);
    const cheekL = new THREE.Mesh(cheekGeo, this.pawAccentMat);
    cheekL.position.set(-0.15, -0.09, 0.28);
    cheekL.scale.set(1.1, 0.85, 0.72);
    const cheekR = new THREE.Mesh(cheekGeo, this.pawAccentMat);
    cheekR.position.set(0.15, -0.09, 0.28);
    cheekR.scale.set(1.1, 0.85, 0.72);
    this.headPivot.add(cheekL, cheekR);

    // Strictly 2 Articulated 3D Ears (Left + Right)
    const buildEar = (mat: THREE.Material, side: -1 | 1): THREE.Group => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.25, 0.26, -0.02);
      eg.rotation.z = -side * 0.24;
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.34, 12), mat);
      outer.position.y = 0.14;
      outer.scale.set(1, 1, 0.65);
      eg.add(outer);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 10), this.innerEarMat);
      inner.position.set(0, 0.12, 0.048);
      inner.scale.set(1, 1, 0.45);
      eg.add(inner);
      return eg;
    };
    this.earLPivot = buildEar(this.earLMat, -1);
    this.earRPivot = buildEar(this.earRMat, 1);
    this.headPivot.add(this.earLPivot, this.earRPivot);

    // Expressive 3D Glowing Amber Eyes + Pupils + Catchlights + Closed Smile Lids
    const buildEye = (side: -1 | 1) => {
      const openG = new THREE.Group();
      openG.position.set(side * 0.155, 0.03, 0.335);
      openG.rotation.y = side * 0.22;
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.092, 18, 14), amberMat);
      iris.scale.set(1.0, 1.08, 0.55);
      openG.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), pupilMat);
      pupil.scale.set(0.75, 1.25, 0.55);
      pupil.position.z = 0.036;
      openG.add(pupil);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), whiteMat);
      glint.position.set(-0.028, 0.036, 0.062);
      openG.add(glint);

      const closedArc = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 16, Math.PI), closedLidMat);
      closedArc.position.set(side * 0.155, 0.035, 0.355);
      closedArc.rotation.y = side * 0.22;
      closedArc.rotation.z = Math.PI;
      closedArc.visible = false;

      this.headPivot.add(openG, closedArc);
      return { openG, pupil, closedArc };
    };
    const eL = buildEye(-1);
    const eR = buildEye(1);
    this.eyeOpenL = eL.openG;
    this.eyeOpenR = eR.openG;
    this.pupilL = eL.pupil;
    this.pupilR = eR.pupil;
    this.eyeClosedL = eL.closedArc;
    this.eyeClosedR = eR.closedArc;

    // Cute 3D Pink Button Nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), pinkPadMat);
    nose.scale.set(1.2, 0.85, 0.75);
    nose.position.set(0, -0.055, 0.395);
    this.headPivot.add(nose);

    // 3D Blep Tongue
    this.tongueMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.032, 0.055, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xf38ba8, roughness: 0.45 })
    );
    this.tongueMesh.position.set(0, -0.145, 0.385);
    this.tongueMesh.rotation.x = 0.45;
    this.tongueMesh.visible = false;
    this.headPivot.add(this.tongueMesh);

    // 3D Fang Yawn Mouth
    this.yawnMouthGroup = new THREE.Group();
    this.yawnMouthGroup.position.set(0, -0.135, 0.37);
    const yawnCavity = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x992b47, roughness: 0.6 })
    );
    yawnCavity.scale.set(1.15, 0.95, 0.45);
    this.yawnMouthGroup.add(yawnCavity);
    for (const fx of [-0.042, 0.042]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.048, 8), whiteMat);
      fang.position.set(fx, 0.04, 0.035);
      fang.rotation.x = Math.PI;
      this.yawnMouthGroup.add(fang);
    }
    this.yawnMouthGroup.visible = false;
    this.headPivot.add(this.yawnMouthGroup);

    // 3D Hiss Mouth
    this.hissMouthGroup = this.yawnMouthGroup.clone();
    this.hissMouthGroup.scale.set(0.82, 0.62, 0.8);
    this.hissMouthGroup.visible = false;
    this.headPivot.add(this.hissMouthGroup);

    // 6 Delicate 3D Whiskers
    const wGeo = new THREE.CylinderGeometry(0.005, 0.003, 0.34, 6);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const w = new THREE.Mesh(wGeo, whiskerMat);
        w.position.set(side * 0.3, -0.07 - i * 0.035, 0.3);
        w.rotation.z = Math.PI / 2 + side * (0.14 - i * 0.14);
        w.rotation.y = -side * 0.28;
        this.headPivot.add(w);
      }
    }

    // 3D Spiky Fur Tufts along Back (puff / hiss / crab_walk / arch / startle)
    this.puffSpikes = new THREE.Group();
    const spikeMat = this.earRMat;
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), spikeMat);
      s.position.set(0, 0.38 - Math.abs(i - 2.5) * 0.025, 0.25 - i * 0.16);
      s.rotation.x = -0.25 + i * 0.08;
      this.puffSpikes.add(s);
    }
    this.puffSpikes.visible = false;
    this.bodyPivot.add(this.puffSpikes);
  }

  private buildActionProps(): void {
    // 3D Floating Pink Heart (slow_blink, headbonk)
    this.heartProp = new THREE.Group();
    const heartMat = new THREE.MeshStandardMaterial({ color: 0xf0658c, emissive: 0x701a35, emissiveIntensity: 0.25, roughness: 0.35 });
    const hL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), heartMat);
    hL.position.set(-0.05, 0.04, 0);
    const hR = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), heartMat);
    hR.position.set(0.05, 0.04, 0);
    const hTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 10), heartMat);
    hTip.position.set(0, -0.045, 0);
    hTip.rotation.x = Math.PI;
    this.heartProp.add(hL, hR, hTip);
    this.heartProp.position.set(0.36, 1.38, 0.35);
    this.heartProp.visible = false;
    this.catRoot.add(this.heartProp);

    // 3D Lucky Cat Collar + Gold Bell + Koban Coin
    this.luckyProp = new THREE.Group();
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.036, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.45 })
    );
    collar.rotation.x = Math.PI / 2 + 0.3;
    collar.position.set(0, 0.16, 0.38);
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xf7c948, metalness: 0.65, roughness: 0.25 })
    );
    bell.position.set(0, 0.06, 0.62);
    this.luckyProp.add(collar, bell);
    this.luckyProp.visible = false;
    this.bodyPivot.add(this.luckyProp);

    // 3D Food Bowl
    this.foodBowlProp = new THREE.Group();
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.31, 0.14, 20),
      new THREE.MeshStandardMaterial({ color: 0xa34e37, roughness: 0.4 })
    );
    bowl.position.y = 0.07;
    const kibble = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 10),
      new THREE.MeshStandardMaterial({ color: 0xd99a3b, roughness: 0.85 })
    );
    kibble.scale.set(1, 0.35, 1);
    kibble.position.y = 0.13;
    this.foodBowlProp.add(bowl, kibble);
    this.foodBowlProp.position.set(0, 0, 0.92);
    this.foodBowlProp.visible = false;
    this.catRoot.add(this.foodBowlProp);

    // 3D Water/Milk Dish
    this.waterDishProp = new THREE.Group();
    const saucer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.25, 0.1, 20),
      new THREE.MeshStandardMaterial({ color: 0xf2eee5, roughness: 0.3 })
    );
    saucer.position.y = 0.05;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.23, 0.02, 20),
      new THREE.MeshStandardMaterial({ color: 0x5aa9e6, roughness: 0.12, metalness: 0.1 })
    );
    water.position.y = 0.1;
    this.waterDishProp.add(saucer, water);
    this.waterDishProp.position.set(0, 0, 0.92);
    this.waterDishProp.visible = false;
    this.catRoot.add(this.waterDishProp);

    // 3D Litter Box
    this.litterBoxProp = new THREE.Group();
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.18, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x6f9c88, roughness: 0.55 })
    );
    tray.position.y = 0.09;
    const sand = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.05, 0.72),
      new THREE.MeshStandardMaterial({ color: 0xdfd2b8, roughness: 0.95 })
    );
    sand.position.y = 0.17;
    this.litterBoxProp.add(tray, sand);
    this.litterBoxProp.position.set(0, 0, 0.05);
    this.litterBoxProp.visible = false;
    this.catRoot.add(this.litterBoxProp);

    // 3D Yarn Ball
    this.yarnProp = new THREE.Group();
    const yBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.85 })
    );
    this.yarnProp.add(yBall);
    this.yarnProp.position.set(0.55, 0.18, 0.75);
    this.yarnProp.visible = false;
    this.catRoot.add(this.yarnProp);

    // 3D Mini Open Book (reading_buddy)
    this.bookProp = new THREE.Group();
    const pageMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.7 });
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.18), pageMat);
    pL.position.set(-0.11, 0, 0);
    pL.rotation.z = 0.25;
    const pR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.18), pageMat);
    pR.position.set(0.11, 0, 0);
    pR.rotation.z = -0.25;
    this.bookProp.add(pL, pR);
    this.bookProp.position.set(0, 0.08, 0.9);
    this.bookProp.visible = false;
    this.catRoot.add(this.bookProp);

    // 3D Catnip Leaves
    this.catnipProp = new THREE.Group();
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x5eb886, roughness: 0.65 });
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), leafMat);
      leaf.scale.set(1.4, 0.3, 0.8);
      leaf.position.set((i - 1.5) * 0.11, 0.03, (i % 2) * 0.08);
      leaf.rotation.y = i * 0.8;
      this.catnipProp.add(leaf);
    }
    this.catnipProp.position.set(0.45, 0, 0.72);
    this.catnipProp.visible = false;
    this.catRoot.add(this.catnipProp);

    // 3D Golden Sunbeam Cone
    this.sunbeamProp = new THREE.Mesh(
      new THREE.ConeGeometry(1.05, 2.5, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd666, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
    );
    this.sunbeamProp.position.set(-0.2, 1.1, 0);
    this.sunbeamProp.rotation.z = -0.24;
    this.sunbeamProp.visible = false;
    this.catRoot.add(this.sunbeamProp);

    // 3D Water Droplets (paw_shake)
    this.waterDrops = new THREE.Group();
    const dropMat = new THREE.MeshStandardMaterial({ color: 0x5aa9e6, roughness: 0.15 });
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.035 - i * 0.006, 8, 8), dropMat);
      d.position.set(0.32 + i * 0.12, 0.38 + i * 0.1, 0.52);
      this.waterDrops.add(d);
    }
    this.waterDrops.visible = false;
    this.catRoot.add(this.waterDrops);
  }

  private bindOrbit(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e: PointerEvent) => {
      this.dragging = true;
      this.lastPtrX = e.clientX;
      this.lastPtrY = e.clientY;
      dom.style.cursor = 'grabbing';
      try { dom.setPointerCapture(e.pointerId); } catch {}
    });
    dom.addEventListener('pointermove', (e: PointerEvent) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastPtrX;
      const dy = e.clientY - this.lastPtrY;
      this.targetYaw += dx * 0.011;
      this.targetPitch = Math.max(-0.25, Math.min(0.95, this.targetPitch + dy * 0.008));
      this.lastPtrX = e.clientX;
      this.lastPtrY = e.clientY;
    });
    const up = (e: PointerEvent) => {
      this.dragging = false;
      dom.style.cursor = 'grab';
      try { dom.releasePointerCapture(e.pointerId); } catch {}
    };
    dom.addEventListener('pointerup', up);
    dom.addEventListener('pointercancel', up);
  }

  setCoat(coat: 'calico' | 'obsidian'): void {
    this.setTheme(coat === 'obsidian' ? 'dark' : 'light');
  }

  getCoat(): 'calico' | 'obsidian' {
    return this.theme === 'dark' ? 'obsidian' : 'calico';
  }

  setTheme(theme: 'light' | 'dark'): void {
    if (this.theme === theme) return;
    this.theme = theme;
    this.coatTex.dispose();
    this.coatTex = createCoatTexture(theme);
    this.coatMat.map = this.coatTex;
    this.coatMat.needsUpdate = true;
    this.earLMat.color.setHex(theme === 'dark' ? 0x1a1918 : 0x262422);
    this.earRMat.color.setHex(theme === 'dark' ? 0x1a1918 : 0xc9673b);
    this.pawAccentMat.color.setHex(theme === 'dark' ? 0x1a1918 : 0xfff8ec);
    this.innerEarMat.color.setHex(theme === 'dark' ? 0x7a4c56 : 0xf0aeb8);
  }

  setBehavior(act: string): void {
    this.behavior = act || 'idle';
  }

  setOrbit(yaw: number, pitch = 0.16): void {
    this.orbitYaw = yaw;
    this.targetYaw = yaw;
    this.orbitPitch = pitch;
    this.targetPitch = pitch;
  }

  resize(width?: number, height?: number): void {
    const w = width || Math.max(180, this.container.clientWidth || 320);
    const h = height || Math.max(160, this.container.clientHeight || 220);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private setEyesClosed(closed: boolean): void {
    this.eyeOpenL.visible = !closed;
    this.eyeOpenR.visible = !closed;
    this.eyeClosedL.visible = closed;
    this.eyeClosedR.visible = closed;
  }

  private setPupilScale(s: number): void {
    this.pupilL.scale.set(0.75 * s, 1.25 * Math.min(1.2, s), 0.55);
    this.pupilR.scale.set(0.75 * s, 1.25 * Math.min(1.2, s), 0.55);
  }

  /** Evaluates the 3D skeletal pose for any of the 58 HTTYC behaviors at time t (seconds). */
  stepPose(t: number): void {
    const b = this.behavior;

    // Reset rig to clean neutral quadruped baseline
    this.bodyPivot.position.set(0, 0.56, 0);
    this.bodyPivot.rotation.set(0, 0, 0);
    this.bodyPivot.scale.set(1, 1, 1);
    this.headPivot.position.set(0, 0.3, 0.44);
    this.headPivot.rotation.set(0, 0, 0);
    this.earLPivot.rotation.set(0, 0, 0.24);
    this.earRPivot.rotation.set(0, 0, -0.24);
    for (const l of [this.legFL, this.legFR, this.legBL, this.legBR]) {
      l.visible = true;
      l.rotation.set(0, 0, 0);
      l.scale.set(1, 1, 1);
    }
    this.legFL.position.set(-0.2, -0.08, 0.34);
    this.legFR.position.set(0.2, -0.08, 0.34);
    this.legBL.position.set(-0.23, -0.08, -0.34);
    this.legBR.position.set(0.23, -0.08, -0.34);
    this.setEyesClosed(false);
    this.setPupilScale(1.0);
    this.tongueMesh.visible = false;
    this.yawnMouthGroup.visible = false;
    this.hissMouthGroup.visible = false;
    this.heartProp.visible = false;
    this.luckyProp.visible = false;
    this.foodBowlProp.visible = false;
    this.waterDishProp.visible = false;
    this.litterBoxProp.visible = false;
    this.yarnProp.visible = false;
    this.bookProp.visible = false;
    this.catnipProp.visible = false;
    this.sunbeamProp.visible = false;
    this.puffSpikes.visible = false;
    this.waterDrops.visible = false;
    this.shadowDisc.scale.set(1, 1, 1);

    // Subtle universal ribcage breathing
    const breath = 1 + Math.sin(t * 2.4) * 0.022;
    this.bodyPivot.scale.y = breath;

    // Articulated 5-segment procedural 3D tail sway
    const tailFreq = b === 'zoomie' || b === 'butt_wiggle' || b === 'tail_chase' ? 9.0 : 2.6;
    const tailAmp = b === 'nap' || b === 'loaf' ? 0.08 : 0.22;
    this.tailSegs.forEach((seg, idx) => {
      seg.rotation.z = Math.sin(t * tailFreq - idx * 0.55) * tailAmp;
      seg.rotation.x = idx === 0 ? -0.35 : 0.14;
    });

    // Natural occasional blink in neutral states
    const autoBlink = (t % 4.4) > 4.25;
    if (autoBlink) this.setEyesClosed(true);

    // Behavior-specific 3D skeletal animations across all 58 HTTYC behaviors!
    if (b === 'walk' || b === 'tightrope') {
      const spd = b === 'tightrope' ? 4.2 : 7.0;
      this.legFL.rotation.x = Math.sin(t * spd) * 0.45;
      this.legBR.rotation.x = Math.sin(t * spd) * 0.45;
      this.legFR.rotation.x = Math.sin(t * spd + Math.PI) * 0.45;
      this.legBL.rotation.x = Math.sin(t * spd + Math.PI) * 0.45;
      this.bodyPivot.position.y = 0.56 + Math.abs(Math.sin(t * spd)) * 0.04;
      if (b === 'tightrope') this.bodyPivot.rotation.z = Math.sin(t * 3.5) * 0.14;
    } else if (b === 'zoomie' || b === 'yarn_play') {
      const spd = 14.0;
      this.legFL.rotation.x = Math.sin(t * spd) * 0.72;
      this.legFR.rotation.x = Math.sin(t * spd + 0.35) * 0.72;
      this.legBL.rotation.x = -Math.sin(t * spd) * 0.72;
      this.legBR.rotation.x = -Math.sin(t * spd + 0.35) * 0.72;
      this.bodyPivot.position.y = 0.62 + Math.abs(Math.sin(t * spd)) * 0.12;
      this.bodyPivot.rotation.x = Math.cos(t * spd) * 0.14;
      this.setPupilScale(1.35);
      if (b === 'yarn_play') {
        this.yarnProp.visible = true;
        this.yarnProp.position.x = 0.42 + Math.sin(t * 5) * 0.25;
        this.yarnProp.position.y = 0.18 + Math.abs(Math.sin(t * 6)) * 0.14;
        this.yarnProp.rotation.z = t * 6;
      }
    } else if (b === 'blep') {
      this.tongueMesh.visible = true;
      this.headPivot.rotation.z = 0.14;
    } else if (b === 'slow_blink') {
      const phase = (t % 2.4) / 2.4;
      this.setEyesClosed(phase > 0.25 && phase < 0.75);
      this.heartProp.visible = true;
      this.heartProp.position.y = 1.32 + Math.sin(t * 3) * 0.08;
    } else if (b === 'headbonk' || b === 'chin_rub') {
      this.setEyesClosed(true);
      this.headPivot.rotation.x = 0.22 + Math.sin(t * 5) * 0.2;
      this.headPivot.rotation.z = Math.sin(t * 4) * 0.22;
      this.headPivot.position.z = 0.48 + Math.sin(t * 5) * 0.08;
      if (b === 'headbonk') {
        this.heartProp.visible = true;
        this.heartProp.position.y = 1.3 + Math.sin(t * 4) * 0.09;
      }
    } else if (b === 'yawn') {
      this.setEyesClosed(true);
      this.yawnMouthGroup.visible = true;
      this.headPivot.rotation.x = -0.22 - Math.sin(t * 2.5) * 0.08;
    } else if (b === 'lip_lick') {
      this.tongueMesh.visible = true;
      this.tongueMesh.rotation.z = Math.sin(t * 14) * 0.45;
    } else if (b === 'ekekek') {
      this.hissMouthGroup.visible = Math.sin(t * 28) > 0;
      this.setPupilScale(1.42);
      this.headPivot.rotation.x = -0.18;
    } else if (b === 'head_shake') {
      this.headPivot.rotation.z = Math.sin(t * 18) * 0.35;
      this.headPivot.rotation.y = Math.cos(t * 18) * 0.24;
    } else if (b === 'sneeze') {
      const p = (t % 1.3) / 1.3;
      this.setEyesClosed(true);
      this.earLPivot.rotation.z = 1.05;
      this.earRPivot.rotation.z = -1.05;
      this.headPivot.rotation.x = p < 0.45 ? -0.25 : 0.38;
      this.bodyPivot.position.y = p > 0.45 && p < 0.7 ? 0.66 : 0.56;
    } else if (b === 'airplane_ears') {
      this.earLPivot.rotation.z = 1.15;
      this.earRPivot.rotation.z = -1.15;
      this.setPupilScale(1.22);
    } else if (b === 'radar_ears') {
      this.earLPivot.rotation.y = Math.sin(t * 5) * 0.75;
      this.earRPivot.rotation.y = -Math.sin(t * 5) * 0.75;
      this.earLPivot.rotation.z = 0.24 + Math.cos(t * 5) * 0.22;
      this.earRPivot.rotation.z = -0.24 - Math.cos(t * 5) * 0.22;
    } else if (b === 'show_beans' || b === 'spready_toes' || b === 'screen_tap' || b === 'air_biscuits') {
      // Sit back slightly and raise the 2 real front legs so the pink 3D toe beans face the camera!
      this.bodyPivot.rotation.x = -0.45;
      this.bodyPivot.position.y = 0.52;
      this.headPivot.rotation.x = 0.38;
      const spread = b === 'spready_toes' ? 0.35 : 0.12;
      const waveL = b === 'screen_tap' || b === 'air_biscuits' ? Math.sin(t * 8) * 0.25 : Math.sin(t * 3) * 0.1;
      const waveR = b === 'screen_tap' || b === 'air_biscuits' ? Math.sin(t * 8 + Math.PI) * 0.25 : Math.sin(t * 3) * 0.1;
      this.legFL.rotation.set(-1.35 + waveL, 0, spread);
      this.legFR.rotation.set(-1.35 + waveR, 0, -spread);
    } else if (b === 'belly_trap' || b === 'bunny_kick') {
      // True 3D roll onto back showing soft belly & all 4 paws/toe beans!
      this.bodyPivot.position.y = 0.42;
      this.bodyPivot.rotation.z = Math.PI - 0.18;
      this.headPivot.rotation.z = -0.22;
      if (b === 'belly_trap') {
        this.setEyesClosed(true);
        this.legFL.rotation.x = -0.4;
        this.legFR.rotation.x = -0.3;
        this.legBL.rotation.x = 0.35;
        this.legBR.rotation.x = 0.35;
      } else {
        this.setPupilScale(1.35);
        this.legBL.rotation.x = Math.sin(t * 18) * 0.55;
        this.legBR.rotation.x = Math.sin(t * 18 + Math.PI) * 0.55;
        this.legFL.rotation.x = -0.5 + Math.sin(t * 14) * 0.22;
        this.legFR.rotation.x = -0.5 - Math.sin(t * 14) * 0.22;
      }
      this.shadowDisc.scale.set(1.2, 1.15, 1);
    } else if (b === 'slow_poke') {
      this.legFR.rotation.x = -0.7 - Math.max(0, Math.sin(t * 4)) * 0.55;
    } else if (b === 'paw_shake') {
      this.earLPivot.rotation.z = 1.05;
      this.earRPivot.rotation.z = -1.05;
      this.legFR.rotation.x = -0.95;
      this.legFR.rotation.z = Math.sin(t * 22) * 0.45;
      this.waterDrops.visible = true;
      this.waterDrops.position.y = (t * 0.8) % 0.35;
    } else if (b === 'ear_wash' || b === 'groom') {
      this.setEyesClosed(true);
      this.tongueMesh.visible = true;
      this.headPivot.rotation.x = 0.16;
      this.headPivot.rotation.z = -0.22;
      this.legFR.rotation.x = -1.85 + Math.sin(t * 7) * 0.22;
      this.legFR.rotation.z = 0.32;
    } else if (b === 'hind_scratch') {
      // Raise real right hind leg behind the right ear!
      this.setEyesClosed(true);
      this.headPivot.rotation.z = -0.34;
      this.legBR.position.set(0.36, 0.08, 0.14);
      this.legBR.rotation.set(-2.15 + Math.sin(t * 22) * 0.24, 0, -0.42);
    } else if (b === 'scratch_post' || b === 'knead') {
      if (b === 'knead') this.setEyesClosed(true);
      const spd = b === 'scratch_post' ? 14 : 6;
      this.legFL.rotation.x = -0.45 + Math.sin(t * spd) * 0.38;
      this.legFR.rotation.x = -0.45 + Math.sin(t * spd + Math.PI) * 0.38;
    } else if (b === 'lucky') {
      this.setEyesClosed(true);
      this.luckyProp.visible = true;
      this.bodyPivot.rotation.x = -0.35;
      this.headPivot.rotation.x = 0.32;
      this.legFR.rotation.x = -2.25 + Math.sin(t * 7) * 0.32;
    } else if (b === 'eat' || b === 'drink') {
      this.setEyesClosed(true);
      if (b === 'eat') this.foodBowlProp.visible = true;
      else {
        this.waterDishProp.visible = true;
        this.tongueMesh.visible = Math.sin(t * 10) > 0;
      }
      this.headPivot.rotation.x = 0.52 + Math.sin(t * 8) * 0.14;
      this.headPivot.position.y = 0.2;
    } else if (b === 'use_litter') {
      this.litterBoxProp.visible = true;
      this.bodyPivot.position.y = 0.64;
      this.legFL.rotation.x = -0.3 + Math.sin(t * 12) * 0.35;
      this.legFR.rotation.x = -0.3 - Math.sin(t * 12) * 0.35;
    } else if (b === 'nap' || b === 'sunbeam_nap' || b === 'croissant_nap') {
      this.setEyesClosed(true);
      this.bodyPivot.position.y = 0.35;
      this.bodyPivot.scale.set(1.06, 0.8 * breath, 1.04);
      this.headPivot.position.set(b === 'croissant_nap' ? 0.16 : 0, 0.14, 0.38);
      this.headPivot.rotation.set(0.28, b === 'croissant_nap' ? -0.45 : 0, 0.12);
      for (const l of [this.legFL, this.legFR, this.legBL, this.legBR]) l.visible = false;
      if (b === 'sunbeam_nap') this.sunbeamProp.visible = true;
      this.shadowDisc.scale.set(1.2, 1.12, 1);
    } else if (b === 'loaf') {
      this.bodyPivot.position.y = 0.37;
      this.bodyPivot.scale.set(1.08, 0.88 * breath, 1.04);
      for (const l of [this.legFL, this.legFR, this.legBL, this.legBR]) l.visible = false;
      this.shadowDisc.scale.set(1.18, 1.1, 1);
    } else if (b === 'side_flop') {
      this.setEyesClosed(true);
      this.bodyPivot.position.y = 0.38;
      this.bodyPivot.rotation.z = Math.PI / 2 - 0.12;
      this.headPivot.rotation.z = -0.15;
      this.shadowDisc.scale.set(1.26, 1.15, 1);
    } else if (b === 'liquid_cat') {
      this.bodyPivot.position.y = 0.31;
      this.bodyPivot.scale.set(1.22, 0.68, 1.2);
      this.headPivot.scale.set(0.84, 1.38, 0.86);
      this.headPivot.position.set(0, 0.22, 0.44);
      for (const l of [this.legFL, this.legFR, this.legBL, this.legBR]) l.visible = false;
      this.shadowDisc.scale.set(1.28, 1.22, 1);
    } else if (b === 'stretch') {
      this.setEyesClosed(true);
      this.bodyPivot.scale.set(0.95, 0.82, 1.25);
      this.bodyPivot.position.y = 0.46;
      this.legFL.rotation.x = -0.78;
      this.legFR.rotation.x = -0.78;
      this.legBL.rotation.x = 0.45;
      this.legBR.rotation.x = 0.45;
    } else if (b === 'tail_dangle') {
      this.bodyPivot.position.y = 0.48;
      this.tailSegs.forEach((seg, idx) => {
        seg.rotation.x = idx === 0 ? -2.35 : -0.15;
        seg.rotation.z = Math.sin(t * 2.5 - idx * 0.4) * 0.25;
      });
    } else if (b === 'reading_buddy') {
      this.bookProp.visible = true;
      this.headPivot.rotation.x = 0.34;
      this.headPivot.rotation.z = 0.12;
    } else if (b === 'back_sit') {
      this.bodyPivot.rotation.y = Math.PI;
    } else if (b === 'butt_wiggle' || b === 'predator_stare') {
      this.bodyPivot.position.y = 0.44;
      this.bodyPivot.rotation.z = Math.sin(t * 16) * 0.16;
      this.bodyPivot.rotation.x = 0.15;
      this.headPivot.rotation.x = -0.14;
      this.setPupilScale(1.45);
    } else if (b === 'crab_walk' || b === 'greebles' || b === 'arch' || b === 'puff' || b === 'hiss' || b === 'startle') {
      this.puffSpikes.visible = true;
      this.setPupilScale(1.42);
      this.bodyPivot.scale.set(1.06, 1.12, 0.94);
      if (b === 'hiss') {
        this.hissMouthGroup.visible = true;
        this.earLPivot.rotation.z = 1.1;
        this.earRPivot.rotation.z = -1.1;
      }
      if (b === 'crab_walk' || b === 'startle') {
        this.bodyPivot.position.y = 0.62 + Math.abs(Math.sin(t * 9)) * 0.22;
        this.bodyPivot.rotation.z = Math.sin(t * 9) * 0.16;
        this.shadowDisc.scale.set(0.75, 0.75, 1);
      }
      if (b === 'greebles') {
        this.bodyPivot.rotation.y = Math.sin(t * 5) * 0.85;
      }
    } else if (b === 'tail_chase') {
      this.bodyPivot.rotation.y = t * 5.2;
      this.legFL.rotation.x = Math.sin(t * 14) * 0.45;
      this.legFR.rotation.x = -Math.sin(t * 14) * 0.45;
    } else if (b === 'sniff_inspect') {
      this.headPivot.rotation.x = 0.35 + Math.sin(t * 8) * 0.08;
      this.headPivot.position.z = 0.52;
    } else if (b === 'stair_step') {
      const arc = Math.abs(Math.sin(t * 4));
      this.bodyPivot.position.y = 0.56 + arc * 0.34;
      this.bodyPivot.rotation.x = -arc * 0.35;
      this.legFL.rotation.x = -0.6 * arc;
      this.legFR.rotation.x = -0.6 * arc;
      this.shadowDisc.scale.set(1 - arc * 0.35, 1 - arc * 0.35, 1);
    } else if (b === 'climb') {
      this.bodyPivot.rotation.y = Math.PI;
      this.bodyPivot.rotation.x = -0.75;
      this.bodyPivot.position.y = 0.72 + Math.sin(t * 8) * 0.08;
      this.legFL.rotation.x = -1.2 + Math.sin(t * 10) * 0.45;
      this.legFR.rotation.x = -1.2 - Math.sin(t * 10) * 0.45;
    } else if (b === 'catnip_rush') {
      this.catnipProp.visible = true;
      this.tongueMesh.visible = true;
      this.setPupilScale(1.48);
      this.bodyPivot.position.y = 0.42;
      this.bodyPivot.rotation.z = Math.sin(t * 6) * 1.15;
    } else if (b === 'thinking' || b === 'curtain_peek' || b === 'peek_hide') {
      this.headPivot.rotation.z = 0.22;
      this.headPivot.rotation.y = Math.sin(t * 2.2) * 0.35;
      this.legFR.rotation.x = -0.3 - Math.max(0, Math.sin(t * 4)) * 0.25;
    }

    // Smooth camera orbit interpolation
    this.orbitYaw += (this.targetYaw - this.orbitYaw) * 0.14;
    this.orbitPitch += (this.targetPitch - this.orbitPitch) * 0.14;
    const r = 4.15;
    this.camera.position.set(
      Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * r,
      0.56 + Math.sin(this.orbitPitch) * r,
      Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * r
    );
    this.camera.lookAt(0, 0.54, 0);
  }

  renderFrame(t?: number): void {
    if (this.destroyed) return;
    this.stepPose(t !== undefined ? t : this.elapsed);
    this.renderer.render(this.scene, this.camera);
  }

  private start(): void {
    const tick = (now: number) => {
      if (this.destroyed) return;
      const dt = this.lastTs ? Math.min(0.05, (now - this.lastTs) / 1000) : 0.016;
      this.lastTs = now;
      this.elapsed += dt;
      this.renderFrame(this.elapsed);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    this.coatTex.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove?.();
  }
}
