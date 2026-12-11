import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Bookmark, RotateCw, Trash2, X, ZoomIn, ZoomOut } from 'lucide-react';
import {
  AccessoryId,
  AvatarLoadout,
  HAIR_COLOR_SWATCHES,
  HairStyleId,
  OUTFIT_COLOR_SWATCHES,
  OutfitStyleId,
  SKIN_TONE_SWATCHES,
  SavedOutfitRecord,
  ShoeStyleId,
} from '../data/friendrTypes';
import { FashionDollRig, createFashionDollAvatar } from '../three/fashionDollBuilder';
import { createPromenadeMaterials } from '../three/materials';
import { FriendrLogo } from './FriendrLogo';

interface WardrobeModalProps {
  mode?: 'modal' | 'page';
  loadout: AvatarLoadout;
  savedOutfits?: SavedOutfitRecord[];
  onUpdateLoadout: (patch: Partial<AvatarLoadout>) => void;
  onSaveOutfit?: (name: string) => void;
  onApplySavedOutfit?: (id: string) => void;
  onDeleteSavedOutfit?: (id: string) => void;
  onClose: () => void;
}

type CategoryTab = 'identity' | 'skin' | 'hair' | 'clothing' | 'accessories' | 'saved';

const CHARACTER_PRESETS: { id: string; label: string; swatch: string; patch: Partial<AvatarLoadout> }[] = [
  {
    id: 'ivory',
    label: 'Ivory Atelier',
    swatch: '#EAE4D7',
    patch: {
      skinTone: '#F7DFD2',
      hairStyle: 'bob',
      hairColor: '#4B3227',
      outfitStyle: 'blazer',
      topColor: '#EAE4D7',
      bottomColor: '#EAE4D7',
      accentColor: '#F28FB1',
      shoeStyle: 'heels',
      shoeColor: '#EAE4D7',
      accessory: 'tote',
    },
  },
  {
    id: 'charcoal',
    label: 'Noir Tailored',
    swatch: '#232730',
    patch: {
      skinTone: '#835339',
      hairStyle: 'puff',
      hairColor: '#1E2028',
      outfitStyle: 'blazer',
      topColor: '#232730',
      bottomColor: '#232730',
      accentColor: '#586274',
      shoeStyle: 'heels',
      shoeColor: '#232730',
      accessory: 'shades',
    },
  },
  {
    id: 'blossom',
    label: 'Blossom Pink',
    swatch: '#F28FB1',
    patch: {
      skinTone: '#B87D56',
      hairStyle: 'ponytail',
      hairColor: '#1E2028',
      outfitStyle: 'blazer',
      topColor: '#F9F8F5',
      bottomColor: '#F28FB1',
      accentColor: '#F28FB1',
      shoeStyle: 'heels',
      shoeColor: '#F28FB1',
      accessory: 'headband',
    },
  },
  {
    id: 'iris',
    label: 'Iris Dress',
    swatch: '#9D7CF4',
    patch: {
      skinTone: '#ECC6AA',
      hairStyle: 'waves',
      hairColor: '#1E2028',
      outfitStyle: 'atelier',
      topColor: '#9D7CF4',
      bottomColor: '#9D7CF4',
      accentColor: '#A584F6',
      shoeStyle: 'heels',
      shoeColor: '#9D7CF4',
      accessory: 'none',
    },
  },
  {
    id: 'sky',
    label: 'Promenade Blue',
    swatch: '#7ED0F5',
    patch: {
      skinTone: '#D9A77F',
      hairStyle: 'cropped',
      hairColor: '#D7AE6E',
      outfitStyle: 'trench',
      topColor: '#7ED0F5',
      bottomColor: '#7ED0F5',
      accentColor: '#7ED0F5',
      shoeStyle: 'boots',
      shoeColor: '#7ED0F5',
      accessory: 'beret',
    },
  },
];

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
  mode = 'modal',
  loadout,
  savedOutfits = [],
  onUpdateLoadout,
  onSaveOutfit,
  onApplySavedOutfit,
  onDeleteSavedOutfit,
  onClose,
}) => {
  const previewMountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<{
    rebuild: (l: AvatarLoadout) => void;
    setZoom: (z: number) => void;
    setAutoRotate: (on: boolean) => void;
    resetView: () => void;
  } | null>(null);

  const [activeCategory, setActiveCategory] = useState<CategoryTab>('identity');
  const [zoomDistance, setZoomDistance] = useState<number>(4.1);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [outfitName, setOutfitName] = useState<string>('');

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

    const camera = new THREE.PerspectiveCamera(
      34,
      el.clientWidth / Math.max(1, el.clientHeight),
      0.1,
      40,
    );
    camera.position.set(0.65, 1.48, 4.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 2.0;
    controls.maxDistance = 5.4;
    controls.target.set(0, 1.05, 0);
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.2;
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
      setZoom: (dist) => {
        const dir = camera.position.clone().sub(controls.target).normalize();
        const targetY = dist < 2.8 ? 1.45 : 1.05;
        controls.target.y = targetY;
        camera.position.copy(controls.target).addScaledVector(dir, dist);
        controls.update();
      },
      setAutoRotate: (on) => {
        controls.autoRotate = on;
      },
      resetView: () => {
        controls.target.set(0, 1.05, 0);
        camera.position.set(0.5, 1.45, 4.1);
        controls.update();
      },
    };

    const onResize = () => {
      if (!el) return;
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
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

  useEffect(() => {
    rigRef.current?.setZoom(zoomDistance);
  }, [zoomDistance]);

  useEffect(() => {
    rigRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  const wrapperClass =
    mode === 'page'
      ? 'min-h-screen bg-[#FAFAF7] flex flex-col'
      : 'fixed inset-0 z-40 flex items-center justify-center bg-[#181A1F]/45 p-3 sm:p-4';

  const cardClass =
    mode === 'page'
      ? 'flex-1 max-w-6xl w-full mx-auto my-4 sm:my-6 bg-[#FFFFFF] border border-[#181A1F]/12 rounded-2xl shadow-lg overflow-hidden flex flex-col lg:flex-row'
      : 'w-full max-w-5xl max-h-[90vh] bg-[#FFFFFF] border border-[#181A1F]/12 rounded-2xl shadow-2xl overflow-hidden flex flex-col lg:flex-row';

  return (
    <div className={wrapperClass}>
      {mode === 'page' && (
        <header className="h-14 px-5 sm:px-8 border-b border-[#181A1F]/10 bg-[#FFFFFF] flex items-center justify-between gap-8 shrink-0">
          <FriendrLogo size="md" />
          <span className="hidden sm:inline text-xs font-mono text-[#6242BA]">
            Character Creation Studio
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg whitespace-nowrap cursor-pointer"
          >
            Save Character
          </button>
        </header>
      )}

      <div className={cardClass}>
        {/* Left / Top: Always-Visible 3D Full-Body Fashion-Doll Preview */}
        <div className="lg:w-[400px] shrink-0 bg-[#F8F7F4] border-b lg:border-b-0 lg:border-r border-[#181A1F]/10 flex flex-col">
          <div className="px-5 pt-4 pb-2 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-mono text-[#6242BA]">Friendr Atelier</p>
              <h2 className="font-display text-lg font-semibold text-[#181A1F]">
                3D Character Preview
              </h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setAutoRotate((r) => !r)}
                title="Toggle Auto-Rotate"
                className={`p-2 rounded-lg border text-xs cursor-pointer ${
                  autoRotate
                    ? 'bg-[#181A1F] border-[#181A1F] text-white'
                    : 'bg-[#FFFFFF] border-[#181A1F]/12 text-[#525864]'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoomDistance((z) => Math.max(2.1, z - 0.6));
                }}
                aria-label="Zoom In"
                className="p-2 rounded-lg bg-[#FFFFFF] border border-[#181A1F]/12 text-[#181A1F] cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoomDistance((z) => Math.min(5.2, z + 0.6));
                }}
                aria-label="Zoom Out"
                className="p-2 rounded-lg bg-[#FFFFFF] border border-[#181A1F]/12 text-[#181A1F] cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={previewMountRef}
            className="w-full h-[250px] sm:h-[290px] lg:h-full lg:flex-1 cursor-grab"
          />

          <div className="px-5 py-2.5 border-t border-[#181A1F]/8 flex items-center justify-between gap-3 text-[11px] text-[#68707D]">
            <span>Drag to rotate · Scroll or +/- to zoom</span>
            <button
              type="button"
              onClick={() => {
                setZoomDistance(4.1);
                rigRef.current?.resetView();
              }}
              className="font-medium text-[#181A1F] hover:underline cursor-pointer"
            >
              Reset View
            </button>
          </div>
        </div>

        {/* Right: Category Tabs & Customization Controls */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-5 sm:px-6 py-4 border-b border-[#181A1F]/10 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#181A1F]">
                {mode === 'page' ? 'Create Your Character' : 'Wardrobe & Styling'}
              </h3>
              <p className="text-xs text-[#68707D]">
                Customize character silhouette, hair, clothing, footwear, and accessories.
              </p>
            </div>
            {mode === 'modal' && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Wardrobe"
                className="p-2 rounded-lg text-[#5C6370] hover:bg-[#F3F3EE] hover:text-[#181A1F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Navigation */}
          <div className="px-5 sm:px-6 py-2.5 border-b border-[#181A1F]/8 bg-[#FAFAF7] flex items-center gap-1.5 overflow-x-auto arch-scroll">
            {(
              [
                ['identity', 'Look Presets'],
                ['skin', 'Skin & Tone'],
                ['hair', 'Hair'],
                ['clothing', 'Clothing'],
                ['accessories', 'Shoes & Extras'],
                ...(onSaveOutfit ? ([['saved', `Saved (${savedOutfits.length})`]] as [CategoryTab, string][]) : []),
              ] as [CategoryTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveCategory(id)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeCategory === id
                    ? 'bg-[#181A1F] text-white'
                    : 'bg-[#FFFFFF] border border-[#181A1F]/10 text-[#525864] hover:text-[#181A1F]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto arch-scroll p-5 sm:p-6 space-y-5">
            {activeCategory === 'identity' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-[#393E47]">Display Name</span>
                    <input
                      type="text"
                      maxLength={20}
                      value={loadout.displayName}
                      onChange={(e) => onUpdateLoadout({ displayName: e.target.value })}
                      className="mt-1 w-full min-h-[42px] px-3 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#9D7CF4]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#393E47]">Handle</span>
                    <input
                      type="text"
                      maxLength={22}
                      value={loadout.handle}
                      onChange={(e) =>
                        onUpdateLoadout({
                          handle: e.target.value.replace(/\s+/g, '_').toLowerCase(),
                        })
                      }
                      className="mt-1 w-full min-h-[42px] px-3 py-2 text-sm font-mono bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#7ED0F5]"
                    />
                  </label>
                </div>

                <div>
                  <span className="text-xs font-medium text-[#393E47]">
                    Signature Friendr Looks
                  </span>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CHARACTER_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onUpdateLoadout(preset.patch)}
                        className="p-3 rounded-xl border border-[#181A1F]/12 bg-[#FAFAF7] hover:bg-[#FFFFFF] hover:border-[#F28FB1] text-left cursor-pointer transition-colors"
                      >
                        <span
                          className="block w-6 h-6 rounded-full border border-[#181A1F]/15 mb-2"
                          style={{ backgroundColor: preset.swatch }}
                        />
                        <span className="text-xs font-semibold text-[#181A1F]">
                          {preset.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeCategory === 'skin' && (
              <div>
                <span className="text-xs font-medium text-[#393E47]">Skin Tone</span>
                <p className="mt-0.5 text-xs text-[#68707D]">
                  Select natural complexion tone for your character.
                </p>
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {SKIN_TONE_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => onUpdateLoadout({ skinTone: sw.hex })}
                      className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer ${
                        loadout.skinTone === sw.hex
                          ? 'bg-[#FDF1F5] border-[#F28FB1]'
                          : 'bg-[#FAFAF7] border-[#181A1F]/10 hover:bg-[#FFFFFF]'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full border border-[#181A1F]/15 shrink-0"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span className="text-xs font-medium text-[#181A1F]">{sw.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeCategory === 'hair' && (
              <div className="space-y-4">
                <div>
                  <span className="text-xs font-medium text-[#393E47]">Hairstyle</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {HAIR_OPTIONS.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => onUpdateLoadout({ hairStyle: h.id })}
                        className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                          loadout.hairStyle === h.id
                            ? 'bg-[#181A1F] border-[#181A1F] text-white'
                            : 'bg-[#FAFAF7] border-[#181A1F]/12 text-[#393E47] hover:bg-[#F3F3EE]'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-xs font-medium text-[#393E47]">Hair Color</span>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {HAIR_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => onUpdateLoadout({ hairColor: sw.hex })}
                        title={sw.label}
                        className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                          loadout.hairColor === sw.hex
                            ? 'border-[#181A1F] scale-110'
                            : 'border-[#181A1F]/15'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeCategory === 'clothing' && (
              <div className="space-y-5">
                <div>
                  <span className="text-xs font-medium text-[#393E47]">Outfit Silhouette</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {OUTFIT_OPTIONS.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => onUpdateLoadout({ outfitStyle: o.id })}
                        className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {(
                    [
                      ['Top Color', 'topColor'],
                      ['Bottom Color', 'bottomColor'],
                      ['Jacket / Trim', 'accentColor'],
                    ] as const
                  ).map(([label, key]) => (
                    <div key={key}>
                      <span className="text-xs font-medium text-[#393E47]">{label}</span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {OUTFIT_COLOR_SWATCHES.map((sw) => (
                          <button
                            key={sw.id}
                            type="button"
                            onClick={() => onUpdateLoadout({ [key]: sw.hex })}
                            title={sw.label}
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                              loadout[key] === sw.hex
                                ? 'border-[#181A1F] scale-110'
                                : 'border-[#181A1F]/15'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeCategory === 'accessories' && (
              <div className="space-y-5">
                <div>
                  <span className="text-xs font-medium text-[#393E47]">Footwear Style</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SHOE_OPTIONS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onUpdateLoadout({ shoeStyle: s.id })}
                        className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                          loadout.shoeStyle === s.id
                            ? 'bg-[#181A1F] border-[#181A1F] text-white'
                            : 'bg-[#FAFAF7] border-[#181A1F]/12 text-[#393E47]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {OUTFIT_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => onUpdateLoadout({ shoeColor: sw.hex })}
                        title={`Shoe color: ${sw.label}`}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          loadout.shoeColor === sw.hex
                            ? 'border-[#181A1F] scale-110'
                            : 'border-[#181A1F]/15'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-medium text-[#393E47]">Signature Accessory</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ACCESSORY_OPTIONS.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => onUpdateLoadout({ accessory: a.id })}
                        className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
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
            )}

            {activeCategory === 'saved' && onSaveOutfit && (
              <div className="space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onSaveOutfit(outfitName.trim() || `Look ${savedOutfits.length + 1}`);
                    setOutfitName('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    maxLength={28}
                    value={outfitName}
                    onChange={(e) => setOutfitName(e.target.value)}
                    placeholder="Name this outfit (e.g. Rooftop Gala)"
                    className="flex-1 min-h-[42px] px-3 py-2 text-xs bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#9D7CF4]"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Save Look</span>
                  </button>
                </form>

                {savedOutfits.length === 0 ? (
                  <p className="text-xs text-[#68707D] py-4">
                    No saved outfits yet. Style your character and save looks here for instant wardrobe swaps.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {savedOutfits.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-3 rounded-xl border border-[#181A1F]/10 bg-[#FAFAF7] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex items-center -space-x-1 shrink-0">
                            <span
                              className="w-5 h-5 rounded-full border border-white"
                              style={{ backgroundColor: rec.loadout.topColor }}
                            />
                            <span
                              className="w-5 h-5 rounded-full border border-white"
                              style={{ backgroundColor: rec.loadout.accentColor }}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#181A1F] truncate">
                              {rec.name}
                            </p>
                            <p className="text-[11px] font-mono text-[#68707D] capitalize">
                              {rec.loadout.outfitStyle} · {rec.loadout.hairStyle}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {onApplySavedOutfit && (
                            <button
                              type="button"
                              onClick={() => onApplySavedOutfit(rec.id)}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] rounded-lg cursor-pointer"
                            >
                              Wear
                            </button>
                          )}
                          {onDeleteSavedOutfit && (
                            <button
                              type="button"
                              onClick={() => onDeleteSavedOutfit(rec.id)}
                              aria-label={`Delete ${rec.name}`}
                              className="p-1.5 rounded-lg bg-[#FCE8EF] text-[#B63D69] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="px-5 sm:px-6 py-3.5 border-t border-[#181A1F]/10 bg-[#FAFAF7] flex items-center justify-between gap-3">
            <span className="text-xs text-[#68707D] truncate">
              {loadout.displayName} · @{loadout.handle}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg whitespace-nowrap cursor-pointer"
            >
              {mode === 'page' ? 'Save Character & Continue' : 'Save & Return'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
