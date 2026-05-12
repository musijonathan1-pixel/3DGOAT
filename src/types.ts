export interface MaterialConfig {
  color: string;
  roughness: number;
  metalness: number;
  textureUrl?: string;
  name: string;
  textureScale?: number;
  textureOffsetX?: number;
  textureOffsetY?: number;
  textureRotation?: number;
}

export interface ModelPart {
  id: string;
  name: string;
  config: MaterialConfig;
}

export interface CustomizationState {
  parts: ModelPart[];
  backgroundColor: string;
  environmentIntensity: number;
  oscillationIntensity: number;
  rotationSpeed: number;
  modelScale: number;
  assets?: Asset[];
}

export interface Asset {
  id: string;
  url: string;
  name: string;
}
