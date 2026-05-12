import React, { useState, useCallback, useRef } from 'react';
import { Scene } from './components/Scene';
import { CustomizationState, ModelPart, MaterialConfig, Asset } from './types';
import { 
  Upload, 
  Settings2, 
  Layers, 
  Palette, 
  Box, 
  ChevronRight, 
  ChevronLeft,
  Image as ImageIcon,
  Download,
  Trash2,
  MousePointer2,
  Maximize,
  Move,
  RotateCw,
  Plus,
  GripVertical,
  Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const DEFAULT_STATE: CustomizationState = {
  parts: [],
  backgroundColor: '#020617',
  environmentIntensity: 1.2,
  oscillationIntensity: 0.3,
  rotationSpeed: 0.2,
  modelScale: 1,
  assets: []
};

const DEFAULT_MODEL_URL = null; 

export default function App() {
  const [modelUrl, setModelUrl] = useState<string | null>(DEFAULT_MODEL_URL);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [state, setState] = useState<CustomizationState>(DEFAULT_STATE);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(true);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'parts' | 'scene'>('parts');
  const assetInputRef = useRef<HTMLInputElement>(null);

  const handleModelUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setLoadError(null);
      const url = URL.createObjectURL(file);
      setModelUrl(url);
      setSelectedPartId(null);
      setState(prev => ({ ...prev, parts: [] }));
    }
  };

  const handleAssetUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      Array.from(files).forEach((file: File) => {
        const url = URL.createObjectURL(file);
        const newAsset: Asset = {
          id: Math.random().toString(36).substr(2, 9),
          url,
          name: file.name
        };
        setState(prev => ({
          ...prev,
          assets: [...(prev.assets || []), newAsset]
        }));
      });
    }
  };

  const handleTextureUpload = (event: React.ChangeEvent<HTMLInputElement>, partId: string) => {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      updatePartConfig(partId, { 
        textureUrl: url,
        textureScale: 1,
        textureOffsetX: 0,
        textureOffsetY: 0,
        textureRotation: 0
      });
    }
  };

  const handleTextureDropped = useCallback((partId: string, fileOrUrl: File | string) => {
    const url = typeof fileOrUrl === 'string' ? fileOrUrl : URL.createObjectURL(fileOrUrl);
    setSelectedPartId(partId);
    setActiveTab('parts');
    updatePartConfig(partId, { 
      textureUrl: url,
      textureScale: 1,
      textureOffsetX: 0,
      textureOffsetY: 0,
      textureRotation: 0
    });
  }, []);

  const handlePartDoubleClicked = useCallback((partId: string) => {
    setSelectedPartId(partId);
    setActiveTab('parts');
  }, []);

  const onModelLoaded = useCallback((parts: string[]) => {
    setState(prev => ({
      ...prev,
      parts: parts.map(p => ({
        id: p,
        name: p,
        config: {
          color: '#ffffff',
          roughness: 0.5,
          metalness: 0.1,
          name: p,
          textureScale: 1,
          textureOffsetX: 0,
          textureOffsetY: 0,
          textureRotation: 0
        }
      }))
    }));
  }, []);

  const updatePartConfig = (partId: string, updates: Partial<MaterialConfig>) => {
    setState(prev => ({
      ...prev,
      parts: prev.parts.map(p => 
        p.id === partId 
          ? { ...p, config: { ...p.config, ...updates } } 
          : p
      )
    }));
  };

  const selectedPart = state.parts.find(p => p.id === selectedPartId);

  return (
    <div className="relative h-screen w-full bg-slate-950 text-slate-100 overflow-hidden font-sans selection:bg-amber-500/30">
      {/* Background 3D Engine Layer - ABSOLUTE FULLVIEW */}
      <div className="absolute inset-0 z-0">
        <Scene 
          modelUrl={modelUrl}
          state={state}
          onPartSelected={setSelectedPartId}
          onPartDoubleClicked={handlePartDoubleClicked}
          onTextureDropped={handleTextureDropped}
          onModelLoaded={onModelLoaded}
          onError={setLoadError}
        />
      </div>

      {/* Branding Header Area */}
      <div className="absolute top-0 left-0 right-0 z-20 p-6 flex justify-between items-center pointer-events-none">
        <div className="flex items-center gap-4 pointer-events-auto">
          {!isLeftSidebarOpen && (
            <button 
              onClick={() => setIsLeftSidebarOpen(true)}
              className="p-3 bg-slate-900/80 backdrop-blur-md border border-white/10 rounded-xl shadow-2xl hover:bg-slate-800 transition-all active:scale-95"
            >
              <ChevronRight className="w-5 h-5 text-amber-500" />
            </button>
          )}
          <div className="bg-slate-900/80 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/10 shadow-2xl flex items-center gap-3">
             <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center text-black">
                <Activity className="w-5 h-5" />
             </div>
             <div>
               <h1 className="text-lg font-black tracking-tighter uppercase leading-none italic">MUSIGOAT</h1>
               <p className="text-[10px] text-amber-500 font-bold tracking-[0.2em] uppercase mt-0.5">3D PRO KIT CUSTOMIZER</p>
             </div>
          </div>
        </div>

        <div className="flex items-center gap-4 pointer-events-auto">
           {!isRightSidebarOpen && (
            <button 
              onClick={() => setIsRightSidebarOpen(true)}
              className="p-3 bg-slate-900/80 backdrop-blur-md border border-white/10 rounded-xl shadow-2xl hover:bg-slate-800 transition-all active:scale-95"
            >
              <ChevronLeft className="w-5 h-5 text-amber-500" />
            </button>
          )}
        </div>
      </div>

      {/* Interface Layer */}
      <div className="relative z-10 h-full w-full flex justify-between pointer-events-none overflow-hidden pb-6">
        
        {/* LEFT SIDEBAR: PARTS & SCENE */}
        <AnimatePresence>
          {isLeftSidebarOpen && (
            <motion.div 
              initial={{ x: -400, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -400, opacity: 0 }}
              className="pointer-events-auto h-full w-[380px] bg-slate-950/80 backdrop-blur-2xl border-r border-white/5 flex flex-col shadow-[20px_0_40px_rgba(0,0,0,0.5)] relative m-4 rounded-3xl overflow-hidden"
            >
              {/* Header */}
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-slate-900/40">
                <div className="flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-amber-500" />
                  <h2 className="text-xs font-bold tracking-[0.1em] uppercase text-slate-300">Editor Configuration</h2>
                </div>
                <button 
                  onClick={() => setIsLeftSidebarOpen(false)}
                  className="p-1.5 hover:bg-slate-800 rounded-lg transition-colors text-slate-500"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-white/5 px-2 bg-slate-900/20">
                {(['parts', 'scene'] as const).map((tab) => (
                  <button 
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 py-4 text-[10px] font-black uppercase tracking-widest transition-all relative ${activeTab === tab ? 'text-amber-500' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    {tab === 'parts' ? 'Model Parts' : 'Environment'}
                    {activeTab === tab && <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500" />}
                  </button>
                ))}
              </div>

              {/* Sidebar Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-hide">
                {activeTab === 'parts' ? (
                  <>
                    {!modelUrl ? (
                      <div className="p-8 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center gap-4 hover:border-amber-500/30 transition-all bg-slate-900/30 group cursor-pointer relative">
                         <div className="p-4 bg-amber-500/10 rounded-2xl group-hover:bg-amber-500/20 transition-colors text-amber-500">
                            <Upload className="w-8 h-8" />
                          </div>
                          <div className="text-center">
                            <p className="font-bold text-slate-200">START PROJECT</p>
                            <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider">Drag FBX file here</p>
                          </div>
                          <input type="file" accept=".fbx" onChange={handleModelUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                            <Layers className="w-3 h-3" /> Structures Detected
                          </span>
                           <button onClick={() => { setModelUrl(null); setSelectedPartId(null); setState(prev => ({ ...prev, parts: [] })); }} className="text-[10px] font-bold text-red-400/80 hover:text-red-400 flex items-center gap-1 uppercase tracking-wider">
                            <Trash2 className="w-3 h-3" /> Reset
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-1.5">
                          {state.parts.map((part) => (
                            <button
                              key={part.id}
                              onClick={() => setSelectedPartId(part.id)}
                              className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                                selectedPartId === part.id 
                                  ? 'bg-amber-500/10 border-amber-500/50 text-amber-50 shadow-[0_0_20px_rgba(251,191,36,0.1)]' 
                                  : 'bg-slate-900/40 border-white/5 hover:border-white/10 text-slate-400'
                              }`}
                            >
                              <span className="text-[11px] font-bold tracking-tight truncate max-w-[180px] uppercase">{part.name}</span>
                              <div className="flex items-center gap-2">
                                <div className="w-3.5 h-3.5 rounded-sm shadow-inner" style={{ backgroundColor: part.config.color }} />
                                <ChevronRight className={`w-3.5 h-3.5 transition-transform ${selectedPartId === part.id ? 'translate-x-1 text-amber-500' : ''}`} />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <AnimatePresence mode="wait">
                      {selectedPart && activeTab === 'parts' && (
                        <motion.div 
                          key={selectedPart.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="pt-6 border-t border-white/5 space-y-6"
                        >
                          <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 flex items-center gap-3">
                             <Palette className="w-4 h-4 text-amber-500" />
                             <div>
                               <p className="text-[9px] font-black text-amber-500 uppercase tracking-widest leading-none">Editing Material</p>
                               <p className="text-xs font-bold text-slate-200 mt-1 truncate">{selectedPart.name}</p>
                             </div>
                          </div>

                          {/* Controls */}
                          <div className="space-y-5">
                            <div className="space-y-3">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Base Color</label>
                              <div className="flex gap-2">
                                <input type="color" value={selectedPart.config.color} onChange={(e) => updatePartConfig(selectedPart.id, { color: e.target.value })} className="w-10 h-10 rounded-lg bg-slate-900 border-white/10 cursor-pointer p-1" />
                                <input type="text" value={selectedPart.config.color} onChange={(e) => updatePartConfig(selectedPart.id, { color: e.target.value })} className="flex-1 bg-slate-900/50 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-amber-500" />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Roughness</label>
                                <input type="range" min="0" max="1" step="0.01" value={selectedPart.config.roughness} onChange={(e) => updatePartConfig(selectedPart.id, { roughness: parseFloat(e.target.value) })} className="w-full h-1 bg-slate-800 rounded-full appearance-none accent-amber-500 cursor-pointer" />
                              </div>
                              <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Metallic</label>
                                <input type="range" min="0" max="1" step="0.01" value={selectedPart.config.metalness} onChange={(e) => updatePartConfig(selectedPart.id, { metalness: parseFloat(e.target.value) })} className="w-full h-1 bg-slate-800 rounded-full appearance-none accent-amber-500 cursor-pointer" />
                              </div>
                            </div>

                            <div className="space-y-3">
                               <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Applied Graphic</label>
                               {selectedPart.config.textureUrl ? (
                                 <div className="relative group rounded-2xl overflow-hidden border border-amber-500/30">
                                   <img src={selectedPart.config.textureUrl} className="w-full h-32 object-cover" />
                                   <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
                                      <p className="text-[9px] font-black uppercase text-white tracking-widest">Active Pattern</p>
                                   </div>
                                    <button onClick={() => updatePartConfig(selectedPart.id, { textureUrl: undefined })} className="absolute top-2 right-2 p-2 bg-red-500/80 backdrop-blur rounded-lg text-white shadow-xl hover:bg-red-500 transition-colors pointer-events-auto">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                 </div>
                               ) : (
                                 <div className="p-10 border border-white/5 rounded-2xl bg-slate-900/30 flex flex-col items-center justify-center gap-2 text-slate-600 relative group hover:border-amber-500/20 transition-all">
                                    <ImageIcon className="w-6 h-6 mb-1 text-slate-700" />
                                    <p className="text-[9px] font-black uppercase tracking-tighter">No texture applied</p>
                                    <p className="text-[8px] uppercase tracking-widest text-slate-800">Drop asset here</p>
                                    <input type="file" accept="image/*" onChange={(e) => handleTextureUpload(e, selectedPart.id)} className="absolute inset-0 opacity-0 cursor-pointer" />
                                 </div>
                                )}
                            </div>

                            {selectedPart.config.textureUrl && (
                              <div className="space-y-4 pt-4 border-t border-white/5">
                                <div className="space-y-4">
                                   {[
                                     { label: 'Scale', icon: Maximize, key: 'textureScale', min: 0.1, max: 5, step: 0.01 },
                                     { label: 'X Pos', icon: Move, key: 'textureOffsetX', min: -1, max: 1, step: 0.01 },
                                     { label: 'Y Pos', icon: Move, key: 'textureOffsetY', min: -1, max: 1, step: 0.01 },
                                     { label: 'Rotate', icon: RotateCw, key: 'textureRotation', min: 0, max: 360, step: 1 }
                                   ].map((ctrl) => (
                                      <div key={ctrl.label} className="space-y-2">
                                        <div className="flex justify-between items-center text-[10px] font-bold">
                                          <label className="text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                            <ctrl.icon className="w-3 h-3" /> {ctrl.label}
                                          </label>
                                          <span className="text-amber-500 font-mono">
                                            {((selectedPart.config as any)[ctrl.key] ?? (ctrl.key === 'textureScale' ? 1 : 0)).toFixed(2)}
                                            {ctrl.label === 'Rotate' ? '°' : ''}
                                          </span>
                                        </div>
                                        <input 
                                          type="range" min={ctrl.min} max={ctrl.max} step={ctrl.step}
                                          value={(selectedPart.config as any)[ctrl.key] ?? (ctrl.key === 'textureScale' ? 1 : 0)}
                                          onChange={(e) => updatePartConfig(selectedPart.id, { [ctrl.key]: parseFloat(e.target.value) })}
                                          className="w-full h-0.5 bg-slate-800 rounded-full appearance-none accent-amber-500 cursor-pointer"
                                        />
                                      </div>
                                   ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                ) : (
                  <div className="space-y-8">
                     {/* Scene Tab Content (Environment Controls) */}
                     <div className="space-y-6">
                        <div className="space-y-4">
                           <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Background</label>
                            <div className="flex gap-2">
                              <input type="color" value={state.backgroundColor} onChange={(e) => setState(prev => ({ ...prev, backgroundColor: e.target.value }))} className="w-10 h-10 rounded-lg bg-slate-900 border-white/10 cursor-pointer p-1" />
                              <input type="text" value={state.backgroundColor} onChange={(e) => setState(prev => ({ ...prev, backgroundColor: e.target.value }))} className="flex-1 bg-slate-900/50 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-amber-500" />
                            </div>
                        </div>

                        {[
                          { label: 'Lighting Intensity', key: 'environmentIntensity', min: 0, max: 3, step: 0.1 },
                          { label: 'Floating Motion', key: 'oscillationIntensity', min: 0, max: 2, step: 0.05 },
                          { label: 'Auto Rotation', key: 'rotationSpeed', min: 0, max: 2, step: 0.05 },
                          { label: 'Model Scale', key: 'modelScale', min: 0.5, max: 2, step: 0.05 },
                        ].map((env) => (
                           <div key={env.label} className="space-y-3">
                              <div className="flex justify-between items-center text-[10px] font-bold">
                                <label className="text-slate-500 uppercase tracking-widest">{env.label}</label>
                                <span className="text-amber-500 font-mono">{(state as any)[env.key].toFixed(1)}</span>
                              </div>
                              <input type="range" min={env.min} max={env.max} step={env.step} value={(state as any)[env.key]} onChange={(e) => setState(prev => ({ ...prev, [env.key]: parseFloat(e.target.value) }))} className="w-full h-1 bg-slate-800 rounded-full appearance-none accent-amber-500 cursor-pointer" />
                           </div>
                        ))}
                     </div>
                  </div>
                )}
              </div>

              {/* Sidebar Footer */}
              <div className="p-5 border-t border-white/5 bg-slate-900/40">
                <button 
                  onClick={() => {
                    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
                    const downloadAnchorNode = document.createElement('a');
                    downloadAnchorNode.setAttribute("href",     dataStr);
                    downloadAnchorNode.setAttribute("download", "musigoat_config.json");
                    document.body.appendChild(downloadAnchorNode);
                    downloadAnchorNode.click();
                    downloadAnchorNode.remove();
                  }}
                  className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-black rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all shadow-xl shadow-amber-500/20 active:scale-95 flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" /> Save Project
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* RIGHT SIDEBAR: ASSET LIBRARY */}
        <AnimatePresence>
          {isRightSidebarOpen && (
            <motion.div 
              initial={{ x: 400, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 400, opacity: 0 }}
              className="pointer-events-auto h-full w-[320px] bg-slate-950/80 backdrop-blur-2xl border-l border-white/5 flex flex-col shadow-[-20px_0_40px_rgba(0,0,0,0.5)] relative m-4 rounded-3xl overflow-hidden"
            >
              {/* Header */}
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-slate-900/40">
                 <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-amber-500" />
                  <h2 className="text-xs font-bold tracking-[0.1em] uppercase text-slate-300">Asset Library</h2>
                </div>
                <button onClick={() => setIsRightSidebarOpen(false)} className="p-1.5 hover:bg-slate-800 rounded-lg transition-colors text-slate-500">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Library Actions */}
              <div className="p-4 border-b border-white/5 bg-slate-900/20">
                <button 
                  onClick={() => assetInputRef.current?.click()}
                  className="w-full py-3 border border-dashed border-amber-500/30 hover:border-amber-500/60 rounded-xl flex items-center justify-center gap-2 text-amber-500/80 hover:text-amber-500 transition-all active:scale-98"
                >
                  <Plus className="w-4 h-4" /> 
                  <span className="text-[10px] font-black uppercase tracking-widest">Add Sponsors/Logos</span>
                </button>
                <input ref={assetInputRef} type="file" multiple accept="image/*" onChange={handleAssetUpload} className="hidden" />
              </div>

              {/* Assets Grid */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                 {!state.assets || state.assets.length === 0 ? (
                   <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3 opacity-30">
                      <ImageIcon className="w-10 h-10 text-slate-700" />
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">No assets uploaded</p>
                   </div>
                 ) : (
                   <div className="grid grid-cols-2 gap-3">
                      {state.assets.map((asset) => (
                        <motion.div
                          key={asset.id}
                          layoutId={asset.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', asset.url);
                          }}
                          className="aspect-square bg-slate-900 border border-white/5 rounded-xl overflow-hidden relative group cursor-grab active:cursor-grabbing hover:border-amber-500/40 transition-all"
                        >
                           <img src={asset.url} alt={asset.name} className="w-full h-full object-contain p-2" />
                           <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-end p-2 transition-opacity pointer-events-none text-white">
                              <p className="text-[8px] font-black uppercase truncate">{asset.name}</p>
                           </div>
                           <button 
                             onClick={(e) => { e.stopPropagation(); setState(prev => ({ ...prev, assets: prev.assets?.filter(a => a.id !== asset.id) })); }}
                             className="absolute top-1 right-1 p-1 bg-red-500/80 rounded-md text-white opacity-0 group-hover:opacity-100 transition-opacity"
                           >
                             <Trash2 className="w-2.5 h-2.5" />
                           </button>
                           <div className="absolute top-1 left-1 opacity-40 group-hover:opacity-100 text-slate-500 pointer-events-none">
                              <GripVertical className="w-3 h-3" />
                           </div>
                        </motion.div>
                      ))}
                   </div>
                 )}
              </div>

              <div className="p-4 bg-slate-900/60 border-t border-white/5">
                 <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl text-[9px] text-slate-500 font-bold uppercase tracking-widest leading-relaxed">
                    <MousePointer2 className="w-3 h-3 text-amber-500" />
                    <span>Drag and drop assets onto the model</span>
                 </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Center Messages / Overlays */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none z-20">
         {loadError && (
            <div className="pointer-events-auto bg-slate-950/90 backdrop-blur-2xl border-2 border-red-500/50 p-10 rounded-[32px] text-center max-w-sm shadow-[0_0_80px_rgba(239,68,68,0.2)]">
              <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-2xl font-black italic">ERROR IN TRACK</h2>
              <p className="text-xs text-slate-400 mt-2 mb-8 leading-relaxed font-bold uppercase tracking-widest">{loadError}</p>
              <button onClick={() => { setModelUrl(null); setLoadError(null); }} className="w-full py-4 bg-red-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all hover:bg-red-400">RETRY SYSTEM</button>
            </div>
         )}

         {!modelUrl && !loadError && (
            <div className="bg-slate-950/40 backdrop-blur-xl border border-white/10 px-12 py-10 rounded-[40px] text-center space-y-6 max-w-md shadow-2xl animate-in fade-in zoom-in duration-500">
              <div className="w-20 h-20 bg-amber-500/10 rounded-[30px] flex items-center justify-center mx-auto border border-amber-500/20 relative">
                <Upload className="w-10 h-10 text-amber-500" />
                <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute -inset-2 border border-amber-500/20 rounded-[35px] pointer-events-none" />
              </div>
              <div>
                <h2 className="text-3xl font-black tracking-tighter italic">LOAD DESIGN ENGINE</h2>
                <p className="text-[10px] text-amber-500/60 font-black tracking-[0.3em] uppercase mt-1">Ready for performance</p>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed font-medium uppercase tracking-wide px-4">
                Please upload your .FBX model (Jersey, Shorts, Kit) to initialize the 3D customization studio.
              </p>
            </div>
         )}
      </div>

      {/* Floating Instructions Banner (Bottom Right) */}
      <div className="absolute bottom-8 right-8 z-30 pointer-events-none">
         <div className="flex flex-col items-end gap-3">
             <div className="bg-slate-900/60 backdrop-blur border border-white/5 py-4 px-6 rounded-2xl flex items-center gap-5 shadow-2xl pointer-events-auto hover:bg-slate-800/80 transition-all">
                <div className="flex flex-col items-end">
                   <span className="text-[8px] font-black text-amber-500 uppercase tracking-[0.3em]">Precision Tool</span>
                   <span className="text-xs font-bold text-slate-400 italic">Double-click to Focus</span>
                </div>
                <div className="w-px h-6 bg-white/10" />
                <div className="flex items-center gap-3 text-slate-200">
                  <div className="flex items-center gap-1.5 p-1.5 bg-slate-800 rounded-lg border border-white/5">
                    <div className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-pulse" />
                    <span className="text-[9px] font-black uppercase tracking-widest">Live Engine</span>
                  </div>
                </div>
             </div>
             <p className="text-8xl font-black text-white/[0.03] italic tracking-tighter select-none -mb-6 mr-4 opacity-10">GOAT</p>
         </div>
      </div>
    </div>
  );
}

