import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { X } from 'lucide-react';
import {
  AccessoryId,
  AvatarLoadout,
  HAIR_COLOR_SWATCHES,
  HairStyleId,
  OUTFIT_COLOR_SWATCHES,
  OutfitStyleId,
  SKIN_TONE_SWATCHES,
  ShoeStyleId,
} from '../data/friendrTypes';
import { FashionDollRig, createFashionDollAvatar } from '../three/fashionDollBuilder';
import { createPromenadeMaterials } from '../three/materials';

interface WardrobeModalProps {
  loadout: AvatarLoadout;
  onUpdateLoadout: (patch: Partial<AvatarLoadout>) => void;
  onClose: () => void;
}

const HAIR_OPTIONS: { id: HairStyleId; label: string }[] = [
  { id: 'waves', label: 'Long Waves' },
  { id: 'bob', label: 'Sleek Bob' },
  { id: 'ponytail', label: 'High Pony' },
  { id: 'puff', label: 'Twin Puffs' },
  { id: 'cropped', label: 'Cropped' },
];

const OUTFIT_OPTIONS: { id: OutfitStyleId; label: string }[] = [
  { id: 'atelier', label: 'Atelier Dress' },
  { id: 'blazer', label: 'Tailored Blazer' },
  { id: 'trench', label: 'Long Trench' },
  { id: 'lounge', label: 'Studio Knit' },
  { id: 'street', label: 'Promenade Tee' },
];

const SHOE_OPTIONS: { id: ShoeStyleId; label: string }[] = [
  { id: 'boots', label: 'Tall Boots' },
  { id: 'heels', label: 'Runway Heels' },
  { id: 'sneakers', label: 'Court Sneakers' },
];

const ACCESSORY_OPTIONS: { id: AccessoryId; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'tote', label: 'Fashion Tote' },
  { id: 'shades', label: 'Studio Shades' },
  { id: 'beret', label: 'Wool Beret' },
  { id: 'headband', label: 'Headband' },
];

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  loadout,
  onUpdateLoadout,
  onClose,
}) => {
  const previewMountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<{ rebuild: (l: AvatarLoadout) => void } | null>(null);

  useEffect(() => {
    const el = previewMountRef.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8f7f4);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e2d8, 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff6ea, 1.4);
    key.position.set(4, 7, 5);
    scene.add(key);

    const pedGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.14, 32);
    const pedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.y = -0.07;
    scene.add(ped);

    const camera = new THREE.PerspectiveCamera(34, el.clientWidth / Math.max(1, el.clientHeight), 0.1, 40);
    camera.position.set(0.7, 1.5, 4.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.target.set(0, 1.05, 0);
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.4;
    controls.update();

    const mats = createPromenadeMaterials(false, 2);
    let rig: FashionDollRig = createFashionDollAvatar(loadout, mats, { isLocal: true });
    scene.add(rig.group);

    rigRef.current = {
      rebuild: (next) => {
        scene.remove(rig.group);
        rig.dispose();
        rig = createFashionDollAvatar(next, mats, { isLocal: true });
        scene.add(rig.group);
      },
    };

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      controls.dispose();
      rig.dispose();
      pedGeo.dispose();
      pedMat.dispose();
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
      rigRef.current = null;
    };
  }, []);

  useEffect(() => {
    rigRef.current?.rebuild(loadout);
  }, [loadout]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#181A1F]/45 p-4">
      <div className="w-full max-w-4xl max-h-[88vh] bg-[#FFFFFF] border border-[#181A1F]/12 rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
        {/* Left: Live 3D Fashion-Doll Turntable */}
        <div className="md:w-[340px] shrink-0 bg-[#F8F7F4] border-b md:border-b-0 md:border-r border-[#181A1F]/10 flex flex-col">
          <div className="px-5 pt-4 pb-2 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#9D7CF4]">
                Friendr Atelier
              </p>
              <h2 className="font-display text-lg font-semibold text-[#181A1F]">
                Fashion-Doll Studio
              </h2>
            </div>
          </div>
          <div ref={previewMountRef} className="w-full h-[250px] md:h-full md:flex-1 cursor-grab" />
          <p className="px-5 py-2.5 text-[11px] text-[#68707D] border-t border-[#181A1F]/8 text-center">
            Drag avatar to rotate · Live synced in world
          </p>
        </div>

        {/* Right: Clean White Customization Controls */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-6 py-4 border-b border-[#181A1F]/10 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-[#181A1F]">
                Identity & Styling
              </h3>
              <p className="text-xs text-[#68707D]">
                Customize your character silhouette, hair, outfit palette, and accessories.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Wardrobe"
              className="p-1.5 rounded-lg text-[#5C6370] hover:bg-[#F3F3EE] hover:text-[#181A1F] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto arch-scroll p-6 space-y-5">
            {/* Name & Handle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-[#393E47]">Display Name</span>
                <input
                  type="text"
                  maxLength={20}
                  value={loadout.displayName}
                  onChange={(e) => onUpdateLoadout({ displayName: e.target.value })}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#9D7CF4]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#393E47]">Handle</span>
                <input
                  type="text"
                  maxLength={22}
                  value={loadout.handle}
                  onChange={(e) =>
                    onUpdateLoadout({ handle: e.target.value.replace(/\s+/g, '_').toLowerCase() })
                  }
                  className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#7ED0F5]"
                />
              </label>
            </div>

            {/* Skin Tone */}
            <div>
              <span className="text-xs font-medium text-[#393E47]">Skin Tone</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {SKIN_TONE_SWATCHES.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => onUpdateLoadout({ skinTone: sw.hex })}
                    title={sw.label}
                    className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
                      loadout.skinTone === sw.hex
                        ? 'border-[#181A1F] scale-110'
                        : 'border-[#181A1F]/15 hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Hairstyle + Hair Color */}
            <div className="space-y-2.5">
              <span className="text-xs font-medium text-[#393E47]">Hairstyle & Shade</span>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_OPTIONS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onUpdateLoadout({ hairStyle: h.id })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                      loadout.hairStyle === h.id
                        ? 'bg-[#181A1F] border-[#181A1F] text-white'
                        : 'bg-[#FAFAF7] border-[#181A1F]/12 text-[#393E47] hover:bg-[#F3F3EE]'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {HAIR_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => onUpdateLoadout({ hairColor: sw.hex })}
                    title={sw.label}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      loadout.hairColor === sw.hex ? 'border-[#181A1F] scale-110' : 'border-[#181A1F]/15'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Outfit Silhouette */}
            <div className="space-y-2.5">
              <span className="text-xs font-medium text-[#393E47]">Outfit Silhouette</span>
              <div className="flex flex-wrap gap-1.5">
                {OUTFIT_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onUpdateLoadout({ outfitStyle: o.id })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                      loadout.outfitStyle === o.id
                        ? 'bg-[#181A1F] border-[#181A1F] text-white'
                        : 'bg-[#FAFAF7] border-[#181A1F]/12 text-[#393E47] hover:bg-[#F3F3EE]'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Top / Bottom / Accent Palette */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(
                [
                  ['Top Tone', 'topColor'],
                  ['Bottom Tone', 'bottomColor'],
                  ['Accent Tone', 'accentColor'],
                ] as const
              ).map(([label, key]) => (
                <div key={key}>
                  <span className="text-xs font-medium text-[#393E47]">{label}</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {OUTFIT_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => onUpdateLoadout({ [key]: sw.hex })}
                        title={sw.label}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          loadout[key] === sw.hex ? 'border-[#181A1F] scale-110' : 'border-[#181A1F]/15'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Shoes & Accessory */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-xs font-medium text-[#393E47]">Footwear</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SHOE_OPTIONS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onUpdateLoadout({ shoeStyle: s.id })}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                        loadout.shoeStyle === s.id
                          ? 'bg-[#181A1F] border-[#181A1F] text-white'
                          : 'bg-[#FAFAF7] border-[#181A1F]/12 text-[#393E47]'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-[#393E47]">Signature Accessory</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {ACCESSORY_OPTIONS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onUpdateLoadout({ accessory: a.id })}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                        loadout.accessory === a.id
                          ? 'bg-[#F28FB1] border-[#F28FB1] text-[#181A1F]'
                          : 'bg-[#FAFAF7] border-[#181A1F]/12 text-[#393E47]'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="px-6 py-3.5 border-t border-[#181A1F]/10 bg-[#FAFAF7] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg cursor-pointer"
            >
              Done & Return to Room
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
