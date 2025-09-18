
export enum Tool {
  GENERATE = 'GENERATE',
  EDIT = 'EDIT',
  POSE = 'POSE',
  MERGE = 'MERGE',
}

export interface Asset {
  id: string;
  base64: string;
  mimeType: string;
}

export interface Joint {
  id: string;
  x: number;
  y: number;
}

export interface Bone {
  from: string;
  to: string;
}

export type Skeleton = {
  joints: Joint[];
  bones: Bone[];
};

export interface SavedPose {
  id: string;
  skeleton: Skeleton;
}
