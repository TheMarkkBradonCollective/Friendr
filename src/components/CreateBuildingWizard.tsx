import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Globe,
  Layers,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BUILDING_CATEGORIES,
  BuildingCategory,
  BuildingFirstConfig,
  BuildingVisibility,
  MAIN_BUILDING_PRESETS,
  MainBuildingPresetId,
  RoomShapeConfig,
  computeShapedDimensions,
} from '../data/friendrTypes';

interface CreateBuildingWizardProps {
  open: boolean;
  onClose: () => void;
  onCreate: (params: {
    name: string;
    description: string;
    category: BuildingCategory;
    accentColor: string;
    visibility: BuildingVisibility;
    mainPresetId: MainBuildingPresetId;
    shape: RoomShapeConfig;
    firstConfig: BuildingFirstConfig;
  }) => void;
}

const ACCENT_SWATCHES = [
  '#F28FB1',
  '#9D7CF4',
  '#7ED0F5',
  '#E09F5A',
  '#52B788',
  '#181A1F',
];

const FIRST_CONFIG_OPTIONS: { id: BuildingFirstConfig; label: string; desc: string }[] = [
  {
    id: 'single-open',
    label: 'Single open space',
    desc: 'Start with one completely open floor plan ready to furnish.',
  },
  {
    id: 'connected-spaces',
    label: 'Several connected spaces',
    desc: 'Open main space prepped for door-linked wings & side rooms.',
  },
  {
    id: 'open-concept',
    label: 'Open-concept building',
    desc: 'Wide gallery-like layout with unobstructed sightlines.',
  },
  {
    id: 'multi-floor',
    label: 'Multi-floor configuration',
    desc: 'Main concourse ready to connect upper/lower rooms via doors.',
  },
  {
    id: 'custom',
    label: 'Custom arrangement',
    desc: 'Blank canvas with full structural wall, column, and door freedom.',
  },
];

const SHAPE_OPTIONS: { id: RoomShapeConfig; label: string }[] = [
  { id: 'square', label: 'Square' },
  { id: 'rectangular', label: 'Rectangular' },
  { id: 'wide', label: 'Wide' },
  { id: 'deep', label: 'Deep' },
];

export const CreateBuildingWizard: React.FC<CreateBuildingWizardProps> = ({
  open,
  onClose,
  onCreate,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [category, setCategory] = useState<BuildingCategory>('Bar or lounge');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [accentColor, setAccentColor] = useState('#F28FB1');
  const [visibility, setVisibility] = useState<BuildingVisibility>('PUBLIC');
  const [mainPresetId, setMainPresetId] = useState<MainBuildingPresetId>('medium');
  const [shape, setShape] = useState<RoomShapeConfig>('square');
  const [firstConfig, setFirstConfig] = useState<BuildingFirstConfig>('single-open');

  const activePreset = useMemo(
    () => MAIN_BUILDING_PRESETS.find((p) => p.id === mainPresetId) || MAIN_BUILDING_PRESETS[1],
    [mainPresetId],
  );
  const dims = useMemo(
    () => computeShapedDimensions(activePreset.width, activePreset.depth, shape),
    [activePreset, shape],
  );

  if (!open) return null;

  const canProceed = step !== 2 || name.trim().length >= 2;

  const handleGenerate = () => {
    onCreate({
      name: name.trim() || `${category} Venue`,
      description: description.trim() || `A custom ${category.toLowerCase()} space.`,
      category,
      accentColor,
      visibility,
      mainPresetId,
      shape,
      firstConfig,
    });
    // Reset wizard for next time
    setStep(1);
    setName('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#181A1F]/45 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white border border-[#181A1F]/12 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#181A1F]/10 bg-[#FAF9F7]">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
              style={{ backgroundColor: accentColor }}
            >
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-[#181A1F]">
                Create a Location — Step {step} of 5
              </h2>
              <p className="text-[11px] text-[#5B606A]">
                {step === 1 && 'Choose a category for your building'}
                {step === 2 && 'Set building name, description, accent & visibility'}
                {step === 3 && 'Choose main building size preset & footprint shape'}
                {step === 4 && 'Choose initial layout style (always starts open, zero forced walls)'}
                {step === 5 && 'Review specifications and generate your empty editable building'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B606A] hover:bg-[#181A1F]/8 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Progress Strip */}
        <div className="grid grid-cols-5 gap-1 px-5 pt-3">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-colors ${
                s <= step ? 'bg-[#181A1F]' : 'bg-[#181A1F]/10'
              }`}
            />
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {step === 1 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BUILDING_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-3 rounded-xl text-left text-[12px] font-semibold border transition-all cursor-pointer ${
                    category === cat
                      ? 'bg-[#181A1F] text-white border-[#181A1F]'
                      : 'bg-[#FAF9F7] text-[#181A1F] border-[#181A1F]/10 hover:bg-[#F2F0EC]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#5B606A]">
                  Building Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={44}
                  placeholder={`e.g. Velvet ${category}`}
                  className="w-full px-3.5 py-2.5 text-[13px] rounded-xl border border-[#181A1F]/15 bg-[#FAF9F7] focus:bg-white focus:outline-none focus:border-[#9D7CF4]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#5B606A]">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  maxLength={180}
                  placeholder="Describe the atmosphere, music, or hangout vibe..."
                  className="w-full px-3.5 py-2.5 text-[13px] rounded-xl border border-[#181A1F]/15 bg-[#FAF9F7] focus:bg-white focus:outline-none focus:border-[#9D7CF4] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#5B606A]">
                    Accent Color
                  </label>
                  <div className="flex items-center gap-2">
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setAccentColor(hex)}
                        className={`w-8 h-8 rounded-lg border-2 flex items-center justify-center cursor-pointer transition-transform ${
                          accentColor === hex ? 'border-[#181A1F] scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      >
                        {accentColor === hex && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#5B606A]">
                    Visibility
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setVisibility('PUBLIC')}
                      className={`py-2 px-3 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        visibility === 'PUBLIC'
                          ? 'bg-[#181A1F] text-white border-[#181A1F]'
                          : 'bg-[#FAF9F7] text-[#181A1F] border-[#181A1F]/12'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      PUBLIC
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibility('PRIVATE')}
                      className={`py-2 px-3 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        visibility === 'PRIVATE'
                          ? 'bg-[#181A1F] text-white border-[#181A1F]'
                          : 'bg-[#FAF9F7] text-[#181A1F] border-[#181A1F]/12'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      PRIVATE
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MAIN_BUILDING_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setMainPresetId(preset.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      mainPresetId === preset.id
                        ? 'bg-[#181A1F] text-white border-[#181A1F]'
                        : 'bg-[#FAF9F7] text-[#181A1F] border-[#181A1F]/12 hover:bg-[#F2F0EC]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-bold">{preset.label}</span>
                      <span className="text-[11px] font-mono opacity-80">
                        {preset.width}m × {preset.depth}m
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-1 ${
                        mainPresetId === preset.id ? 'text-white/75' : 'text-[#5B606A]'
                      }`}
                    >
                      {preset.areaSqm} m² base · Cap {preset.defaultBuildingCapacity} · Up to{' '}
                      {preset.maxConnectedSpaces} connected spaces ({preset.maxTotalSqm} m² max)
                    </p>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#5B606A]">
                  Footprint Shape — Result: {dims.width}m × {dims.depth}m ({dims.width * dims.depth} m²)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {SHAPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setShape(opt.id)}
                      className={`py-2 rounded-xl border text-[12px] font-semibold cursor-pointer ${
                        shape === opt.id
                          ? 'bg-[#9D7CF4] text-white border-[#9D7CF4]'
                          : 'bg-[#FAF9F7] text-[#181A1F] border-[#181A1F]/12'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-2.5">
              {FIRST_CONFIG_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFirstConfig(opt.id)}
                  className={`w-full p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                    firstConfig === opt.id
                      ? 'bg-[#181A1F] text-white border-[#181A1F]'
                      : 'bg-[#FAF9F7] text-[#181A1F] border-[#181A1F]/12 hover:bg-[#F2F0EC]'
                  }`}
                >
                  <Layers className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-[13px] font-bold">{opt.label}</div>
                    <div
                      className={`text-[11px] ${
                        firstConfig === opt.id ? 'text-white/75' : 'text-[#5B606A]'
                      }`}
                    >
                      {opt.desc}
                    </div>
                  </div>
                </button>
              ))}
              <p className="text-[11px] text-[#5B606A] px-1">
                Every newly created building starts as an open interior with zero forced walls or partitions. You decide where walls, columns, doors, and furniture go.
              </p>
            </div>
          )}

          {step === 5 && (
            <div className="rounded-2xl border border-[#181A1F]/12 bg-[#FAF9F7] overflow-hidden">
              <div className="h-3 w-full" style={{ backgroundColor: accentColor }} />
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[16px] font-bold text-[#181A1F]">
                    {name.trim() || `${category} Venue`}
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-800">
                    STARTS IN BUILDING MODE
                  </span>
                </div>
                <p className="text-[12px] text-[#454952]">
                  {description.trim() || `A custom ${category.toLowerCase()} space.`}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#181A1F]/10 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-white border border-[#181A1F]/8">
                    <div className="text-[#5B606A]">Category</div>
                    <div className="font-semibold text-[#181A1F]">{category}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#181A1F]/8">
                    <div className="text-[#5B606A]">Visibility</div>
                    <div className="font-semibold text-[#181A1F]">{visibility}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#181A1F]/8">
                    <div className="text-[#5B606A]">Main Space</div>
                    <div className="font-semibold text-[#181A1F]">
                      {dims.width}m × {dims.depth}m ({activePreset.label})
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#181A1F]/8">
                    <div className="text-[#5B606A]">Default Capacity</div>
                    <div className="font-semibold text-[#181A1F]">
                      {activePreset.defaultBuildingCapacity} visitors
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#181A1F]/8">
                    <div className="text-[#5B606A]">Expansion Cap</div>
                    <div className="font-semibold text-[#181A1F]">
                      Up to {activePreset.maxConnectedSpaces} rooms / {activePreset.maxTotalSqm} m²
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#181A1F]/8">
                    <div className="text-[#5B606A]">Publishing</div>
                    <div className="font-semibold text-[#181A1F]">Manual GO LIVE</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#181A1F]/10 bg-[#FAF9F7]">
          <button
            type="button"
            onClick={() => (step === 1 ? onClose() : setStep((s) => (s - 1) as 1 | 2 | 3 | 4 | 5))}
            className="px-3.5 py-2 rounded-xl border border-[#181A1F]/14 bg-white text-[#181A1F] text-[12px] font-semibold hover:bg-[#F3F1ED] cursor-pointer flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {step === 1 ? 'Cancel' : 'Back'}
          </button>

          {step < 5 ? (
            <button
              type="button"
              disabled={!canProceed}
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4 | 5)}
              className="px-4 py-2 rounded-xl bg-[#181A1F] text-white text-[12px] font-semibold hover:bg-[#2C2F36] disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
            >
              Continue
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGenerate}
              className="px-4 py-2 rounded-xl bg-[#181A1F] text-white text-[12px] font-semibold hover:bg-[#2C2F36] cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#F28FB1]" />
              Generate &amp; Enter Editor
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
