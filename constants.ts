
import type { Skeleton } from './types';

export const GEMINI_MODEL = 'gemini-2.5-flash-image-preview';

export const INITIAL_SKELETON: Skeleton = {
  joints: [
    { id: 'head', x: 200, y: 50 },
    { id: 'neck', x: 200, y: 80 },
    { id: 'torso', x: 200, y: 150 },
    { id: 'leftShoulder', x: 170, y: 90 },
    { id: 'leftElbow', x: 150, y: 130 },
    { id: 'leftHand', x: 130, y: 170 },
    { id: 'rightShoulder', x: 230, y: 90 },
    { id: 'rightElbow', x: 250, y: 130 },
    { id: 'rightHand', x: 270, y: 170 },
    { id: 'pelvis', x: 200, y: 150 },
    { id: 'leftHip', x: 180, y: 150 },
    { id: 'leftKnee', x: 170, y: 200 },
    { id: 'leftFoot', x: 160, y: 250 },
    { id: 'rightHip', x: 220, y: 150 },
    { id: 'rightKnee', x: 230, y: 200 },
    { id: 'rightFoot', x: 240, y: 250 },
  ],
  bones: [
    { from: 'head', to: 'neck' },
    { from: 'neck', to: 'torso' },
    { from: 'neck', to: 'leftShoulder' },
    { from: 'leftShoulder', to: 'leftElbow' },
    { from: 'leftElbow', to: 'leftHand' },
    { from: 'neck', to: 'rightShoulder' },
    { from: 'rightShoulder', to: 'rightElbow' },
    { from: 'rightElbow', to: 'rightHand' },
    { from: 'torso', to: 'leftHip' },
    { from: 'leftHip', to: 'leftKnee' },
    { from: 'leftKnee', to: 'leftFoot' },
    { from: 'torso', to: 'rightHip' },
    { from: 'rightHip', to: 'rightKnee' },
    { from: 'rightKnee', to: 'rightFoot' },
  ],
};
