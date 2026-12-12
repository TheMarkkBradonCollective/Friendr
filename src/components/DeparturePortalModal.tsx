import React, { useMemo, useState } from 'react';
import {
  Building2,
  Compass,
  DoorOpen,
  Edit3,
  Globe,
  Lock,
  Plus,
  Radio,
  Search,
  Settings2,
  Users,
  X,
} from 'lucide-react';
import {
  canAccessPrivateBuilding,
  getUserBuildingRole,
  hasBuildingPermission,
} from '../data/buildingEngine';
import {
  BUILDING_CATEGORIES,
  BuildingCategory,
  PlayerBuildingRecord,
} from '../data/friendrTypes';

export type DepartureTab = 'public' | 'private' | 'my' | 'create';

interface DeparturePortalModalProps {
  open: boolean;
  initialTab?: DepartureTab;
  sessionId: string;
  buildings: Record<string, PlayerBuildingRecord>;
  getBuildingOccupancy: (buildingId: string) => number;
  onClose: () => void;
  onVisitBuilding: (building: PlayerBuildingRecord) => void;
  onEditBuilding: (building: PlayerBuildingRecord, forceOfflineFirst: boolean) => void;
  onManageBuilding: (buildingId: string) => void;
  onPublishBuildingLive: (buildingId: string) => void;
  onTakeBuildingOffline: (buildingId: string) => void;
  onRequestPrivateAccess: (buildingId: string) => void;
  onOpenCreateWizard: () => void;
}

function fmtOccupancy(count: number, cap: number): string {
  const c = String(Math.max(0, count)).padStart(2, '0');
  const m = String(Math.max(1, cap)).padStart(2, '0');
  return `${c}/${m}`;
}

export const DeparturePortalModal: React.FC<DeparturePortalModalProps> = ({
  open,
  initialTab = 'public',
  sessionId,
  buildings,
  getBuildingOccupancy,
  onClose,
  onVisitBuilding,
  onEditBuilding,
  onManageBuilding,
  onPublishBuildingLive,
  onTakeBuildingOffline,
  onRequestPrivateAccess,
  onOpenCreateWizard,
}) => {
  const [tab, setTab] = useState<DepartureTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<BuildingCategory | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'popular' | 'recent' | 'occupied'>('popular');
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [privateLookupQuery, setPrivateLookupQuery] = useState('');
  const [confirmOfflineEditId, setConfirmOfflineEditId] = useState<string | null>(null);

  const allBuildings = useMemo(() => Object.values(buildings), [buildings]);

  const publicBuildings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBuildings
      .filter((b) => b.status === 'LIVE' && b.visibility === 'PUBLIC')
      .filter((b) => (categoryFilter === 'ALL' ? true : b.category === categoryFilter))
      .filter((b) => {
        if (!q) return true;
        return (
          b.name.toLowerCase().includes(q) ||
          b.ownerName.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'occupied') {
          return getBuildingOccupancy(b.id) - getBuildingOccupancy(a.id);
        }
        if (sortBy === 'recent') {
          return (b.publishedAt || b.updatedAt) - (a.publishedAt || a.updatedAt);
        }
        return (b.visitCount || 0) - (a.visitCount || 0);
      });
  }, [allBuildings, categoryFilter, getBuildingOccupancy, searchQuery, sortBy]);

  const authorizedPrivateBuildings = useMemo(() => {
    return allBuildings
      .filter((b) => b.visibility === 'PRIVATE' && canAccessPrivateBuilding(b, sessionId))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [allBuildings, sessionId]);

  const privateExactMatch = useMemo(() => {
    const q = privateLookupQuery.trim().toLowerCase();
    if (q.length < 2) return null;
    // Only reveal exact name or exact owner handle match so private listings stay protected
    return (
      allBuildings.find(
        (b) =>
          b.visibility === 'PRIVATE' &&
          !canAccessPrivateBuilding(b, sessionId) &&
          (b.name.toLowerCase() === q || b.ownerHandle.toLowerCase() === q),
      ) || null
    );
  }, [allBuildings, privateLookupQuery, sessionId]);

  const myBuildings = useMemo(() => {
    return allBuildings
      .filter((b) => {
        const role = getUserBuildingRole(b, sessionId);
        return role === 'owner' || role === 'co-owner' || role === 'builder';
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [allBuildings, sessionId]);

  if (!open) return null;

  const selectedBuilding = selectedBuildingId ? buildings[selectedBuildingId] || null : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#181A1F]/45 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-[#FFFFFF] border border-[#181A1F]/12 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#181A1F]/10 bg-[#FAF9F7]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#181A1F] text-white flex items-center justify-center">
              <DoorOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[#181A1F]">
                Main Front Doors — Destinations
              </h2>
              <p className="text-[11px] text-[#5B606A]">
                Travel to live player buildings or create your own location
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B606A] hover:bg-[#181A1F]/8 hover:text-[#181A1F] transition-colors cursor-pointer"
            aria-label="Close destinations"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Exact PDF Departure Choices */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 py-3 border-b border-[#181A1F]/8 bg-white">
          <button
            type="button"
            onClick={() => {
              setTab('public');
              setSelectedBuildingId(null);
            }}
            className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-[12px] font-semibold border transition-all cursor-pointer ${
              tab === 'public'
                ? 'bg-[#181A1F] text-white border-[#181A1F]'
                : 'bg-[#FAF9F7] text-[#181A1F] border-[#181A1F]/10 hover:bg-[#F3F1ED]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Public locations
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('private');
              setSelectedBuildingId(null);
            }}
            className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-[12px] font-semibold border transition-all cursor-pointer ${
              tab === 'private'
                ? 'bg-[#181A1F] text-white border-[#181A1F]'
                : 'bg-[#FAF9F7] text-[#181A1F] border-[#181A1F]/10 hover:bg-[#F3F1ED]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Private locations
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('my');
              setSelectedBuildingId(null);
            }}
            className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-[12px] font-semibold border transition-all cursor-pointer ${
              tab === 'my'
                ? 'bg-[#181A1F] text-white border-[#181A1F]'
                : 'bg-[#FAF9F7] text-[#181A1F] border-[#181A1F]/10 hover:bg-[#F3F1ED]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            My locations
            {myBuildings.length > 0 && (
              <span className="ml-0.5 text-[10px] opacity-75">({myBuildings.length})</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCreateWizard();
            }}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-[12px] font-semibold border border-[#F28FB1]/50 bg-[#FFF2F7] text-[#181A1F] hover:bg-[#FFE5EF] transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#D94F84]" />
            Create a location
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Building Info Drawer when inspecting a public/private card */}
          {selectedBuilding && (
            <div className="rounded-2xl border border-[#181A1F]/14 bg-[#FAF9F7] overflow-hidden shadow-sm">
              <div
                className="h-3 w-full"
                style={{ backgroundColor: selectedBuilding.accentColor || '#F28FB1' }}
              />
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[16px] font-bold text-[#181A1F]">
                      {selectedBuilding.name}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-[#181A1F]/8 text-[#181A1F]">
                      {selectedBuilding.category}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700">
                      {selectedBuilding.status}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#5B606A]">
                    Owner: <span className="font-medium text-[#181A1F]">{selectedBuilding.ownerName}</span> ({selectedBuilding.ownerHandle}) ·{' '}
                    {selectedBuilding.spaces.length} {selectedBuilding.spaces.length === 1 ? 'space' : 'spaces'} ·{' '}
                    {fmtOccupancy(getBuildingOccupancy(selectedBuilding.id), selectedBuilding.totalCapacity)} visitors
                  </p>
                  <p className="text-[12px] text-[#3B3F47] pt-0.5">
                    {selectedBuilding.description || 'Custom player-built destination.'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedBuildingId(null)}
                    className="px-3 py-2 rounded-xl text-[12px] font-medium border border-[#181A1F]/12 bg-white text-[#181A1F] hover:bg-[#F3F1ED] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onVisitBuilding(selectedBuilding);
                      onClose();
                    }}
                    className="px-4 py-2 rounded-xl text-[12px] font-semibold bg-[#181A1F] text-white hover:bg-[#2C2F36] cursor-pointer flex items-center gap-1.5"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    VISIT
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: PUBLIC LOCATIONS */}
          {tab === 'public' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#7A808C] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search live public locations by name, owner, or category..."
                    className="w-full pl-9 pr-3 py-2 text-[12px] rounded-xl border border-[#181A1F]/12 bg-[#FAF9F7] focus:bg-white focus:outline-none focus:border-[#9D7CF4]"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as BuildingCategory | 'ALL')}
                  className="px-3 py-2 text-[12px] rounded-xl border border-[#181A1F]/12 bg-[#FAF9F7] text-[#181A1F] focus:outline-none"
                >
                  <option value="ALL">All categories</option>
                  {BUILDING_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'popular' | 'recent' | 'occupied')}
                  className="px-3 py-2 text-[12px] rounded-xl border border-[#181A1F]/12 bg-[#FAF9F7] text-[#181A1F] focus:outline-none"
                >
                  <option value="popular">Popular</option>
                  <option value="recent">Recent</option>
                  <option value="occupied">Occupied Now</option>
                </select>
              </div>

              {publicBuildings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#181A1F]/15 p-8 text-center space-y-2 bg-[#FAF9F7]/60">
                  <Globe className="w-7 h-7 text-[#9D7CF4] mx-auto opacity-75" />
                  <p className="text-[13px] font-semibold text-[#181A1F]">
                    No live public locations match yet
                  </p>
                  <p className="text-[12px] text-[#5B606A] max-w-md mx-auto">
                    Create a club, cafe, gallery, or penthouse and click GO LIVE to list it here for all visitors.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCreateWizard();
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181A1F] text-white text-[12px] font-semibold hover:bg-[#2C2F36] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create a location
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {publicBuildings.map((b) => {
                    const occ = getBuildingOccupancy(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedBuildingId(b.id)}
                        className="text-left rounded-2xl border border-[#181A1F]/10 bg-white hover:border-[#9D7CF4]/55 hover:shadow-md transition-all overflow-hidden cursor-pointer flex flex-col"
                      >
                        <div
                          className="h-2 w-full"
                          style={{ backgroundColor: b.accentColor || '#F28FB1' }}
                        />
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-[14px] font-bold text-[#181A1F] leading-snug">
                                {b.name}
                              </h3>
                              <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700">
                                LIVE
                              </span>
                            </div>
                            <p className="text-[11px] text-[#5B606A]">
                              {b.category} · by {b.ownerName}
                            </p>
                            <p className="text-[12px] text-[#454952] line-clamp-2">
                              {b.description || 'Player-built venue.'}
                            </p>
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-[#181A1F]/8 text-[11px] text-[#5B606A]">
                            <span className="flex items-center gap-1 font-semibold text-[#181A1F]">
                              <Users className="w-3.5 h-3.5 text-[#9D7CF4]" />
                              {fmtOccupancy(occ, b.totalCapacity)}
                            </span>
                            <span>
                              {b.spaces.length} {b.spaces.length === 1 ? 'room' : 'rooms'} · Tap for info
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PRIVATE LOCATIONS */}
          {tab === 'private' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#181A1F]/10 bg-[#FAF9F7] p-3.5 space-y-2">
                <p className="text-[12px] font-semibold text-[#181A1F]">
                  Request Access to a Private Location
                </p>
                <p className="text-[11px] text-[#5B606A]">
                  Private venues are never exposed publicly. Enter an exact building name or owner handle to request entry.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={privateLookupQuery}
                    onChange={(e) => setPrivateLookupQuery(e.target.value)}
                    placeholder="Exact building name or @ownerhandle..."
                    className="flex-1 px-3 py-2 text-[12px] rounded-xl border border-[#181A1F]/12 bg-white focus:outline-none focus:border-[#9D7CF4]"
                  />
                </div>
                {privateExactMatch && (
                  <div className="mt-2 p-3 rounded-xl bg-white border border-[#181A1F]/10 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[12px] font-semibold text-[#181A1F]">
                        {privateExactMatch.name}
                      </p>
                      <p className="text-[11px] text-[#5B606A]">
                        Private · Owner: {privateExactMatch.ownerName}
                      </p>
                    </div>
                    {privateExactMatch.accessRequests.some(
                      (r) => r.userId === sessionId && r.status === 'pending',
                    ) ? (
                      <span className="text-[11px] font-semibold text-[#7A808C] px-3 py-1.5 rounded-lg bg-[#FAF9F7]">
                        Pending Approval
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRequestPrivateAccess(privateExactMatch.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#181A1F] text-white text-[11px] font-semibold hover:bg-[#2C2F36] cursor-pointer"
                      >
                        Request Access
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#5B606A]">
                  Your Authorized Private Locations ({authorizedPrivateBuildings.length})
                </h3>
                {authorizedPrivateBuildings.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#181A1F]/14 p-6 text-center text-[12px] text-[#5B606A]">
                    No private locations authorized yet. Invited, approved, or owned private venues appear here.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {authorizedPrivateBuildings.map((b) => {
                      const occ = getBuildingOccupancy(b.id);
                      const isLive = b.status === 'LIVE';
                      return (
                        <div
                          key={b.id}
                          className="rounded-2xl border border-[#181A1F]/10 bg-white overflow-hidden flex flex-col"
                        >
                          <div
                            className="h-2 w-full"
                            style={{ backgroundColor: b.accentColor || '#9D7CF4' }}
                          />
                          <div className="p-4 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[14px] font-bold text-[#181A1F]">{b.name}</span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  isLive
                                    ? 'bg-emerald-500/15 text-emerald-700'
                                    : 'bg-[#181A1F]/8 text-[#5B606A]'
                                }`}
                              >
                                {b.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#5B606A]">
                              {b.category} · Owner: {b.ownerName} · {fmtOccupancy(occ, b.totalCapacity)}
                            </p>
                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onVisitBuilding(b);
                                  onClose();
                                }}
                                disabled={!isLive && !hasBuildingPermission(b, sessionId, 'structuralEditing')}
                                className="px-3.5 py-1.5 rounded-lg bg-[#181A1F] text-white text-[11px] font-semibold hover:bg-[#2C2F36] disabled:opacity-40 cursor-pointer"
                              >
                                {isLive ? 'VISIT' : 'ENTER DRAFT'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: MY LOCATIONS */}
          {tab === 'my' && (
            <div className="space-y-3">
              {myBuildings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#181A1F]/15 p-8 text-center space-y-2 bg-[#FAF9F7]/60">
                  <Building2 className="w-7 h-7 text-[#F28FB1] mx-auto" />
                  <p className="text-[13px] font-semibold text-[#181A1F]">
                    You haven&apos;t created any buildings yet
                  </p>
                  <p className="text-[12px] text-[#5B606A]">
                    Build a nightclub, rooftop lounge, gallery, restaurant, or private loft and publish it live.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCreateWizard();
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181A1F] text-white text-[12px] font-semibold hover:bg-[#2C2F36] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create your first location
                  </button>
                </div>
              ) : (
                myBuildings.map((b) => {
                  const occ = getBuildingOccupancy(b.id);
                  const role = getUserBuildingRole(b, sessionId);
                  const canPublish = hasBuildingPermission(b, sessionId, 'publishing');
                  const canEdit =
                    hasBuildingPermission(b, sessionId, 'structuralEditing') ||
                    hasBuildingPermission(b, sessionId, 'furnitureEditing');
                  const isLive = b.status === 'LIVE';
                  const awaitingConfirm = confirmOfflineEditId === b.id;

                  return (
                    <div
                      key={b.id}
                      className="rounded-2xl border border-[#181A1F]/12 bg-white overflow-hidden"
                    >
                      <div
                        className="h-2 w-full"
                        style={{ backgroundColor: b.accentColor || '#F28FB1' }}
                      />
                      <div className="p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-[15px] font-bold text-[#181A1F]">{b.name}</h3>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                                  isLive
                                    ? 'bg-emerald-500/15 text-emerald-700'
                                    : b.status === 'SAVED'
                                      ? 'bg-[#7ED0F5]/25 text-[#14597A]'
                                      : 'bg-amber-500/15 text-amber-800'
                                }`}
                              >
                                {b.status}
                              </span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#181A1F]/8 text-[#181A1F]">
                                {b.visibility}
                              </span>
                              <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#9D7CF4]/12 text-[#5B3FD1] capitalize">
                                {role}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#5B606A] mt-0.5">
                              {b.category} · {b.spaces.length} {b.spaces.length === 1 ? 'space' : 'spaces'} ·{' '}
                              {fmtOccupancy(occ, b.totalCapacity)} visitors · {b.versions.length} saved versions
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onVisitBuilding(b);
                                onClose();
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#181A1F] text-white text-[11px] font-semibold hover:bg-[#2C2F36] cursor-pointer"
                            >
                              Visit
                            </button>

                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isLive) {
                                    setConfirmOfflineEditId(b.id);
                                  } else {
                                    onEditBuilding(b, false);
                                    onClose();
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg border border-[#181A1F]/14 bg-[#FAF9F7] text-[#181A1F] text-[11px] font-semibold hover:bg-[#F1EFEA] cursor-pointer flex items-center gap-1"
                              >
                                <Edit3 className="w-3 h-3" />
                                Edit
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onManageBuilding(b.id);
                              }}
                              className="px-3 py-1.5 rounded-lg border border-[#181A1F]/14 bg-white text-[#181A1F] text-[11px] font-semibold hover:bg-[#FAF9F7] cursor-pointer flex items-center gap-1"
                            >
                              <Settings2 className="w-3 h-3" />
                              Manage
                            </button>

                            {canPublish &&
                              (isLive ? (
                                <button
                                  type="button"
                                  onClick={() => onTakeBuildingOffline(b.id)}
                                  className="px-3 py-1.5 rounded-lg border border-red-500/30 bg-red-50 text-red-700 text-[11px] font-semibold hover:bg-red-100 cursor-pointer"
                                >
                                  Take Offline
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onPublishBuildingLive(b.id)}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 cursor-pointer flex items-center gap-1"
                                >
                                  <Radio className="w-3 h-3" />
                                  GO LIVE
                                </button>
                              ))}
                          </div>
                        </div>

                        {awaitingConfirm && (
                          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <p className="text-[11px] text-amber-950">
                              <strong>Live building edit notice:</strong> Going offline for editing will close entry and safely return current visitors to the Main Lobby until you click <strong>GO LIVE</strong> again.
                            </p>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setConfirmOfflineEditId(null)}
                                className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-[11px] font-semibold text-amber-900 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmOfflineEditId(null);
                                  onEditBuilding(b, true);
                                  onClose();
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Confirm Go Offline &amp; Edit
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
