import React, { useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Layers,
  Scan,
  MapPin,
  Sparkles,
  Info,
  Upload,
  Glasses,
  ChevronDown,
} from 'lucide-react';
import { InteriorScanMode, RoomData, RoomType, SiteConfig } from '../../types';
import { resolveAssetUrl } from '../../services/assetResolver';
import { formatHexColor } from '../../utils/color';

interface RoomsTabProps {
  config: SiteConfig;
  onChange: (next: SiteConfig) => void;
  onPreviewScan?: (roomKey: string) => void;
}

const ICON_OPTIONS = [
  { value: 'shuttle-space', label: 'Roket / Hangar' },
  { value: 'diagram-project', label: 'Köprü / Cowork' },
  { value: 'mug-hot', label: 'Kafe / Sosyal' },
  { value: 'restroom', label: 'WC / Bakım' },
  { value: 'bolt', label: 'Enerji / Makine' },
  { value: 'circle-play', label: 'VR / Yaratım' },
  { value: 'boxes-stacked', label: 'Depo / Lojistik' },
  { value: 'crown', label: 'Köşk / Komuta' },
  { value: 'eye', label: 'Seyir / Gözlem' },
  { value: 'graduation-cap', label: 'Derslik / Akademi' },
];

const ROOM_TYPE_OPTIONS: { value: RoomType; label: string }[] = [
  { value: 'hangar', label: 'Hangar' },
  { value: 'kopru', label: 'Köprü / Cowork' },
  { value: 'kafe', label: 'Kafe' },
  { value: 'wc', label: 'Islak Alan (WC)' },
  { value: 'makine', label: 'Makine Dairesi' },
  { value: 'tanitim', label: 'Tanıtım / VR Kabini' },
  { value: 'kiler', label: 'Kiler / Depo' },
  { value: 'kosk', label: 'Köşk' },
  { value: 'seyir', label: 'Seyir Odası' },
  { value: 'sinif', label: 'Derslik / Sınıf' },
];

const SCAN_MODES: { value: InteriorScanMode; label: string; desc: string }[] = [
  { value: 'procedural', label: 'Prosedürel 3D', desc: 'Yerleşik kod tabanlı 3D oda simülasyonu' },
  { value: 'glb', label: '3D Tarama (.GLB/.GLTF)', desc: 'LiDAR / Polycam / Scaniverse 3D mesh taraması' },
  { value: 'panorama360', label: '360° Panorama', desc: 'Insta360 / Ricoh Theta equirectangular fotoğraf' },
  { value: 'embed', label: 'Harici Sanal Tur', desc: 'Matterport / Kuula / Polycam iframe bağlantısı' },
];

function slugifyRoomId(input: string): string {
  return input
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export const RoomsTab: React.FC<RoomsTabProps> = ({ config, onChange, onPreviewScan }) => {
  const roomKeys = Object.keys(config.rooms);
  const [selectedKey, setSelectedKey] = useState<string>(roomKeys[0] || '');
  const [newRoomName, setNewRoomName] = useState('');
  const [newFeature, setNewFeature] = useState('');
  const [newDoor, setNewDoor] = useState('');
  const [showScanGuide, setShowScanGuide] = useState(false);
  const localScanInputRef = useRef<HTMLInputElement>(null);

  const activeRoom: RoomData | undefined = config.rooms[selectedKey];

  const handleLocalScanTest = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeRoom) return;
    const blobUrl = URL.createObjectURL(file);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.glb') || lower.endsWith('.gltf')) {
      updateRoom({
        ...activeRoom,
        scan: { ...(activeRoom.scan || { mode: 'glb' }), mode: 'glb', glbUrl: blobUrl },
      });
    } else {
      updateRoom({
        ...activeRoom,
        scan: { ...(activeRoom.scan || { mode: 'panorama360' }), mode: 'panorama360', panoramaUrl: blobUrl },
      });
    }
    e.target.value = '';
  };

  const updateRoom = (updated: RoomData) => {
    onChange({
      ...config,
      rooms: {
        ...config.rooms,
        [selectedKey]: updated,
      },
    });
  };

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const baseSlug = slugifyRoomId(newRoomName) || `sektor_${roomKeys.length + 1}`;
    let finalKey = baseSlug;
    let counter = 2;
    while (config.rooms[finalKey]) {
      finalKey = `${baseSlug}_${counter}`;
      counter++;
    }

    const created: RoomData = {
      id: finalKey,
      title: newRoomName.trim() ? newRoomName.trim().toUpperCase() : `YENİ SEKTÖR ${roomKeys.length + 1}`,
      subtitle: 'Yeni Akademi Bölümü',
      badgeIcon: 'graduation-cap',
      pos: { x: 0, y: 1.0, z: 0 },
      size: { x: 4.0, y: 2.0, z: 3.0 },
      color: '#06b6d4',
      capacity: '20 Kişi',
      doors: [],
      desc: 'Bu sektör için açıklama metnini buradan düzenleyebilirsiniz.',
      features: ['Akıllı Ekran'],
      img: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80',
      type: 'sinif',
      visible: true,
      scan: { mode: 'procedural' },
    };

    onChange({
      ...config,
      rooms: {
        ...config.rooms,
        [finalKey]: created,
      },
    });
    setSelectedKey(finalKey);
    setNewRoomName('');
  };

  const handleDeleteRoom = (keyToDelete: string) => {
    if (roomKeys.length <= 1) {
      alert('Gemide en az bir aktif sektör kalmalıdır.');
      return;
    }
    const target = config.rooms[keyToDelete];
    if (!window.confirm(`"${target?.title || keyToDelete}" sektörünü silmek istediğinize emin misiniz?`)) {
      return;
    }

    const nextRooms = { ...config.rooms };
    delete nextRooms[keyToDelete];

    const nextDoors = config.doorConnections.filter(
      (c) => c.from !== keyToDelete && c.to !== keyToDelete
    );

    onChange({
      ...config,
      rooms: nextRooms,
      doorConnections: nextDoors,
    });

    const remainingKeys = Object.keys(nextRooms);
    setSelectedKey(remainingKeys[0] || '');
  };

  const handleAddFeature = () => {
    if (!activeRoom || !newFeature.trim()) return;
    updateRoom({
      ...activeRoom,
      features: [...activeRoom.features, newFeature.trim()],
    });
    setNewFeature('');
  };

  const handleRemoveFeature = (idx: number) => {
    if (!activeRoom) return;
    updateRoom({
      ...activeRoom,
      features: activeRoom.features.filter((_, i) => i !== idx),
    });
  };

  const handleAddDoor = () => {
    if (!activeRoom || !newDoor.trim()) return;
    updateRoom({
      ...activeRoom,
      doors: [...(activeRoom.doors || []), newDoor.trim()],
    });
    setNewDoor('');
  };

  const handleRemoveDoor = (idx: number) => {
    if (!activeRoom) return;
    updateRoom({
      ...activeRoom,
      doors: (activeRoom.doors || []).filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Sol Kolon: Sektör Listesi */}
      <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="font-orbitron font-bold text-xs text-cyan-300 tracking-wider">
            GEMİ SEKTÖRLERİ ({roomKeys.length})
          </h2>
        </div>

        <form onSubmit={handleAddRoom} className="flex gap-2">
          <input
            type="text"
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            placeholder="Yeni sektör adı..."
            className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs text-slate-100"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ekle</span>
          </button>
        </form>

        <div className="space-y-1.5 max-h-[62vh] overflow-y-auto pr-1">
          {roomKeys.map((key) => {
            const room = config.rooms[key];
            const isSelected = key === selectedKey;
            const scanMode = room.scan?.mode || 'procedural';
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedKey(key)}
                className={`w-full text-left p-2.5 rounded-lg border transition flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-500/15 border-cyan-400 text-cyan-100'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                    style={{ backgroundColor: formatHexColor(room.color) }}
                  />
                  <div className="min-w-0">
                    <div className="font-mono font-bold text-xs truncate">{room.title}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {key} • {scanMode}
                    </div>
                  </div>
                </div>
                {room.visible === false && <EyeOff className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sağ Kolon: Seçili Oda Editörü */}
      {activeRoom ? (
        <div className="lg:col-span-8 space-y-5">
          {/* Temel Bilgiler */}
          <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-orbitron font-bold text-sm text-cyan-300">{activeRoom.title}</h3>
                <p className="text-xs font-mono text-slate-400">Anahtar ID: {selectedKey}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateRoom({ ...activeRoom, visible: activeRoom.visible === false })}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 cursor-pointer ${
                    activeRoom.visible === false
                      ? 'border-slate-700 bg-slate-800 text-slate-300'
                      : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                  }`}
                >
                  {activeRoom.visible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{activeRoom.visible === false ? 'Gizli' : 'Sahnede Görünür'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteRoom(selectedKey)}
                  className="px-3 py-1.5 rounded-lg border border-red-500/40 bg-red-950/40 hover:bg-red-900/50 text-red-300 text-xs font-mono flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Sil</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Sektör Başlığı</label>
                <input
                  type="text"
                  value={activeRoom.title}
                  onChange={(e) => updateRoom({ ...activeRoom, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Alt Başlık</label>
                <input
                  type="text"
                  value={activeRoom.subtitle}
                  onChange={(e) => updateRoom({ ...activeRoom, subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Kapasite / Etiket</label>
                <input
                  type="text"
                  value={activeRoom.capacity}
                  onChange={(e) => updateRoom({ ...activeRoom, capacity: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1">İkon</label>
                  <select
                    value={activeRoom.badgeIcon}
                    onChange={(e) => updateRoom({ ...activeRoom, badgeIcon: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs text-slate-100"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1">Tema Rengi</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formatHexColor(activeRoom.color)}
                      onChange={(e) => updateRoom({ ...activeRoom, color: e.target.value })}
                      className="h-9 w-12 rounded bg-slate-950 border border-slate-700 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formatHexColor(activeRoom.color)}
                      onChange={(e) => updateRoom({ ...activeRoom, color: e.target.value })}
                      className="w-full px-2 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-100"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Oda Simülasyon Tipi</label>
                <select
                  value={activeRoom.type}
                  onChange={(e) => updateRoom({ ...activeRoom, type: e.target.value as RoomType })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100"
                >
                  {ROOM_TYPE_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Kapak Fotoğrafı URL</label>
                <input
                  type="text"
                  value={activeRoom.img}
                  onChange={(e) => updateRoom({ ...activeRoom, img: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs font-mono text-slate-100"
                />
              </div>

              {activeRoom.img && (
                <div className="sm:col-span-2">
                  <img
                    src={resolveAssetUrl(activeRoom.img, config.hosting.assetBaseUrl)}
                    alt={activeRoom.title}
                    className="w-full h-32 object-cover rounded-lg border border-slate-800 bg-slate-950"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs font-mono text-slate-400 mb-1">Açıklama</label>
                <textarea
                  rows={3}
                  value={activeRoom.desc}
                  onChange={(e) => updateRoom({ ...activeRoom, desc: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100 text-sm"
                />
              </div>
            </div>

            {/* Donanım Özellikleri ve Kapılar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-2">Donanım Özellikleri</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newFeature}
                    onChange={(e) => setNewFeature(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddFeature())}
                    placeholder="Özellik ekle..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-cyan-300 cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeRoom.features.map((feat, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs flex items-center gap-1.5 text-slate-200"
                    >
                      <span>{feat}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeature(idx)}
                        className="text-slate-500 hover:text-red-400 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-2">Bağlantılı Kapılar (=)</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newDoor}
                    onChange={(e) => setNewDoor(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddDoor())}
                    placeholder="Örn: Köprü (Sol =)"
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleAddDoor}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-amber-300 cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(activeRoom.doors || []).map((door, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 rounded bg-amber-950/30 border border-amber-500/30 text-xs flex items-center gap-1.5 text-amber-200"
                    >
                      <span>{door}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveDoor(idx)}
                        className="text-amber-400/60 hover:text-red-400 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 3D Konum ve Boyutlar */}
          <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <MapPin className="w-4 h-4 text-cyan-400" />
              <h3 className="font-orbitron font-bold text-xs text-cyan-300">3D GEMİ İÇİ KONUM &amp; BOYUT</h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs font-mono">
              {(['x', 'y', 'z'] as const).map((axis) => (
                <div key={`pos-${axis}`}>
                  <label className="block text-slate-400 mb-1">Konum {axis.toUpperCase()}</label>
                  <input
                    type="number"
                    step="0.5"
                    value={activeRoom.pos[axis]}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        pos: { ...activeRoom.pos, [axis]: parseFloat(e.target.value) || 0 },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
                  />
                </div>
              ))}
              {(['x', 'y', 'z'] as const).map((axis) => (
                <div key={`size-${axis}`}>
                  <label className="block text-slate-400 mb-1">Boyut {axis.toUpperCase()}</label>
                  <input
                    type="number"
                    step="0.2"
                    min="0.5"
                    value={activeRoom.size[axis]}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        size: { ...activeRoom.size, [axis]: parseFloat(e.target.value) || 1 },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* İç Mekan Tarama Kaynağı */}
          <section className="rounded-xl border border-indigo-500/30 bg-slate-900/70 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Scan className="w-4 h-4 text-indigo-400" />
                <div>
                  <h3 className="font-orbitron font-bold text-xs text-indigo-300">
                    İÇ MEKAN TARAMA KAYNAĞI (3D / 360° / EMBED)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Mekanı taradığınızda ilgili dosyayı buraya bağlayabilirsiniz. Göreli yollar CDN ayarınızı otomatik kullanır.
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-mono text-emerald-200 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Canlı Görüntüleyici Aktif</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SCAN_MODES.map((m) => {
                const currentMode = activeRoom.scan?.mode || 'procedural';
                const active = currentMode === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() =>
                      updateRoom({
                        ...activeRoom,
                        scan: { ...(activeRoom.scan || { mode: 'procedural' }), mode: m.value },
                      })
                    }
                    className={`p-3 rounded-lg border text-left transition cursor-pointer ${
                      active
                        ? 'bg-indigo-500/20 border-indigo-400 text-indigo-100'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-mono font-bold flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{m.label}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">{m.desc}</div>
                  </button>
                );
              })}
            </div>

            {(activeRoom.scan?.mode || 'procedural') === 'glb' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono text-slate-400 mb-1">
                    3D Tarama Dosya Yolu (.glb / .gltf — Draco destekli)
                  </label>
                  <input
                    type="text"
                    value={activeRoom.scan?.glbUrl || ''}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        scan: { ...(activeRoom.scan || { mode: 'glb' }), glbUrl: e.target.value },
                      })
                    }
                    placeholder="scans/hangar.glb veya https://assets.teknosanat.com/hangar.glb"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1">Ölçek (Scale)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.01"
                    value={activeRoom.scan?.scale ?? 1}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        scan: {
                          ...(activeRoom.scan || { mode: 'glb' }),
                          scale: parseFloat(e.target.value) || 1,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-100"
                  />
                </div>
              </div>
            )}

            {(activeRoom.scan?.mode || 'procedural') === 'panorama360' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono text-slate-400 mb-1">
                    360° Equirectangular Görsel (.jpg / .webp)
                  </label>
                  <input
                    type="text"
                    value={activeRoom.scan?.panoramaUrl || ''}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        scan: { ...(activeRoom.scan || { mode: 'panorama360' }), panoramaUrl: e.target.value },
                      })
                    }
                    placeholder="scans/hangar-360.webp"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1">Başlangıç Açısı (Yaw°)</label>
                  <input
                    type="number"
                    step="5"
                    value={activeRoom.scan?.initialYaw ?? 0}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        scan: {
                          ...(activeRoom.scan || { mode: 'panorama360' }),
                          initialYaw: parseFloat(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-100"
                  />
                </div>
              </div>
            )}

            {(activeRoom.scan?.mode || 'procedural') === 'embed' && (
              <div className="pt-2">
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Harici Sanal Tur URL (Polycam / Matterport / Kuula / Luma)
                </label>
                <input
                  type="url"
                  value={activeRoom.scan?.embedUrl || ''}
                  onChange={(e) =>
                    updateRoom({
                      ...activeRoom,
                      scan: { ...(activeRoom.scan || { mode: 'embed' }), embedUrl: e.target.value },
                    })
                  }
                  placeholder="https://poly.cam/capture/..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-100"
                />
              </div>
            )}

            {/* Hızlı Test & Önizleme Araçları */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800 text-xs font-mono">
              <button
                type="button"
                onClick={() => localScanInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Lokal Dosya ile Hemen Test Et (.glb / 360°)</span>
              </button>
              <input
                ref={localScanInputRef}
                type="file"
                accept=".glb,.gltf,.jpg,.jpeg,.png,.webp"
                onChange={handleLocalScanTest}
                className="hidden"
              />

              <button
                type="button"
                onClick={() =>
                  updateRoom({
                    ...activeRoom,
                    scan: { ...(activeRoom.scan || { mode: 'glb' }), mode: 'glb', glbUrl: 'scans/sample_room_scan.glb' },
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-indigo-300 cursor-pointer"
              >
                Örnek 3D Tarama (.glb) Dene
              </button>

              <button
                type="button"
                onClick={() =>
                  updateRoom({
                    ...activeRoom,
                    scan: {
                      ...(activeRoom.scan || { mode: 'panorama360' }),
                      mode: 'panorama360',
                      panoramaUrl: 'scans/sample_360_panorama.png',
                    },
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 cursor-pointer"
              >
                Örnek 360° Panorama Dene
              </button>

              {onPreviewScan && (
                <button
                  type="button"
                  onClick={() => onPreviewScan(selectedKey)}
                  className="ml-auto px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Glasses className="w-3.5 h-3.5" />
                  <span>Bu Odayı Taramada Önizle</span>
                </button>
              )}
            </div>

            <div className="rounded-lg bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400">
              <button
                type="button"
                onClick={() => setShowScanGuide((v) => !v)}
                className="w-full p-3 flex items-center justify-between text-left cursor-pointer hover:text-slate-200"
              >
                <span className="flex items-center gap-2 font-mono text-cyan-300">
                  <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Gerçek Mekan Tarama Rehberi (LiDAR .GLB / 360° / Embed)</span>
                </span>
                <ChevronDown className={`w-4 h-4 transition-transform ${showScanGuide ? 'rotate-180' : ''}`} />
              </button>
              {showScanGuide && (
                <div className="px-3 pb-3 space-y-1.5 border-t border-slate-800/80 pt-2.5 leading-relaxed">
                  <div>
                    <strong>1. 3D Mesh (.glb — Draco destekli):</strong> iPhone/iPad Pro (Polycam, Scaniverse) taramalarını{' '}
                    <code>.glb</code> olarak dışa aktarın. Dosyayı <code>public/scans/</code> klasörüne veya CDN sunucunuza koyup yolu{' '}
                    <code>scans/hangar.glb</code> şeklinde yazın.
                  </div>
                  <div>
                    <strong>2. 360° Panorama:</strong> Insta360 / Ricoh Theta ile 2:1 equirectangular <code>.webp</code> veya{' '}
                    <code>.jpg</code> çekip <code>scans/hangar-360.webp</code> olarak bağlayın.
                  </div>
                  <div>
                    <strong>3. Harici Embed:</strong> Polycam, Matterport veya Kuula paylaşım linkini doğrudan yapıştırın.
                  </div>
                  <div className="text-amber-300/90">
                    Not: "Lokal Dosya ile Hemen Test Et" geçici <code>blob:</code> adresi üretir (yalnızca bu oturumda geçerlidir). Kalıcı yayın için dosyayı <code>public/scans/</code> klasörüne veya CDN'e yükleyin.
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="lg:col-span-8 p-8 rounded-xl border border-slate-800 bg-slate-900/50 text-center text-slate-400 font-mono text-sm">
          Düzenlemek için soldan bir sektör seçin veya yeni sektör ekleyin.
        </div>
      )}
    </div>
  );
};
