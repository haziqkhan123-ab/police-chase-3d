import * as THREE from 'three';
import { TextureLibrary } from './textures';

export interface VehicleRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheelMeshes: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  brakeMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshBasicMaterial;
  headlightCones: THREE.Mesh[];
  redLensMat?: THREE.MeshStandardMaterial;
  blueLensMat?: THREE.MeshStandardMaterial;
  redGlow?: THREE.Sprite;
  blueGlow?: THREE.Sprite;
  sirenPointRed?: THREE.PointLight;
  sirenPointBlue?: THREE.PointLight;
  targetRing?: THREE.Mesh;
  targetArrow?: THREE.Group;
  hoodCameraOffset: THREE.Vector3;
  halfWidth: number;
  halfLength: number;
  dispose: () => void;
}

export interface VehicleBuildOptions {
  style: 'sedan' | 'sports' | 'suv' | 'interceptor';
  role: 'police' | 'criminal' | 'traffic';
  primaryColor?: number;
  accentColor?: number;
  enableDynamicSirenLights?: boolean;
}

export function buildVehicle(textures: TextureLibrary, opts: VehicleBuildOptions): VehicleRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const isPolice = opts.role === 'police';
  const isCriminal = opts.role === 'criminal';
  const style = opts.style;

  // Dimensions tuned by class
  const width = style === 'suv' ? 2.18 : style === 'sports' || style === 'interceptor' ? 2.08 : 1.98;
  const length = style === 'suv' ? 4.85 : style === 'interceptor' ? 4.8 : style === 'sports' ? 4.55 : 4.7;
  const chassisH = style === 'suv' ? 0.88 : style === 'sports' ? 0.56 : style === 'interceptor' ? 0.58 : 0.68;
  const wheelRad = style === 'suv' ? 0.44 : 0.36;
  const wheelW = style === 'sports' || style === 'interceptor' ? 0.34 : 0.28;
  const clearance = style === 'suv' ? 0.44 : 0.3;
  const cabinH = style === 'suv' ? 0.78 : style === 'sports' ? 0.48 : style === 'interceptor' ? 0.44 : 0.58;
  const cabinLen = style === 'suv' ? 2.95 : style === 'sports' ? 1.95 : style === 'interceptor' ? 2.05 : 2.35;
  const cabinZ = style === 'suv' ? 0.25 : 0.15;

  const basePaintColor = isPolice
    ? opts.primaryColor ?? (style === 'interceptor' ? 0x0b1018 : 0x0f141c)
    : opts.primaryColor ?? 0x7c8691;
  const accentPaintColor = opts.accentColor ?? 0xf4f6f9;

  // PBR Car Paint Materials (clearcoat for crisp reflections!)
  const paintDarkMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: basePaintColor,
      metalness: 0.54,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );

  const paintWhiteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: accentPaintColor,
      metalness: 0.22,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );

  const trimDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x171c24,
      metalness: 0.42,
      roughness: 0.62,
    })
  );

  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      metalness: 0.92,
      roughness: 0.18,
    })
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.1,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.88,
    })
  );

  const headlightMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfefce8 })
  );

  const brakeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 0.65,
      roughness: 0.25,
    })
  );

  // Soft contact shadow directly under vehicle
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(width * 1.48, length * 1.24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    )
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.045;
  root.add(shadowPlane);

  // Lower rocker skirt / undertray
  const undertray = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width * 0.96, 0.16, length * 0.96)),
    trimDarkMat
  );
  undertray.position.y = clearance + 0.05;
  undertray.castShadow = true;
  bodyGroup.add(undertray);

  // Primary lower chassis (forward = -Z)
  const mainBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width, chassisH, length)),
    isPolice && style === 'interceptor' ? paintDarkMat : paintDarkMat
  );
  mainBody.position.y = clearance + chassisH / 2 + 0.05;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  bodyGroup.add(mainBody);

  // Sculpted hood taper slightly raised
  const hood = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width * 0.92, 0.12, length * 0.34)),
    isPolice && style === 'suv' ? paintDarkMat : paintDarkMat
  );
  hood.position.set(0, clearance + chassisH + 0.08, -length * 0.28);
  hood.rotation.x = style === 'suv' ? 0.02 : 0.07;
  hood.castShadow = true;
  bodyGroup.add(hood);

  // Police white door section & livery decals
  if (isPolice) {
    const midBandLen = style === 'suv' ? 2.45 : 2.05;
    const doorBlock = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 0.025, chassisH - 0.08, midBandLen)),
      paintWhiteMat
    );
    doorBlock.position.set(0, clearance + chassisH / 2 + 0.06, style === 'suv' ? 0.12 : 0.05);
    doorBlock.castShadow = true;
    bodyGroup.add(doorBlock);

    // Side livery planes with crisp POLICE badge texture
    const doorH = chassisH - 0.12;
    const doorGeo = trackGeo(new THREE.PlaneGeometry(midBandLen - 0.12, doorH));
    const doorLeftMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.policeDoorLeft,
        roughness: 0.28,
        metalness: 0.12,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const doorRightMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.policeDoorRight,
        roughness: 0.28,
        metalness: 0.12,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );

    const doorL = new THREE.Mesh(doorGeo, doorLeftMat);
    doorL.rotation.y = -Math.PI / 2;
    doorL.position.set(-(width / 2 + 0.02), clearance + chassisH / 2 + 0.06, style === 'suv' ? 0.12 : 0.05);
    bodyGroup.add(doorL);

    const doorR = new THREE.Mesh(doorGeo, doorRightMat);
    doorR.rotation.y = Math.PI / 2;
    doorR.position.set(width / 2 + 0.02, clearance + chassisH / 2 + 0.06, style === 'suv' ? 0.12 : 0.05);
    bodyGroup.add(doorR);
  }

  // Cabin Greenhouse (upper silhouette)
  const cabinTopY = clearance + chassisH + cabinH + 0.04;
  const cabinShape = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width * 0.84, cabinH, cabinLen)),
    isPolice ? paintWhiteMat : paintDarkMat
  );
  cabinShape.position.set(0, clearance + chassisH + cabinH / 2 + 0.02, cabinZ);
  cabinShape.castShadow = true;
  bodyGroup.add(cabinShape);

  // Tinted windshield, rear glass, and side glass band
  const glassBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width * 0.86, cabinH * 0.72, cabinLen * 0.86)),
    glassMat
  );
  glassBand.position.set(0, clearance + chassisH + cabinH * 0.52 + 0.02, cabinZ);
  bodyGroup.add(glassBand);

  // Sloped front windshield glass
  const windshield = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(width * 0.78, cabinH * 1.15)),
    glassMat
  );
  windshield.position.set(0, clearance + chassisH + cabinH * 0.48 + 0.03, cabinZ - cabinLen / 2 - 0.14);
  windshield.rotation.x = -0.58;
  bodyGroup.add(windshield);

  // Sloped rear window glass
  const rearGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(width * 0.78, cabinH * 1.05)),
    glassMat
  );
  rearGlass.position.set(0, clearance + chassisH + cabinH * 0.48 + 0.03, cabinZ + cabinLen / 2 + 0.12);
  rearGlass.rotation.y = Math.PI;
  rearGlass.rotation.x = -0.55;
  bodyGroup.add(rearGlass);

  // Side mirrors
  const mirrorGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.13, 0.16));
  const mL = new THREE.Mesh(mirrorGeo, trimDarkMat);
  mL.position.set(-(width / 2 + 0.09), clearance + chassisH + 0.12, cabinZ - cabinLen / 2 + 0.16);
  const mR = mL.clone();
  mR.position.x = -mL.position.x;
  bodyGroup.add(mL, mR);

  // Front grille & chrome/steel trim
  const grille = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width * 0.56, chassisH * 0.42, 0.1)),
    trimDarkMat
  );
  grille.position.set(0, clearance + chassisH * 0.48, -length / 2 - 0.01);
  bodyGroup.add(grille);

  // Front headlights (bright LED strip / housings)
  const hlGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.16, 0.08));
  const hlL = new THREE.Mesh(hlGeo, headlightMat);
  hlL.position.set(-width * 0.34, clearance + chassisH * 0.64, -length / 2 - 0.02);
  const hlR = hlL.clone();
  hlR.position.x = -hlL.position.x;
  bodyGroup.add(hlL, hlR);

  // Soft headlight ground/forward cones (visible especially at night/sunset)
  const coneGeo = trackGeo(new THREE.ConeGeometry(2.6, 15, 16, 1, true));
  const coneMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
  const coneL = new THREE.Mesh(coneGeo, coneMat);
  coneL.rotation.x = Math.PI / 2;
  coneL.position.set(-width * 0.3, clearance + 0.32, -length / 2 - 7.5);
  const coneR = coneL.clone();
  coneR.position.x = width * 0.3;
  bodyGroup.add(coneL, coneR);
  const headlightCones = [coneL, coneR];

  // Rear taillights / brake bar
  const tlGeo = trackGeo(new THREE.BoxGeometry(style === 'interceptor' ? width * 0.86 : 0.48, 0.15, 0.08));
  if (style === 'interceptor') {
    const tlBar = new THREE.Mesh(tlGeo, brakeMat);
    tlBar.position.set(0, clearance + chassisH * 0.68, length / 2 + 0.02);
    bodyGroup.add(tlBar);
  } else {
    const tlL = new THREE.Mesh(tlGeo, brakeMat);
    tlL.position.set(-width * 0.33, clearance + chassisH * 0.66, length / 2 + 0.02);
    const tlR = tlL.clone();
    tlR.position.x = -tlL.position.x;
    bodyGroup.add(tlL, tlR);
  }

  // Dual chrome exhaust tips
  const exhaustGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.24, 8));
  const exL = new THREE.Mesh(exhaustGeo, chromeMat);
  exL.rotation.x = Math.PI / 2;
  exL.position.set(-width * 0.26, clearance + 0.12, length / 2 + 0.06);
  const exR = exL.clone();
  exR.position.x = -exL.position.x;
  bodyGroup.add(exL, exR);

  // Rear spoiler for sports & interceptor vehicles
  if (style === 'sports' || style === 'interceptor' || (isCriminal && style !== 'suv')) {
    const wingY = clearance + chassisH + (style === 'interceptor' ? 0.36 : 0.28);
    const wing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width * 0.92, 0.07, 0.38)),
      isPolice ? trimDarkMat : paintDarkMat
    );
    wing.position.set(0, wingY, length / 2 - 0.28);
    wing.castShadow = true;
    bodyGroup.add(wing);

    const strutGeo = trackGeo(new THREE.BoxGeometry(0.08, wingY - (clearance + chassisH), 0.2));
    const sL = new THREE.Mesh(strutGeo, trimDarkMat);
    sL.position.set(-width * 0.3, clearance + chassisH + (wingY - (clearance + chassisH)) / 2, length / 2 - 0.28);
    const sR = sL.clone();
    sR.position.x = -sL.position.x;
    bodyGroup.add(sL, sR);
  }

  // Racing / syndicate stripe on criminal cars for crisp contrast
  if (isCriminal) {
    const stripeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x111827,
        roughness: 0.3,
        metalness: 0.4,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const stripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.03, length * 0.94)),
      stripeMat
    );
    stripe.position.set(0, clearance + chassisH + 0.14, 0);
    bodyGroup.add(stripe);
  }

  // Police-specific bull bar & flashing LED rooftop lightbar
  let redLensMat: THREE.MeshStandardMaterial | undefined;
  let blueLensMat: THREE.MeshStandardMaterial | undefined;
  let redGlow: THREE.Sprite | undefined;
  let blueGlow: THREE.Sprite | undefined;
  let sirenPointRed: THREE.PointLight | undefined;
  let sirenPointBlue: THREE.PointLight | undefined;

  if (isPolice) {
    // Heavy front push bumper (bull bar)
    const barZ = -length / 2 - 0.16;
    const barBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width * 0.56, 0.12, 0.16)),
      trimDarkMat
    );
    barBase.position.set(0, clearance + 0.28, barZ);
    const barTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width * 0.52, 0.1, 0.12)),
      trimDarkMat
    );
    barTop.position.set(0, clearance + 0.64, barZ);
    const barUprightGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.54, 0.22));
    const uL = new THREE.Mesh(barUprightGeo, trimDarkMat);
    uL.position.set(-width * 0.22, clearance + 0.44, barZ);
    const uR = uL.clone();
    uR.position.x = -uL.position.x;
    bodyGroup.add(barBase, barTop, uL, uR);

    // Rooftop lightbar mount
    const barY = cabinTopY + 0.1;
    const mount = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width * 0.68, 0.08, 0.26)),
      trimDarkMat
    );
    mount.position.set(0, barY, cabinZ - 0.12);
    bodyGroup.add(mount);

    redLensMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: new THREE.Color(0xff1e2d),
        emissiveIntensity: 3.5,
        roughness: 0.15,
      })
    );
    blueLensMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: new THREE.Color(0x1d4ed8),
        emissiveIntensity: 3.5,
        roughness: 0.15,
      })
    );

    const lensGeo = trackGeo(new THREE.BoxGeometry(width * 0.27, 0.15, 0.22));
    const redLens = new THREE.Mesh(lensGeo, redLensMat);
    redLens.position.set(-width * 0.18, barY + 0.09, cabinZ - 0.12);
    const blueLens = new THREE.Mesh(lensGeo, blueLensMat);
    blueLens.position.set(width * 0.18, barY + 0.09, cabinZ - 0.12);
    const centerCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.16, 0.24)),
      chromeMat
    );
    centerCap.position.set(0, barY + 0.09, cabinZ - 0.12);
    bodyGroup.add(redLens, blueLens, centerCap);

    // Additive glow halos around lightbar
    const rGlowMat = trackMat(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0xff2b3c,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const bGlowMat = trackMat(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    redGlow = new THREE.Sprite(rGlowMat);
    redGlow.scale.set(2.4, 2.4, 1);
    redGlow.position.set(-width * 0.2, barY + 0.12, cabinZ - 0.12);

    blueGlow = new THREE.Sprite(bGlowMat);
    blueGlow.scale.set(2.4, 2.4, 1);
    blueGlow.position.set(width * 0.2, barY + 0.12, cabinZ - 0.12);
    bodyGroup.add(redGlow, blueGlow);

    if (opts.enableDynamicSirenLights) {
      sirenPointRed = new THREE.PointLight(0xff2233, 18, 22, 1.6);
      sirenPointRed.position.set(-0.9, barY + 0.5, cabinZ - 0.12);
      sirenPointBlue = new THREE.PointLight(0x2563eb, 18, 22, 1.6);
      sirenPointBlue.position.set(0.9, barY + 0.5, cabinZ - 0.12);
      bodyGroup.add(sirenPointRed, sirenPointBlue);
    }
  }

  // Criminal target ground ring & floating downward chevron arrow
  let targetRing: THREE.Mesh | undefined;
  let targetArrow: THREE.Group | undefined;
  if (isCriminal) {
    targetRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(2.6, 3.05, 32)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.09;
    root.add(targetRing);

    targetArrow = new THREE.Group();
    const arrowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
      })
    );
    const arrowCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.75, 1.5, 4)), arrowMat);
    arrowCone.rotation.x = Math.PI;
    targetArrow.add(arrowCone);
    targetArrow.position.y = cabinTopY + 2.3;
    root.add(targetArrow);
  }

  // Wheels (4 detailed wheels with rubber tire, alloy rim, and front steering pivots)
  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.9, metalness: 0.05 })
  );
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 })
  );
  const tireGeo = trackGeo(new THREE.CylinderGeometry(wheelRad, wheelRad, wheelW, 18));
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.CylinderGeometry(wheelRad * 0.62, wheelRad * 0.62, wheelW + 0.03, 12));
  rimGeo.rotateZ(Math.PI / 2);
  const hubGeo = trackGeo(new THREE.CylinderGeometry(wheelRad * 0.24, wheelRad * 0.24, wheelW + 0.055, 8));
  hubGeo.rotateZ(Math.PI / 2);

  const wheelMeshes: THREE.Mesh[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  const wheelX = width / 2 - 0.04;
  const frontZ = -length * 0.31;
  const rearZ = length * 0.31;
  const wheelPositions: Array<[number, number, boolean]> = [
    [-wheelX, frontZ, true],
    [wheelX, frontZ, true],
    [-wheelX, rearZ, false],
    [wheelX, rearZ, false],
  ];

  for (const [wx, wz, isFront] of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wheelRad, wz);
    root.add(pivot);

    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    const hub = new THREE.Mesh(hubGeo, trimDarkMat);
    tire.add(rim);
    tire.add(hub);
    pivot.add(tire);

    wheelMeshes.push(tire);
    if (isFront) frontWheelPivots.push(pivot);
  }

  return {
    root,
    bodyGroup,
    wheelMeshes,
    frontWheelPivots,
    brakeMat,
    headlightMat,
    headlightCones,
    redLensMat,
    blueLensMat,
    redGlow,
    blueGlow,
    sirenPointRed,
    sirenPointBlue,
    targetRing,
    targetArrow,
    hoodCameraOffset: new THREE.Vector3(0, clearance + chassisH + 0.56, -0.55),
    halfWidth: width * 0.5,
    halfLength: length * 0.5,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
