import * as THREE from 'three';
import {
  AvatarEmoteId,
  AvatarLoadout,
  VOICE_RANGE_RADIUS,
  VoiceRangeMode,
} from '../data/friendrTypes';
import { PromenadeMaterials } from './materials';

export interface FashionDollRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  talkRing: THREE.Mesh;
  voiceRangeRing: THREE.Mesh;
  walkPhase: number;
  dispose: () => void;
}

function createLatheFromProfile(
  profile: [number, number][],
  radialSegments = 18,
): THREE.LatheGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, radialSegments);
}

export function createFashionDollAvatar(
  loadout: AvatarLoadout,
  mats: PromenadeMaterials,
  options?: { isLocal?: boolean; peerId?: string },
): FashionDollRig {
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const geos: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: loadout.skinTone,
      roughness: 0.5,
      metalness: 0.02,
    }),
  );
  const topMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: loadout.topColor,
      roughness: 0.56,
      metalness: 0.06,
    }),
  );
  const bottomMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: loadout.bottomColor,
      roughness: 0.62,
      metalness: 0.06,
    }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: loadout.accentColor,
      roughness: 0.34,
      metalness: 0.16,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: loadout.hairColor,
      roughness: 0.42,
      metalness: 0.08,
    }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: loadout.shoeColor,
      roughness: 0.32,
      metalness: 0.22,
    }),
  );
  const eyeWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }),
  );
  const eyeDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.15 }),
  );
  const lipMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4768c, roughness: 0.35 }),
  );

  // 1. Grounded contact shadow
  const shadowGeo = trackGeo(new THREE.CircleGeometry(0.52, 24));
  const shadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // 2. Spatial Proximity Voice Range Ring + Push-to-Talk pulse indicator on floor
  const talkRingGeo = trackGeo(new THREE.RingGeometry(0.54, 0.66, 32));
  talkRingGeo.rotateX(-Math.PI / 2);
  const talkRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x9d7cf4,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    }),
  );
  const talkRing = new THREE.Mesh(talkRingGeo, talkRingMat);
  talkRing.position.y = 0.035;
  talkRing.visible = false;
  group.add(talkRing);

  const rangeRingGeo = trackGeo(new THREE.RingGeometry(0.97, 1.0, 48));
  rangeRingGeo.rotateX(-Math.PI / 2);
  const rangeRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7ed0f5,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    }),
  );
  const voiceRangeRing = new THREE.Mesh(rangeRingGeo, rangeRingMat);
  voiceRangeRing.position.y = 0.03;
  const initR = VOICE_RANGE_RADIUS.normal;
  voiceRangeRing.scale.set(initR, 1, initR);
  voiceRangeRing.visible = false;
  group.add(voiceRangeRing);

  // 3. Fashion-doll legs (sculpted LatheGeometry thigh + tapered calf + stylized shoes)
  const legGeo = trackGeo(
    createLatheFromProfile(
      [
        [0.055, -0.84],
        [0.072, -0.58],
        [0.056, -0.46],
        [0.088, -0.22],
        [0.098, 0.0],
      ],
      14,
    ),
  );

  const buildLeg = (side: -1 | 1): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.115, 0.94, 0);

    const legMat = loadout.outfitStyle === 'atelier' ? skinMat : bottomMat;
    const legMesh = new THREE.Mesh(legGeo, legMat);
    legMesh.castShadow = true;
    legGroup.add(legMesh);

    // Stylized footwear
    if (loadout.shoeStyle === 'boots') {
      const bootShaftGeo = trackGeo(
        createLatheFromProfile(
          [
            [0.068, -0.88],
            [0.076, -0.62],
            [0.082, -0.52],
          ],
          14,
        ),
      );
      const bootShaft = new THREE.Mesh(bootShaftGeo, shoeMat);
      bootShaft.castShadow = true;
      legGroup.add(bootShaft);
    }

    const soleGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.24));
    const sole = new THREE.Mesh(soleGeo, shoeMat);
    sole.position.set(0, -0.9, 0.04);
    sole.castShadow = true;
    legGroup.add(sole);

    if (loadout.shoeStyle === 'heels') {
      const heelGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.015, 0.09, 8));
      const heel = new THREE.Mesh(heelGeo, shoeMat);
      heel.position.set(0, -0.895, -0.055);
      legGroup.add(heel);
    }

    return legGroup;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyRoot.add(leftLeg, rightLeg);

  // 4. Sculpted waist, hips & fashion torso (LatheGeometry silhouette)
  const pelvisProfile: [number, number][] =
    loadout.outfitStyle === 'atelier'
      ? [
          [0.24, 0.72],
          [0.21, 0.88],
          [0.145, 1.04],
        ]
      : [
          [0.17, 0.88],
          [0.195, 0.98],
          [0.145, 1.07],
        ];
  const pelvisGeo = trackGeo(createLatheFromProfile(pelvisProfile, 18));
  const pelvis = new THREE.Mesh(pelvisGeo, bottomMat);
  pelvis.scale.set(1.08, 1, 0.82);
  pelvis.castShadow = true;
  bodyRoot.add(pelvis);

  const torsoGeo = trackGeo(
    createLatheFromProfile(
      [
        [0.142, 1.06],
        [0.132, 1.18],
        [0.175, 1.34],
        [0.182, 1.44],
        [0.11, 1.52],
        [0.055, 1.56],
      ],
      18,
    ),
  );
  const torso = new THREE.Mesh(torsoGeo, topMat);
  torso.scale.set(1.12, 1, 0.78);
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Tailored outfit silhouette accents (blazer lapels, belt, trench coat, or cropped jacket)
  if (loadout.outfitStyle === 'blazer' || loadout.outfitStyle === 'trench') {
    const jacketH = loadout.outfitStyle === 'trench' ? 0.64 : 0.42;
    const jacketY = loadout.outfitStyle === 'trench' ? 1.15 : 1.27;
    const jacketGeo = trackGeo(new THREE.CylinderGeometry(0.185, 0.21, jacketH, 16, 1, true, 0.35, Math.PI * 1.78));
    const jacket = new THREE.Mesh(jacketGeo, accentMat);
    jacket.position.set(0, jacketY, 0);
    jacket.rotation.y = Math.PI * 0.11;
    jacket.scale.set(1.12, 1, 0.82);
    jacket.castShadow = true;
    bodyRoot.add(jacket);
  }

  // Waist belt / sash detail
  const beltGeo = trackGeo(new THREE.TorusGeometry(0.148, 0.018, 8, 22));
  beltGeo.rotateX(Math.PI / 2);
  const belt = new THREE.Mesh(beltGeo, accentMat);
  belt.position.set(0, 1.12, 0);
  belt.scale.set(1.12, 1, 0.8);
  bodyRoot.add(belt);

  // Subtle Friendr emblem brooch
  const broochGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.015, 14));
  broochGeo.rotateX(Math.PI / 2);
  const bPink = new THREE.Mesh(
    broochGeo,
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf28fb1, roughness: 0.3 })),
  );
  bPink.position.set(-0.075, 1.38, 0.135);
  const bBlue = new THREE.Mesh(
    broochGeo,
    trackMat(new THREE.MeshStandardMaterial({ color: 0x7ed0f5, roughness: 0.3 })),
  );
  bBlue.position.set(-0.052, 1.38, 0.138);
  bodyRoot.add(bPink, bBlue);

  // 5. Articulated slender arms + hands
  const armSleeveGeo = trackGeo(
    createLatheFromProfile(
      [
        [0.044, -0.44],
        [0.052, -0.22],
        [0.062, 0.0],
      ],
      12,
    ),
  );
  const handGeo = trackGeo(new THREE.SphereGeometry(0.046, 10, 10));

  const buildArm = (side: -1 | 1): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.22, 1.46, 0);
    armGroup.rotation.z = side * 0.12;

    const armMat = loadout.outfitStyle === 'lounge' || loadout.outfitStyle === 'atelier' ? skinMat : topMat;
    const armMesh = new THREE.Mesh(armSleeveGeo, armMat);
    armMesh.castShadow = true;
    armGroup.add(armMesh);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(0, -0.48, 0);
    hand.scale.set(0.85, 1.15, 0.85);
    armGroup.add(hand);

    // Optional fashion tote bag on left arm
    if (side === -1 && loadout.accessory === 'tote') {
      const strapGeo = trackGeo(new THREE.TorusGeometry(0.09, 0.01, 6, 14, Math.PI));
      const strap = new THREE.Mesh(strapGeo, accentMat);
      strap.position.set(-0.03, -0.39, 0);
      strap.rotation.y = Math.PI / 2;
      const bagGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.21, 0.22));
      const bag = new THREE.Mesh(bagGeo, accentMat);
      bag.position.set(-0.03, -0.52, 0);
      bag.castShadow = true;
      armGroup.add(strap, bag);
    }

    return armGroup;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyRoot.add(leftArm, rightArm);

  // 6. Neck + Refined Fashion-Doll Head + Facial Features + 5 Hairstyles + Head Accessories
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.062, 0.14, 12));
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, 1.58, 0);
  bodyRoot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.79, 0);
  bodyRoot.add(headGroup);

  // Sculpted fashion-doll oval head
  const headGeo = trackGeo(new THREE.SphereGeometry(0.185, 22, 18));
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(0.92, 1.08, 0.95);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Expressive stylized eyes + brows + lips
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.028, 10, 10));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.019, 10, 10));
  for (const sx of [-1, 1]) {
    const ew = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    ew.position.set(sx * 0.062, 0.015, 0.155);
    ew.scale.set(1.15, 0.88, 0.55);
    headGroup.add(ew);

    const ep = new THREE.Mesh(pupilGeo, eyeDarkMat);
    ep.position.set(sx * 0.062, 0.015, 0.167);
    ep.scale.set(1.0, 1.05, 0.55);
    headGroup.add(ep);

    const browGeo = trackGeo(new THREE.BoxGeometry(0.052, 0.01, 0.012));
    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(sx * 0.062, 0.052, 0.162);
    brow.rotation.z = sx * -0.08;
    headGroup.add(brow);
  }

  const lipGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.015, 0.02));
  const lips = new THREE.Mesh(lipGeo, lipMat);
  lips.position.set(0, -0.072, 0.165);
  headGroup.add(lips);

  // 5 Distinct Fashion-Doll Hairstyles
  const hairCapGeo = trackGeo(
    new THREE.SphereGeometry(0.198, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
  );
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.scale.set(0.95, 1.06, 0.99);
  hairCap.position.set(0, 0.015, -0.015);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  if (loadout.hairStyle === 'waves') {
    const waveBackGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.42, 16, 1, false, 0.65, Math.PI * 1.45));
    const waveBack = new THREE.Mesh(waveBackGeo, hairMat);
    waveBack.position.set(0, -0.14, -0.05);
    waveBack.rotation.y = Math.PI * 0.27;
    waveBack.castShadow = true;
    headGroup.add(waveBack);
  } else if (loadout.hairStyle === 'bob') {
    const bobGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.205, 0.22, 16, 1, false, 0.75, Math.PI * 1.38));
    const bob = new THREE.Mesh(bobGeo, hairMat);
    bob.position.set(0, -0.04, -0.03);
    bob.rotation.y = Math.PI * 0.31;
    bob.castShadow = true;
    headGroup.add(bob);
  } else if (loadout.hairStyle === 'ponytail') {
    const knotGeo = trackGeo(new THREE.SphereGeometry(0.065, 12, 10));
    const knot = new THREE.Mesh(knotGeo, accentMat);
    knot.position.set(0, 0.14, -0.16);
    const tailGeo = trackGeo(new THREE.ConeGeometry(0.095, 0.38, 12));
    const tail = new THREE.Mesh(tailGeo, hairMat);
    tail.position.set(0, 0.01, -0.22);
    tail.rotation.x = 0.28;
    tail.castShadow = true;
    headGroup.add(knot, tail);
  } else if (loadout.hairStyle === 'puff') {
    const puffGeo = trackGeo(new THREE.SphereGeometry(0.16, 16, 14));
    const leftPuff = new THREE.Mesh(puffGeo, hairMat);
    leftPuff.position.set(-0.14, 0.18, -0.04);
    const rightPuff = new THREE.Mesh(puffGeo, hairMat);
    rightPuff.position.set(0.14, 0.18, -0.04);
    headGroup.add(leftPuff, rightPuff);
  }

  // Head Accessories
  if (loadout.accessory === 'beret') {
    const beretGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.17, 0.07, 18));
    const beret = new THREE.Mesh(beretGeo, accentMat);
    beret.position.set(0.04, 0.2, -0.01);
    beret.rotation.z = -0.22;
    beret.castShadow = true;
    headGroup.add(beret);
  } else if (loadout.accessory === 'shades') {
    const lensGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.042, 0.02));
    const frameMat = trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x161920, roughness: 0.12, metalness: 0.7 }),
    );
    const l1 = new THREE.Mesh(lensGeo, frameMat);
    l1.position.set(-0.06, 0.016, 0.175);
    const l2 = new THREE.Mesh(lensGeo, frameMat);
    l2.position.set(0.06, 0.016, 0.175);
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.01, 0.018)), frameMat);
    bridge.position.set(0, 0.025, 0.175);
    headGroup.add(l1, l2, bridge);
  } else if (loadout.accessory === 'headband') {
    const bandGeo = trackGeo(new THREE.TorusGeometry(0.188, 0.022, 8, 24, Math.PI * 1.15));
    const band = new THREE.Mesh(bandGeo, accentMat);
    band.position.set(0, 0.04, 0.01);
    band.rotation.z = -0.08;
    headGroup.add(band);
  }

  // Interactive click layer for both peer avatars (inspect) and local avatar (double-tap for emote menu)
  if (options?.isLocal || options?.peerId) {
    const hitGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 2.25, 10));
    const hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    const hitBox = new THREE.Mesh(hitGeo, hitMat);
    hitBox.position.y = 1.12;
    if (options?.isLocal) {
      hitBox.userData.isLocalAvatar = true;
    } else if (options?.peerId) {
      hitBox.userData.peerId = options.peerId;
    }
    hitBox.layers.enable(1);
    group.add(hitBox);
  }

  return {
    group,
    bodyRoot,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    talkRing,
    voiceRangeRing,
    walkPhase: 0,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
    },
  };
}

export function updateFashionDollVoiceVisual(
  rig: FashionDollRig,
  isTalking: boolean,
  voiceRange: VoiceRangeMode,
  showRangeRing: boolean,
) {
  rig.talkRing.visible = isTalking;
  const radius = VOICE_RANGE_RADIUS[voiceRange];
  rig.voiceRangeRing.visible = showRangeRing || isTalking;
  rig.voiceRangeRing.scale.set(radius, 1, radius);
}

export function resetFashionDollEmotePose(rig: FashionDollRig) {
  rig.bodyRoot.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftArm.rotation.z = 0;
  rig.rightArm.rotation.z = 0;
}

export function applyFashionDollEmote(
  rig: FashionDollRig,
  emote: AvatarEmoteId,
  elapsedSec: number,
  isSitting = false,
) {
  const baseY = isSitting ? -0.38 : 0;
  rig.bodyRoot.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0);
  rig.rightArm.rotation.set(0, 0, 0);

  if (isSitting) {
    rig.leftLeg.rotation.x = -Math.PI * 0.45;
    rig.rightLeg.rotation.x = -Math.PI * 0.45;
  } else {
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
  }

  switch (emote) {
    case 'wave': {
      rig.rightArm.rotation.x = -2.45;
      rig.rightArm.rotation.z = 0.25 + Math.sin(elapsedSec * 10.5) * 0.36;
      rig.leftArm.rotation.x = isSitting ? -0.28 : 0.08;
      rig.headGroup.rotation.z = Math.sin(elapsedSec * 5.2) * 0.09;
      rig.bodyRoot.position.y = baseY + (isSitting ? 0 : Math.abs(Math.sin(elapsedSec * 5.2)) * 0.04);
      break;
    }
    case 'dance': {
      const s = Math.sin(elapsedSec * 6.5);
      const c = Math.cos(elapsedSec * 6.5);
      rig.bodyRoot.position.y = baseY + (isSitting ? 0 : Math.abs(s) * 0.1);
      rig.bodyRoot.rotation.z = s * 0.12;
      rig.bodyRoot.rotation.y = c * 0.18;
      rig.headGroup.rotation.z = -s * 0.14;
      rig.leftArm.rotation.x = -1.1 + s * 0.65;
      rig.rightArm.rotation.x = -1.1 - s * 0.65;
      rig.leftArm.rotation.z = -0.35 - Math.abs(c) * 0.25;
      rig.rightArm.rotation.z = 0.35 + Math.abs(c) * 0.25;
      if (!isSitting) {
        rig.leftLeg.rotation.x = s * 0.28;
        rig.rightLeg.rotation.x = -s * 0.28;
      }
      break;
    }
    case 'cheer': {
      const hop = isSitting ? 0 : Math.max(0, Math.sin(elapsedSec * 9.5)) * 0.22;
      rig.bodyRoot.position.y = baseY + hop;
      rig.leftArm.rotation.x = -2.65;
      rig.rightArm.rotation.x = -2.65;
      rig.leftArm.rotation.z = -0.28 - Math.sin(elapsedSec * 11) * 0.18;
      rig.rightArm.rotation.z = 0.28 + Math.sin(elapsedSec * 11) * 0.18;
      rig.headGroup.rotation.x = -0.14;
      break;
    }
    case 'clap': {
      const beat = Math.abs(Math.sin(elapsedSec * 10));
      rig.bodyRoot.position.y = baseY + (isSitting ? 0 : beat * 0.03);
      rig.leftArm.rotation.x = -1.25;
      rig.rightArm.rotation.x = -1.25;
      rig.leftArm.rotation.z = -0.18 + beat * 0.26;
      rig.rightArm.rotation.z = 0.18 - beat * 0.26;
      rig.headGroup.rotation.x = beat * 0.08;
      break;
    }
    case 'bow': {
      const phase = Math.sin(Math.min(Math.PI, (elapsedSec / 2.2) * Math.PI));
      rig.bodyRoot.position.y = baseY;
      rig.bodyRoot.rotation.x = phase * 0.44;
      rig.headGroup.rotation.x = phase * 0.18;
      rig.rightArm.rotation.x = -phase * 0.72;
      rig.rightArm.rotation.z = -phase * 0.42;
      rig.leftArm.rotation.x = phase * 0.22;
      break;
    }
    case 'spin': {
      rig.bodyRoot.position.y = baseY + (isSitting ? 0 : Math.abs(Math.sin(elapsedSec * 6)) * 0.08);
      rig.bodyRoot.rotation.y = elapsedSec * Math.PI * 2.1;
      rig.leftArm.rotation.z = -0.52;
      rig.rightArm.rotation.z = 0.52;
      rig.leftArm.rotation.x = -0.35;
      rig.rightArm.rotation.x = -0.35;
      break;
    }
  }
}

export function setFashionDollPose(rig: FashionDollRig, isSitting: boolean) {
  resetFashionDollEmotePose(rig);
  if (isSitting) {
    rig.bodyRoot.position.y = -0.38;
    rig.leftLeg.rotation.x = -Math.PI * 0.45;
    rig.rightLeg.rotation.x = -Math.PI * 0.45;
    rig.leftArm.rotation.x = -0.32;
    rig.rightArm.rotation.x = -0.32;
  } else {
    rig.bodyRoot.position.y = 0;
  }
}
