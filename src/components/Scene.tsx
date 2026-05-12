import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls, FBXLoader } from 'three-stdlib';
import { CustomizationState, MaterialConfig } from '../types';
import gsap from 'gsap';

interface SceneProps {
  modelUrl: string | null;
  state: CustomizationState;
  onPartSelected: (partId: string) => void;
  onPartDoubleClicked: (partId: string) => void;
  onTextureDropped: (partId: string, fileOrUrl: File | string) => void;
  onModelLoaded: (parts: string[]) => void;
  onError?: (message: string) => void;
}

export const Scene: React.FC<SceneProps> = ({ 
  modelUrl, 
  state, 
  onPartSelected, 
  onPartDoubleClicked,
  onTextureDropped, 
  onModelLoaded, 
  onError 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const pivotRef = useRef<THREE.Group | null>(null);
  const stateRef = useRef(state);
  const modelMetaRef = useRef<{ maxDim: number; height: number; targetSize: number }>({ maxDim: 1, height: 1, targetSize: 0.8 });

  // Focus functionality
  const focusOnPart = (partName: string) => {
    if (!modelRef.current || !cameraRef.current || !controlsRef.current) return;
    
    let targetMesh: THREE.Object3D | null = null;
    modelRef.current.traverse((child) => {
      if (child.name === partName && (child as THREE.Mesh).isMesh) {
        targetMesh = child;
      }
    });

    if (targetMesh) {
      const box = new THREE.Box3().setFromObject(targetMesh);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      
      const distance = Math.max(maxDim * 1.5, 0.5);
      const currentCamPos = cameraRef.current.position.clone();
      const direction = new THREE.Vector3().subVectors(currentCamPos, center).normalize();
      const newPos = new THREE.Vector3().addVectors(center, direction.multiplyScalar(distance));

      // Quick snappy transition
      gsap.to(cameraRef.current.position, {
        x: newPos.x,
        y: newPos.y,
        z: newPos.z,
        duration: 0.6,
        ease: "power3.out",
        onUpdate: () => {
          cameraRef.current?.lookAt(center);
        }
      });

      gsap.to(controlsRef.current.target, {
        x: center.x,
        y: center.y,
        z: center.z,
        duration: 0.6,
        ease: "power3.out",
        onUpdate: () => {
          controlsRef.current?.update();
        }
      });
    }
  };

  // Keep stateRef synced
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!containerRef.current) return;
    
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(stateRef.current.backgroundColor);
    sceneRef.current = scene;

    const rect = containerRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    const camera = new THREE.PerspectiveCamera(45, width / (height || 1), 0.01, 1000);
    camera.position.set(0, 0.5, 3); 
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true, 
      logarithmicDepthBuffer: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1.5);
    mainLight.position.set(2, 5, 5);
    mainLight.castShadow = true;
    scene.add(mainLight);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.8);
    backLight.position.set(-2, 2, -5);
    scene.add(backLight);

    const pivot = new THREE.Group();
    scene.add(pivot);
    pivotRef.current = pivot;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.8;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const getPartAtPosition = (clientX: number, clientY: number) => {
      if (!containerRef.current || !cameraRef.current || !modelRef.current) return null;
      const rect = containerRef.current.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, cameraRef.current);
      const intersects = raycaster.intersectObjects(modelRef.current.children, true);
      if (intersects.length > 0) {
        let object = intersects[0].object;
        while (object && !object.name && object.parent) object = object.parent;
        return object.name || null;
      }
      return null;
    };

    const handleClick = (event: MouseEvent) => {
      const partName = getPartAtPosition(event.clientX, event.clientY);
      if (partName) onPartSelected(partName);
    };

    const handleDoubleClick = (event: MouseEvent) => {
      const partName = getPartAtPosition(event.clientX, event.clientY);
      if (partName) {
        onPartDoubleClicked(partName);
        focusOnPart(partName);
      }
    };

    const handleDragOver = (event: DragEvent) => {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    };

    const handleDrop = (event: DragEvent) => {
      event.preventDefault();
      const partName = getPartAtPosition(event.clientX, event.clientY);
      if (partName && event.dataTransfer) {
        // Handle URL from library
        const assetUrl = event.dataTransfer.getData('text/plain');
        if (assetUrl && assetUrl.startsWith('blob:')) {
          onTextureDropped(partName, assetUrl);
          return;
        }

        // Handle local files
        if (event.dataTransfer.files.length > 0) {
          const file = event.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
            onTextureDropped(partName, file);
          }
        }
      }
    };

    containerRef.current.addEventListener('click', handleClick);
    containerRef.current.addEventListener('dblclick', handleDoubleClick);
    containerRef.current.addEventListener('dragover', handleDragOver);
    containerRef.current.addEventListener('drop', handleDrop);

    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      
      if (pivotRef.current) {
        pivotRef.current.rotation.y += 0.005 * stateRef.current.rotationSpeed;
        const scale = (modelMetaRef.current.targetSize / modelMetaRef.current.maxDim) * stateRef.current.modelScale;
        pivotRef.current.scale.setScalar(scale);
      }
      
      if (controlsRef.current) controlsRef.current.update();
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      if (width === 0 || height === 0) return;
      
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(width, height);
    };

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      containerRef.current?.removeEventListener('click', handleClick);
      containerRef.current?.removeEventListener('dblclick', handleDoubleClick);
      containerRef.current?.removeEventListener('dragover', handleDragOver);
      containerRef.current?.removeEventListener('drop', handleDrop);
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
        if (modelRef.current && pivotRef.current) {
          pivotRef.current.remove(modelRef.current);
        }
        
        // Center and scale calculations
        const box = new THREE.Box3().setFromObject(object);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        
        const targetSize = 2.5; 
        modelMetaRef.current = { maxDim: maxDim || 1, height: size.y || 1, targetSize: targetSize };
        
        // Offset for perfect centering INSIDE the pivot group
        object.position.set(-center.x, -center.y, -center.z);
        
        object.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            child.visible = true;
            
            const mesh = child as THREE.Mesh;
            if (mesh.material) {
              if (Array.isArray(mesh.material)) {
                mesh.material = mesh.material.map(m => m.clone());
              } else {
                mesh.material = (mesh.material as THREE.Material).clone();
              }
            }
          } else if (child instanceof THREE.Camera || child instanceof THREE.Light) {
            child.visible = false;
          }
        });

        if (pivotRef.current) {
          pivotRef.current.add(object);
        }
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
        let message = 'Error loading model';
        if (error instanceof Error) {
          message = error.message;
          if (message.includes('version number')) {
            message = 'Wait... This file does not look like a valid FBX. Check if it is a 3D model.';
          }
        }
        if (onError) onError(message);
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
                  
                  // Apply transformations
                  const scale = part.config.textureScale || 1;
                  texture.repeat.set(1 / scale, 1 / scale);
                  texture.offset.set(part.config.textureOffsetX || 0, part.config.textureOffsetY || 0);
                  texture.rotation = (part.config.textureRotation || 0) * (Math.PI / 180);
                  texture.center.set(0.5, 0.5);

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
