import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls, FBXLoader } from 'three-stdlib';
import { CustomizationState, MaterialConfig } from '../types';

interface SceneProps {
  modelUrl: string | null;
  state: CustomizationState;
  onPartSelected: (partId: string) => void;
  onModelLoaded: (parts: string[]) => void;
  onError?: (message: string) => void;
}

export const Scene: React.FC<SceneProps> = ({ modelUrl, state, onPartSelected, onModelLoaded, onError }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const stateRef = useRef(state);
  const modelMetaRef = useRef<{ maxDim: number; height: number; targetSize: number }>({ maxDim: 1, height: 1, targetSize: 0.8 });

  // Keep stateRef synced
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!containerRef.current) return;
    
    // ... Initialize Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(stateRef.current.backgroundColor);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      45,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 5); // Vista frontal directa
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting - Studio Setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1);
    mainLight.position.set(2, 4, 6);
    scene.add(mainLight);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.5);
    backLight.position.set(-2, -4, -6);
    scene.add(backLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handleClick = (event: MouseEvent) => {
      if (!containerRef.current || !cameraRef.current || !modelRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / containerRef.current.clientWidth) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / containerRef.current.clientHeight) * 2 + 1;
      raycaster.setFromCamera(mouse, cameraRef.current);
      const intersects = raycaster.intersectObjects(modelRef.current.children, true);
      if (intersects.length > 0) {
        let object = intersects[0].object;
        while (object && !object.name && object.parent) object = object.parent;
        if (object.name) onPartSelected(object.name);
      }
    };
    containerRef.current.addEventListener('click', handleClick);

    let animationFrameId: number;
    let clock = new THREE.Clock();
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();
      
      if (modelRef.current) {
        // Rotación continua estable
        modelRef.current.rotation.y += 0.005 * stateRef.current.rotationSpeed;
        
        const scale = (modelMetaRef.current.targetSize / modelMetaRef.current.maxDim) * stateRef.current.modelScale;
        modelRef.current.scale.setScalar(scale);
        // Asegurar que el modelo esté en el origen absoluto
        modelRef.current.position.set(0, 0, 0);
      }
      
      if (controlsRef.current) controlsRef.current.update();
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      cameraRef.current.aspect = containerRef.current.clientWidth / containerRef.current.clientHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      containerRef.current?.removeEventListener('click', handleClick);
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
      controls.dispose();
    };
  }, []);

  // Update background and lights when state changes
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(state.backgroundColor);
    }
  }, [state.backgroundColor]);

  // Load Model
  useEffect(() => {
    if (!modelUrl || !sceneRef.current) return;

    const loader = new FBXLoader();
    loader.load(
      modelUrl,
      (object) => {
        if (modelRef.current) {
          sceneRef.current?.remove(modelRef.current);
        }
        
        // Center and scale model
        const box = new THREE.Box3().setFromObject(object);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        
        // Normalización para visualización central perfecta
        // targetSize = 2 es un tamaño seguro para evitar cortes
        const targetSize = 2; 
        modelMetaRef.current = { maxDim: maxDim || 1, height: size.y || 1, targetSize: targetSize };
        
        const scale = targetSize / (maxDim || 1);
        object.scale.setScalar(scale);
        
        // Centrado exacto: restamos el centro calculado multiplicado por la escala
        object.position.set(
          -center.x * scale,
          -center.y * scale,
          -center.z * scale
        );
        
        object.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            child.visible = true; // Forzar visibilidad de mallas
            
            // Ensure unique materials for customization
            const mesh = child as THREE.Mesh;
            if (mesh.material) {
              if (Array.isArray(mesh.material)) {
                mesh.material = mesh.material.map(m => m.clone());
              } else {
                mesh.material = (mesh.material as THREE.Material).clone();
              }
            }
          } else if (child instanceof THREE.Camera || child instanceof THREE.Light) {
            // Ocultar cámaras o luces que puedan venir en el FBX
            child.visible = false;
          }
        });

        sceneRef.current?.add(object);
        modelRef.current = object;

        // Get unique part names
        const parts: string[] = [];
        object.traverse((child) => {
          if ((child as THREE.Mesh).isMesh && child.name) {
            if (!parts.includes(child.name)) {
              parts.push(child.name);
            }
          }
        });
        onModelLoaded(parts);
      },
      (xhr) => {
        console.log((xhr.loaded / xhr.total) * 100 + '% loaded');
      },
      (error) => {
        console.error('An error happened', error);
        if (onError) onError(error instanceof Error ? error.message : 'Unknown error loading FBX');
      }
    );
  }, [modelUrl]);

  // Update Materials
  useEffect(() => {
    if (!modelRef.current) return;

    state.parts.forEach((part) => {
      modelRef.current?.traverse((child) => {
        if (child.name === part.id && (child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          
          materials.forEach((mat) => {
            if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhongMaterial) {
              // Update Color
              if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhongMaterial) {
                mat.color.set(part.config.color);
              }
              
              if (mat instanceof THREE.MeshStandardMaterial) {
                mat.roughness = part.config.roughness;
                mat.metalness = part.config.metalness;
              }

              // Update Texture
              if (part.config.textureUrl) {
                new THREE.TextureLoader().load(part.config.textureUrl, (texture) => {
                  texture.colorSpace = THREE.SRGBColorSpace;
                  texture.wrapS = THREE.RepeatWrapping;
                  texture.wrapT = THREE.RepeatWrapping;
                  if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhongMaterial) {
                    mat.map = texture;
                    mat.needsUpdate = true;
                  }
                });
              } else if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhongMaterial) {
                mat.map = null;
                mat.needsUpdate = true;
              }
            }
          });
        }
      });
    });
  }, [state.parts]);

  return <div ref={containerRef} className="w-full h-full bg-slate-900 overflow-hidden" id="three-canvas-container" />;
};
