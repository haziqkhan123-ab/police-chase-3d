import * as THREE from 'three';
import {
  BLOCK_SIZE,
  CITY_HALF_EXTENT,
  ROAD_COORDS,
  ROAD_WIDTH,
} from './data';
import { TextureLibrary } from './textures';
import { TimeOfDay, WeatherMode } from './types';

export interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CityHandles {
  group: THREE.Group;
  colliders: BuildingCollider[];
  roadMaterials: THREE.MeshStandardMaterial[];
  buildingMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterial: THREE.MeshBasicMaterial;
  lampHalos: THREE.InstancedMesh;
  applyAtmosphere: (time: TimeOfDay, weather: WeatherMode) => void;
  dispose: () => void;
}

// Seeded deterministic RNG so city layout stays consistent across sessions
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildCity(textures: TextureLibrary): CityHandles {
  const group = new THREE.Group();
  const colliders: BuildingCollider[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const roadMaterials: THREE.MeshStandardMaterial[] = [];
  const buildingMaterials: THREE.MeshStandardMaterial[] = [];
  const rand = mulberry32(421911);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Extended terrain base far beyond playable city so no void ever shows
  const outerGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a313a,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const outerGround = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3400, 3400)), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.18;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Subtle distant ocean / harbor ring surrounding the metro island
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x162b3d,
      roughness: 0.25,
      metalness: 0.4,
    })
  );
  const waterPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4200, 4200)), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = -1.6;
  group.add(waterPlane);

  // Base city deck pad
  const cityPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(CITY_HALF_EXTENT * 2 + 80, 1.5, CITY_HALF_EXTENT * 2 + 80)),
    outerGroundMat
  );
  cityPad.position.y = -0.8;
  cityPad.receiveShadow = true;
  group.add(cityPad);

  // Road materials (adjusted dynamically for rain wetness)
  const matAsphaltV = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltV,
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const matAsphaltH = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltH,
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const matIntersection = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.intersection,
      roughness: 0.72,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  roadMaterials.push(matAsphaltV, matAsphaltH, matIntersection);

  const segLen = BLOCK_SIZE - ROAD_WIDTH; // length between intersections
  const roadSegGeoV = trackGeo(new THREE.PlaneGeometry(ROAD_WIDTH, segLen));
  const roadSegGeoH = trackGeo(new THREE.PlaneGeometry(segLen, ROAD_WIDTH));
  const intersectionGeo = trackGeo(new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_WIDTH));

  // Build intersections
  for (const rx of ROAD_COORDS) {
    for (const rz of ROAD_COORDS) {
      const m = new THREE.Mesh(intersectionGeo, matIntersection);
      m.rotation.x = -Math.PI / 2;
      m.position.set(rx, 0.02, rz);
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // Build vertical road segments (along Z)
  for (const rx of ROAD_COORDS) {
    for (let i = 0; i < ROAD_COORDS.length - 1; i++) {
      const cz = (ROAD_COORDS[i] + ROAD_COORDS[i + 1]) / 2;
      const m = new THREE.Mesh(roadSegGeoV, matAsphaltV);
      m.rotation.x = -Math.PI / 2;
      m.position.set(rx, 0.0, cz);
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // Build horizontal road segments (along X)
  for (const rz of ROAD_COORDS) {
    for (let i = 0; i < ROAD_COORDS.length - 1; i++) {
      const cx = (ROAD_COORDS[i] + ROAD_COORDS[i + 1]) / 2;
      const m = new THREE.Mesh(roadSegGeoH, matAsphaltH);
      m.rotation.x = -Math.PI / 2;
      m.position.set(cx, 0.0, rz);
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // Road apron extensions beyond outer intersections so perimeter feels natural
  const apronLen = 45;
  const apronGeoV = trackGeo(new THREE.PlaneGeometry(ROAD_WIDTH, apronLen));
  const apronGeoH = trackGeo(new THREE.PlaneGeometry(apronLen, ROAD_WIDTH));
  const firstCoord = ROAD_COORDS[0];
  const lastCoord = ROAD_COORDS[ROAD_COORDS.length - 1];
  for (const r of ROAD_COORDS) {
    const n = new THREE.Mesh(apronGeoV, matAsphaltV);
    n.rotation.x = -Math.PI / 2;
    n.position.set(r, 0.0, firstCoord - ROAD_WIDTH / 2 - apronLen / 2);
    n.receiveShadow = true;
    group.add(n);

    const s = new THREE.Mesh(apronGeoV, matAsphaltV);
    s.rotation.x = -Math.PI / 2;
    s.position.set(r, 0.0, lastCoord + ROAD_WIDTH / 2 + apronLen / 2);
    s.receiveShadow = true;
    group.add(s);

    const w = new THREE.Mesh(apronGeoH, matAsphaltH);
    w.rotation.x = -Math.PI / 2;
    w.position.set(firstCoord - ROAD_WIDTH / 2 - apronLen / 2, 0.0, r);
    w.receiveShadow = true;
    group.add(w);

    const e = new THREE.Mesh(apronGeoH, matAsphaltH);
    e.rotation.x = -Math.PI / 2;
    e.position.set(lastCoord + ROAD_WIDTH / 2 + apronLen / 2, 0.0, r);
    e.receiveShadow = true;
    group.add(e);
  }

  // Shared materials for city blocks
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.sidewalk,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.grass,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b424c,
      roughness: 0.82,
      metalness: 0.15,
    })
  );
  const penthouseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4f5866,
      roughness: 0.65,
      metalness: 0.35,
    })
  );

  // Building facade materials
  for (const bset of textures.buildings) {
    const m = trackMat(
      new THREE.MeshStandardMaterial({
        map: bset.map,
        emissiveMap: bset.emissiveMap,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.15,
        roughness: 0.48,
        metalness: 0.28,
      })
    );
    buildingMaterials.push(m);
  }

  const blockPadSize = BLOCK_SIZE - ROAD_WIDTH; // 98m square block
  const blockPadGeo = trackGeo(new THREE.BoxGeometry(blockPadSize, 0.24, blockPadSize));
  const curbY = 0.12; // top of sidewalk is at y = 0.24

  // Collect transforms for InstancedMeshes
  const poleMatrices: THREE.Matrix4[] = [];
  const armMatrices: THREE.Matrix4[] = [];
  const bulbMatrices: THREE.Matrix4[] = [];
  const haloMatrices: THREE.Matrix4[] = [];
  const trunkMatrices: THREE.Matrix4[] = [];
  const canopyMatrices: THREE.Matrix4[] = [];
  const canopyColors: THREE.Color[] = [];
  const signPostMatrices: THREE.Matrix4[] = [];
  const signHeadMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  const unitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const roofTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262f3b,
      roughness: 0.55,
      metalness: 0.45,
    })
  );

  // Populate 5x5 city blocks inside the 6x6 road grid
  for (let bx = 0; bx < ROAD_COORDS.length - 1; bx++) {
    for (let bz = 0; bz < ROAD_COORDS.length - 1; bz++) {
      const cx = (ROAD_COORDS[bx] + ROAD_COORDS[bx + 1]) / 2;
      const cz = (ROAD_COORDS[bz] + ROAD_COORDS[bz + 1]) / 2;

      const isCentralPark = bx === 2 && bz === 2;
      const isCornerPlaza = (bx === 1 && bz === 3) || (bx === 3 && bz === 1);

      // Raised sidewalk pad
      const pad = new THREE.Mesh(blockPadGeo, sidewalkMat);
      pad.position.set(cx, curbY, cz);
      pad.receiveShadow = true;
      group.add(pad);

      // Streetlights around the perimeter of every block
      const edgeOffset = blockPadSize / 2 - 2.0;
      const lampPositions: Array<[number, number, number]> = [
        [cx - edgeOffset, cz - 26, Math.PI],
        [cx - edgeOffset, cz + 26, Math.PI],
        [cx + edgeOffset, cz - 26, 0],
        [cx + edgeOffset, cz + 26, 0],
        [cx - 26, cz - edgeOffset, Math.PI / 2],
        [cx + 26, cz - edgeOffset, Math.PI / 2],
        [cx - 26, cz + edgeOffset, -Math.PI / 2],
        [cx + 26, cz + edgeOffset, -Math.PI / 2],
      ];

      for (const [lx, lz, rotY] of lampPositions) {
        if ((bx + bz) % 2 === 1 && Math.abs(lx - cx) > 30 && Math.abs(lz - cz) < 30) continue; // slight density optimization
        dummy.position.set(lx, 4.4, lz);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleMatrices.push(dummy.matrix.clone());

        // Arm extending over road
        const ax = lx + Math.cos(rotY) * 1.4;
        const az = lz - Math.sin(rotY) * 1.4;
        dummy.position.set(ax, 8.6, az);
        dummy.rotation.set(0, rotY, 0);
        dummy.updateMatrix();
        armMatrices.push(dummy.matrix.clone());

        const bxPos = lx + Math.cos(rotY) * 2.6;
        const bzPos = lz - Math.sin(rotY) * 2.6;
        dummy.position.set(bxPos, 8.45, bzPos);
        dummy.rotation.set(0, rotY, 0);
        dummy.updateMatrix();
        bulbMatrices.push(dummy.matrix.clone());

        dummy.position.set(bxPos, 8.2, bzPos);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        haloMatrices.push(dummy.matrix.clone());
      }

      // Corner traffic light / signal posts
      const corners: Array<[number, number, number]> = [
        [cx - edgeOffset, cz - edgeOffset, 0],
        [cx + edgeOffset, cz + edgeOffset, Math.PI],
      ];
      for (const [sx, sz, srot] of corners) {
        dummy.position.set(sx, 2.8, sz);
        dummy.rotation.set(0, srot, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        signPostMatrices.push(dummy.matrix.clone());

        dummy.position.set(sx, 5.2, sz);
        dummy.rotation.set(0, srot, 0);
        dummy.updateMatrix();
        signHeadMatrices.push(dummy.matrix.clone());
      }

      if (isCentralPark) {
        // City park plaza with fountain & trees
        const lawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(84, 0.08, 84)), grassMat);
        lawn.position.set(cx, 0.28, cz);
        lawn.receiveShadow = true;
        group.add(lawn);

        // Central monument ring
        const basin = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(11, 12, 1.1, 20)),
          sidewalkMat
        );
        basin.position.set(cx, 0.78, cz);
        basin.castShadow = true;
        basin.receiveShadow = true;
        group.add(basin);

        const pool = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(9.6, 9.6, 0.9, 20)),
          waterMat
        );
        pool.position.set(cx, 0.9, cz);
        group.add(pool);

        const spire = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.9, 1.8, 7.5, 10)),
          penthouseMat
        );
        spire.position.set(cx, 4.3, cz);
        spire.castShadow = true;
        group.add(spire);

        colliders.push({
          minX: cx - 12,
          maxX: cx + 12,
          minZ: cz - 12,
          maxZ: cz + 12,
        });

        // Ring of lush trees
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          const rad = 28 + (i % 2) * 9;
          const tx = cx + Math.cos(ang) * rad;
          const tz = cz + Math.sin(ang) * rad;
          const sc = 0.85 + rand() * 0.4;
          dummy.position.set(tx, 1.9 * sc, tz);
          dummy.rotation.set(0, rand() * Math.PI, 0);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          trunkMatrices.push(dummy.matrix.clone());

          dummy.position.set(tx, 4.8 * sc, tz);
          dummy.scale.set(sc, sc * (0.9 + rand() * 0.25), sc);
          dummy.updateMatrix();
          canopyMatrices.push(dummy.matrix.clone());
          canopyColors.push(new THREE.Color().setHSL(0.28 + (rand() - 0.5) * 0.06, 0.36, 0.28 + rand() * 0.1));
        }
        continue;
      }

      // Commercial / skyscraper block: 2–4 distinct buildings with varied heights & rooftop details
      const distFromCenter = Math.hypot(bx - 2, bz - 2);
      const isDowntown = distFromCenter <= 1.6;
      const subdivisions = isCornerPlaza ? 1 : 2;
      const lotSize = (blockPadSize - 16) / subdivisions;

      for (let ix = 0; ix < subdivisions; ix++) {
        for (let iz = 0; iz < subdivisions; iz++) {
          if (rand() < 0.1 && !isCornerPlaza) {
            // Small pocket tree plaza
            const px = cx + (ix - (subdivisions - 1) / 2) * (lotSize + 4);
            const pz = cz + (iz - (subdivisions - 1) / 2) * (lotSize + 4);
            const patch = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(lotSize - 2, 0.06, lotSize - 2)),
              grassMat
            );
            patch.position.set(px, 0.27, pz);
            patch.receiveShadow = true;
            group.add(patch);
            for (let t = 0; t < 4; t++) {
              const tx = px + (t % 2 === 0 ? -9 : 9);
              const tz = pz + (t < 2 ? -9 : 9);
              const sc = 0.85 + rand() * 0.3;
              dummy.position.set(tx, 1.8 * sc, tz);
              dummy.rotation.set(0, rand() * 3, 0);
              dummy.scale.set(sc, sc, sc);
              dummy.updateMatrix();
              trunkMatrices.push(dummy.matrix.clone());
              dummy.position.set(tx, 4.6 * sc, tz);
              dummy.updateMatrix();
              canopyMatrices.push(dummy.matrix.clone());
              canopyColors.push(new THREE.Color().setHSL(0.3 + (rand() - 0.5) * 0.06, 0.35, 0.27 + rand() * 0.09));
            }
            continue;
          }

          const px = cx + (ix - (subdivisions - 1) / 2) * (lotSize + 4);
          const pz = cz + (iz - (subdivisions - 1) / 2) * (lotSize + 4);
          const bw = isCornerPlaza ? 66 : lotSize - 3 - rand() * 5;
          const bd = isCornerPlaza ? 66 : lotSize - 3 - rand() * 5;
          const bh = isDowntown
            ? 38 + rand() * 68
            : 16 + rand() * 36;

          const fMat = buildingMaterials[Math.floor(rand() * buildingMaterials.length)];
          const sideMats = [fMat, fMat, roofMat, roofMat, fMat, fMat];

          const tower = new THREE.Mesh(unitBox, sideMats);
          tower.scale.set(bw, bh, bd);
          tower.position.set(px, 0.24 + bh / 2, pz);
          tower.castShadow = true;
          tower.receiveShadow = true;
          group.add(tower);

          // Rooftop parapet trim for architectural silhouette
          const parapet = new THREE.Mesh(unitBox, roofTrimMat);
          parapet.scale.set(bw + 0.6, 1.1, bd + 0.6);
          parapet.position.set(px, 0.24 + bh + 0.45, pz);
          group.add(parapet);

          // Stepped upper tier / mechanical penthouse on taller skyscrapers
          if (bh > 42) {
            const topW = bw * 0.62;
            const topD = bd * 0.62;
            const topH = 6 + rand() * 14;
            const upper = new THREE.Mesh(unitBox, sideMats);
            upper.scale.set(topW, topH, topD);
            upper.position.set(px, 0.24 + bh + topH / 2, pz);
            upper.castShadow = true;
            group.add(upper);

            // Antenna mast on landmark towers
            if (bh > 74) {
              const mast = new THREE.Mesh(
                trackGeo(new THREE.CylinderGeometry(0.18, 0.42, 16, 6)),
                penthouseMat
              );
              mast.position.set(px, 0.24 + bh + topH + 8, pz);
              group.add(mast);
            }
          } else {
            const ac = new THREE.Mesh(unitBox, penthouseMat);
            ac.scale.set(bw * 0.34, 2.6, bd * 0.28);
            ac.position.set(px + (rand() - 0.5) * 4, 0.24 + bh + 1.4, pz + (rand() - 0.5) * 4);
            group.add(ac);
          }

          colliders.push({
            minX: px - bw / 2,
            maxX: px + bw / 2,
            minZ: pz - bd / 2,
            maxZ: pz + bd / 2,
          });
        }
      }

      // Corner boulevard trees
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const tx = cx + sx * (blockPadSize / 2 - 5.2);
          const tz = cz + sz * (blockPadSize / 2 - 14);
          const sc = 0.8 + rand() * 0.3;
          dummy.position.set(tx, 1.7 * sc, tz);
          dummy.rotation.set(0, rand() * Math.PI, 0);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          trunkMatrices.push(dummy.matrix.clone());

          dummy.position.set(tx, 4.3 * sc, tz);
          dummy.updateMatrix();
          canopyMatrices.push(dummy.matrix.clone());
          canopyColors.push(new THREE.Color().setHSL(0.29 + (rand() - 0.5) * 0.06, 0.32, 0.26 + rand() * 0.1));
        }
      }
    }
  }

  // Outer perimeter low highway guardrail / concrete barrier posts so cars stay in city bounds cleanly
  const barrierMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b7280,
      roughness: 0.78,
      metalness: 0.25,
    })
  );
  const barrierLen = CITY_HALF_EXTENT * 2 + 20;
  const bN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(barrierLen, 1.4, 2)), barrierMat);
  bN.position.set(0, 0.7, -CITY_HALF_EXTENT);
  const bS = bN.clone();
  bS.position.set(0, 0.7, CITY_HALF_EXTENT);
  const bW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2, 1.4, barrierLen)), barrierMat);
  bW.position.set(-CITY_HALF_EXTENT, 0.7, 0);
  const bE = bW.clone();
  bE.position.set(CITY_HALF_EXTENT, 0.7, 0);
  group.add(bN, bS, bW, bE);

  // Subtle distant skyline silhouettes on outer horizon for depth
  const horizonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x263140,
      roughness: 0.85,
      metalness: 0.15,
    })
  );
  const horizonCount = 44;
  const horizonInst = new THREE.InstancedMesh(unitBox, horizonMat, horizonCount);
  for (let i = 0; i < horizonCount; i++) {
    const ang = (i / horizonCount) * Math.PI * 2;
    const rad = 520 + rand() * 140;
    const hw = 28 + rand() * 38;
    const hh = 35 + rand() * 95;
    const hd = 28 + rand() * 38;
    dummy.position.set(Math.cos(ang) * rad, hh / 2 - 2, Math.sin(ang) * rad);
    dummy.rotation.set(0, ang, 0);
    dummy.scale.set(hw, hh, hd);
    dummy.updateMatrix();
    horizonInst.setMatrixAt(i, dummy.matrix);
  }
  horizonInst.computeBoundingSphere();
  group.add(horizonInst);

  // Instanced streetlights
  const poleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x333c48, roughness: 0.45, metalness: 0.72 })
  );
  const lampBulbMaterial = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
  );
  const lampHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.glowSprite,
      color: 0xffd28a,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  const polesInst = new THREE.InstancedMesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 8.8, 6)),
    poleMat,
    poleMatrices.length
  );
  const armsInst = new THREE.InstancedMesh(
    trackGeo(new THREE.BoxGeometry(3.0, 0.16, 0.18)),
    poleMat,
    armMatrices.length
  );
  const bulbsInst = new THREE.InstancedMesh(
    trackGeo(new THREE.BoxGeometry(0.95, 0.16, 0.4)),
    lampBulbMaterial,
    bulbMatrices.length
  );
  const lampHalos = new THREE.InstancedMesh(
    trackGeo(new THREE.PlaneGeometry(7.5, 7.5)),
    lampHaloMat,
    haloMatrices.length
  );

  for (let i = 0; i < poleMatrices.length; i++) {
    polesInst.setMatrixAt(i, poleMatrices[i]);
    armsInst.setMatrixAt(i, armMatrices[i]);
    bulbsInst.setMatrixAt(i, bulbMatrices[i]);
    lampHalos.setMatrixAt(i, haloMatrices[i]);
  }
  polesInst.computeBoundingSphere();
  armsInst.computeBoundingSphere();
  bulbsInst.computeBoundingSphere();
  lampHalos.computeBoundingSphere();
  group.add(polesInst, armsInst, bulbsInst, lampHalos);

  // Instanced traffic signal posts
  const signPostsInst = new THREE.InstancedMesh(
    trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 5.4, 6)),
    poleMat,
    signPostMatrices.length
  );
  const signHeadsInst = new THREE.InstancedMesh(
    trackGeo(new THREE.BoxGeometry(0.55, 1.35, 0.42)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.6, metalness: 0.5 })),
    signHeadMatrices.length
  );
  for (let i = 0; i < signPostMatrices.length; i++) {
    signPostsInst.setMatrixAt(i, signPostMatrices[i]);
    signHeadsInst.setMatrixAt(i, signHeadMatrices[i]);
  }
  signPostsInst.computeBoundingSphere();
  signHeadsInst.computeBoundingSphere();
  group.add(signPostsInst, signHeadsInst);

  // Instanced city trees
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.92, metalness: 0 })
  );
  const canopyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 })
  );
  const trunksInst = new THREE.InstancedMesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.42, 3.6, 6)),
    trunkMat,
    trunkMatrices.length
  );
  const canopiesInst = new THREE.InstancedMesh(
    trackGeo(new THREE.DodecahedronGeometry(2.6, 0)),
    canopyMat,
    canopyMatrices.length
  );
  for (let i = 0; i < trunkMatrices.length; i++) {
    trunksInst.setMatrixAt(i, trunkMatrices[i]);
    canopiesInst.setMatrixAt(i, canopyMatrices[i]);
    canopiesInst.setColorAt(i, canopyColors[i]);
  }
  if (canopiesInst.instanceColor) canopiesInst.instanceColor.needsUpdate = true;
  trunksInst.castShadow = true;
  canopiesInst.castShadow = true;
  trunksInst.computeBoundingSphere();
  canopiesInst.computeBoundingSphere();
  group.add(trunksInst, canopiesInst);

  const applyAtmosphere = (time: TimeOfDay, weather: WeatherMode) => {
    const isRain = weather === 'rain';
    const roadRoughness = isRain ? 0.2 : time === 'night' ? 0.42 : 0.76;
    const roadMetal = isRain ? 0.48 : time === 'night' ? 0.22 : 0.08;
    const roadTint = isRain ? 0xb4bcc8 : 0xffffff;

    for (const rm of roadMaterials) {
      rm.roughness = roadRoughness;
      rm.metalness = roadMetal;
      rm.color.setHex(roadTint);
    }

    const emissiveStrength = time === 'night' ? 1.55 : time === 'sunset' ? 0.65 : 0.08;
    for (const bm of buildingMaterials) {
      bm.emissiveIntensity = emissiveStrength;
    }

    if (time === 'night') {
      lampBulbMaterial.color.setHex(0xffdfa0);
      lampHaloMat.opacity = 0.65;
      lampHalos.visible = true;
      waterMat.color.setHex(0x0c1928);
      outerGroundMat.color.setHex(0x161b24);
    } else if (time === 'sunset') {
      lampBulbMaterial.color.setHex(0xffcc70);
      lampHaloMat.opacity = 0.35;
      lampHalos.visible = true;
      waterMat.color.setHex(0x3a3245);
      outerGroundMat.color.setHex(0x2a2730);
    } else {
      lampBulbMaterial.color.setHex(0xd8dde3);
      lampHaloMat.opacity = 0.0;
      lampHalos.visible = false;
      waterMat.color.setHex(0x1f4e78);
      outerGroundMat.color.setHex(0x373f48);
    }
  };

  return {
    group,
    colliders,
    roadMaterials,
    buildingMaterials,
    lampBulbMaterial,
    lampHalos,
    applyAtmosphere,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
