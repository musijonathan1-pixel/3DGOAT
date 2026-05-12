import React, { useState, useCallback } from 'react';
import { Scene } from './components/Scene';
import { CustomizationState, ModelPart, MaterialConfig } from './types';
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
  MousePointer2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const DEFAULT_STATE: CustomizationState = {
  parts: [],
  backgroundColor: '#0f172a',
  environmentIntensity: 1,
  oscillationIntensity: 0.5,
  rotationSpeed: 0.5,
  modelScale: 1,
};

const DEFAULT_MODEL_URL = "/model.fbx"; // Sube tu archivo FBX como 'model.fbx' a la raíz

export default function App() {
  const [modelUrl, setModelUrl] = useState<string | null>(DEFAULT_MODEL_URL);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [state, setState] = useState<CustomizationState>(DEFAULT_STATE);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'parts' | 'scene'>('parts');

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

  const handleTextureUpload = (event: React.ChangeEvent<HTMLInputElement>, partId: string) => {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      updatePartConfig(partId, { textureUrl: url });
    }
  };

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
          name: p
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
    <div className="flex h-screen w-full bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ x: -400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -400, opacity: 0 }}
            className="absolute left-0 top-0 h-full w-[400px] z-50 bg-slate-900/40 backdrop-blur-xl border-r border-slate-800 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Box className="w-8 h-8 text-blue-500" />
                <h1 className="text-xl font-bold tracking-tight">3D Pro Kit</h1>
              </div>
              <button 
                onClick={() => setIsSidebarOpen(false)}
                className="p-2 hover:bg-slate-800 rounded-full transition-colors"
                id="close-sidebar"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-800 px-4">
              <button 
                onClick={() => setActiveTab('parts')}
                className={`py-3 px-4 text-sm font-medium transition-colors relative ${activeTab === 'parts' ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Model Parts
                {activeTab === 'parts' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />}
              </button>
              <button 
                onClick={() => setActiveTab('scene')}
                className={`py-3 px-4 text-sm font-medium transition-colors relative ${activeTab === 'scene' ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Scene
                {activeTab === 'scene' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />}
              </button>
            </div>

            {/* Content Container */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-thin scrollbar-thumb-slate-700">
              {activeTab === 'parts' ? (
                <>
                  {/* Model Upload Section */}
                  {!modelUrl && (
                    <div className="space-y-4">
                      <div className="p-8 border-2 border-dashed border-slate-700 rounded-2xl flex flex-col items-center justify-center gap-4 hover:border-blue-500/50 transition-colors group relative">
                        <div className="p-4 bg-slate-800 rounded-2xl group-hover:bg-blue-500/10 transition-colors">
                          <Upload className="w-8 h-8 text-slate-400 group-hover:text-blue-500" />
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-slate-200">Upload FBX Model</p>
                          <p className="text-sm text-slate-500 mt-1">Drag and drop or click to browse</p>
                        </div>
                        <input 
                          type="file" 
                          accept=".fbx" 
                          onChange={handleModelUpload}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}

                  {modelUrl && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                          <Layers className="w-3 h-3" /> Model Parts Found
                        </span>
                        <button 
                          onClick={() => {
                            setModelUrl(null);
                            setSelectedPartId(null);
                            setState(prev => ({ ...prev, parts: [] }));
                          }}
                          className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                          id="reset-model"
                        >
                          <Trash2 className="w-3 h-3" /> Clear
                        </button>
                      </div>

                      {/* Part List */}
                      <div className="grid grid-cols-1 gap-2">
                        {state.parts.length === 0 ? (
                          <div className="p-4 bg-slate-800/30 rounded-xl text-center text-xs text-slate-500 border border-slate-800/50 italic">
                            Loading parts or no parts found...
                          </div>
                        ) : (
                          state.parts.map((part) => (
                            <button
                              key={part.id}
                              onClick={() => setSelectedPartId(part.id)}
                              className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                                selectedPartId === part.id 
                                  ? 'bg-blue-500/10 border-blue-500/50 text-blue-100 shadow-lg shadow-blue-500/5' 
                                  : 'bg-slate-800/50 border-slate-700 hover:border-slate-600 text-slate-400'
                              }`}
                            >
                              <span className="text-sm font-medium truncate max-w-[200px]">{part.name}</span>
                              <div className="flex items-center gap-2">
                               <div className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: part.config.color }} />
                               <ChevronRight className="w-4 h-4" />
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* Part Config */}
                  {selectedPart && (
                    <motion.div 
                      key={selectedPart.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6 pt-6 border-t border-slate-800"
                    >
                      <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                        <Settings2 className="w-4 h-4 text-blue-400" />
                        Customizing: <span className="text-blue-400">{selectedPart.name}</span>
                      </h3>

                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-slate-400 flex items-center gap-2">
                            <Palette className="w-3 h-3" /> Material Color
                          </label>
                          <div className="flex gap-4 items-center">
                            <input 
                              type="color" 
                              value={selectedPart.config.color}
                              onChange={(e) => updatePartConfig(selectedPart.id, { color: e.target.value })}
                              className="w-12 h-12 rounded-lg bg-slate-800 border-none cursor-pointer"
                              id="part-color-input"
                            />
                            <input 
                              type="text"
                              value={selectedPart.config.color}
                              onChange={(e) => updatePartConfig(selectedPart.id, { color: e.target.value })}
                              className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-400">Roughness</label>
                            <input 
                              type="range" 
                              min="0" max="1" step="0.01"
                              value={selectedPart.config.roughness}
                              onChange={(e) => updatePartConfig(selectedPart.id, { roughness: parseFloat(e.target.value) })}
                              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-400">Metalness</label>
                            <input 
                              type="range" 
                              min="0" max="1" step="0.01"
                              value={selectedPart.config.metalness}
                              onChange={(e) => updatePartConfig(selectedPart.id, { metalness: parseFloat(e.target.value) })}
                              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-medium text-slate-400 flex items-center gap-2">
                            <ImageIcon className="w-3 h-3" /> Texture / Pattern
                          </label>
                          <div className="relative group">
                            <div className="p-4 bg-slate-800 border border-slate-700 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-blue-500/50 transition-colors overflow-hidden">
                              {selectedPart.config.textureUrl ? (
                                <img src={selectedPart.config.textureUrl} alt="Pattern" className="w-full h-24 object-cover rounded-lg" />
                              ) : (
                                <>
                                  <Upload className="w-6 h-6 text-slate-500" />
                                  <span className="text-xs text-slate-500">Apply Texture</span>
                                </>
                              )}
                              <input 
                                type="file" 
                                accept="image/*" 
                                onChange={(e) => handleTextureUpload(e, selectedPart.id)}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                              />
                            </div>
                            {selectedPart.config.textureUrl && (
                              <button 
                                onClick={() => updatePartConfig(selectedPart.id, { textureUrl: undefined })}
                                className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full text-white shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                id="remove-texture"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </>
              ) : (
                <div className="space-y-8">
                  <div className="space-y-4">
                    <label className="text-xs font-medium text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Palette className="w-3 h-3" /> Environment Color
                    </label>
                    <div className="flex gap-4 items-center">
                      <input 
                        type="color" 
                        value={state.backgroundColor}
                        onChange={(e) => setState(prev => ({ ...prev, backgroundColor: e.target.value }))}
                        className="w-12 h-12 rounded-lg bg-slate-800 border-none cursor-pointer"
                        id="bg-color-input"
                      />
                      <input 
                        type="text"
                        value={state.backgroundColor}
                        onChange={(e) => setState(prev => ({ ...prev, backgroundColor: e.target.value }))}
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Lighting Intensity</label>
                      <span className="text-xs text-blue-400 font-mono">{state.environmentIntensity.toFixed(1)}x</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" max="2" step="0.1"
                      value={state.environmentIntensity}
                      onChange={(e) => setState(prev => ({ ...prev, environmentIntensity: parseFloat(e.target.value) }))}
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                  </div>

                  <div className="pt-6 border-t border-slate-800 space-y-6">
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Model Behavior</h4>
                    
                    <div className="space-y-4 text-xs font-medium text-slate-400">
                      <div className="flex justify-between">
                        <span>Floating Intensity</span>
                        <span className="text-blue-400">{(state.oscillationIntensity * 10).toFixed(0)}%</span>
                      </div>
                      <input 
                        type="range" min="0" max="2" step="0.05"
                        value={state.oscillationIntensity}
                        onChange={(e) => setState(prev => ({ ...prev, oscillationIntensity: parseFloat(e.target.value) }))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none accent-blue-500"
                      />
                    </div>

                    <div className="space-y-4 text-xs font-medium text-slate-400">
                      <div className="flex justify-between">
                        <span>Rotation Velocity</span>
                        <span className="text-blue-400">{(state.rotationSpeed * 10).toFixed(0)}%</span>
                      </div>
                      <input 
                        type="range" min="0" max="2" step="0.05"
                        value={state.rotationSpeed}
                        onChange={(e) => setState(prev => ({ ...prev, rotationSpeed: parseFloat(e.target.value) }))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none accent-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="p-6 border-t border-slate-800 grid grid-cols-1 gap-3">
              <button 
                onClick={() => {
                  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
                  const downloadAnchorNode = document.createElement('a');
                  downloadAnchorNode.setAttribute("href",     dataStr);
                  downloadAnchorNode.setAttribute("download", "kit_config.json");
                  document.body.appendChild(downloadAnchorNode);
                  downloadAnchorNode.click();
                  downloadAnchorNode.remove();
                }}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 active:scale-95"
                id="download-config"
              >
                <Download className="w-4 h-4" /> Export Configuration
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Viewport */}
      <main className="flex-1 relative">
        <Scene 
          modelUrl={modelUrl}
          state={state}
          onPartSelected={setSelectedPartId}
          onModelLoaded={onModelLoaded}
          onError={setLoadError}
        />

        {loadError && (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-red-900/80 backdrop-blur border border-red-500 p-6 rounded-2xl text-center max-w-md z-50">
            <Trash2 className="w-8 h-8 text-red-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-red-100">Loading Error</h2>
            <p className="text-sm text-red-200/70 mt-2 mb-4">{loadError}</p>
            <button 
              onClick={() => { setModelUrl(null); setLoadError(null); }}
              className="px-6 py-2 bg-red-500 hover:bg-red-400 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Try Another File
            </button>
          </div>
        )}

        {/* Floating Controls */}
        <div className="absolute top-6 left-6 flex items-center gap-3">
          {!isSidebarOpen && (
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl hover:bg-slate-800 transition-all active:scale-90"
              id="open-sidebar"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>

        {/* Viewport Overlay Info */}
        <div className="absolute bottom-10 right-10 pointer-events-none text-right">
          <div className="flex flex-col items-end gap-1">
            <span className="text-4xl font-bold tracking-tighter text-slate-100/50">PREVIEW</span>
            <span className="text-xs font-mono text-slate-400 flex items-center gap-2">
              <MousePointer2 className="w-3 h-3" /> CLICK MESH TO SELECT PART
            </span>
          </div>
        </div>

        {/* Help tooltip */}
        {!modelUrl && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-slate-900/80 backdrop-blur border border-slate-800 px-6 py-4 rounded-3xl text-center space-y-2 max-w-sm">
              <Upload className="w-8 h-8 text-blue-500 mx-auto" />
              <h2 className="text-xl font-bold">Start Customizing</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Upload your FBX model in the sidebar to begin editing materials and applying patterns.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
