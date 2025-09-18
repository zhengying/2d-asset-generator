
import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { Skeleton, Joint } from '../types';

interface BonePoseEditorProps {
  skeleton: Skeleton;
  setSkeleton: React.Dispatch<React.SetStateAction<Skeleton>>;
}

const BonePoseEditor: React.FC<BonePoseEditorProps> = ({ skeleton, setSkeleton }) => {
  const [selectedJointIds, setSelectedJointIds] = useState<Set<string>>(new Set());
  const [dragStartData, setDragStartData] = useState<{
    initialMousePos: { x: number; y: number };
    initialJoints: Joint[];
  } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const getJointById = (id: string): Joint | undefined => {
    return skeleton.joints.find(j => j.id === id);
  };

  const getSVGPoint = (clientX: number, clientY: number): DOMPoint => {
    if (!svgRef.current) return new DOMPoint();
    const svgPoint = svgRef.current.createSVGPoint();
    svgPoint.x = clientX;
    svgPoint.y = clientY;
    try {
      const ctm = svgRef.current.getScreenCTM();
      if (ctm) {
        return svgPoint.matrixTransform(ctm.inverse());
      }
    } catch (e) {
      console.error("Could not get CTM inverse", e);
    }
    return svgPoint;
  };
  
  const handleMouseDown = (e: React.MouseEvent<SVGCircleElement>, clickedJointId: string) => {
    const isShiftPressed = e.shiftKey;
    
    const newSelectedIds = new Set(selectedJointIds);
    if (isShiftPressed) {
      newSelectedIds.has(clickedJointId) ? newSelectedIds.delete(clickedJointId) : newSelectedIds.add(clickedJointId);
    } else if (!selectedJointIds.has(clickedJointId)) {
      newSelectedIds.clear();
      newSelectedIds.add(clickedJointId);
    }
    setSelectedJointIds(newSelectedIds);

    if (newSelectedIds.size > 0) {
      const svgPoint = getSVGPoint(e.clientX, e.clientY);
      setDragStartData({
        initialMousePos: { x: svgPoint.x, y: svgPoint.y },
        initialJoints: skeleton.joints.filter(j => newSelectedIds.has(j.id)),
      });
    }
  };
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragStartData) return;
    
    const currentMousePos = getSVGPoint(e.clientX, e.clientY);
    const dx = currentMousePos.x - dragStartData.initialMousePos.x;
    const dy = currentMousePos.y - dragStartData.initialMousePos.y;

    setSkeleton(prevSkeleton => {
      const newJoints = prevSkeleton.joints.map(joint => {
        const initialDraggedJoint = dragStartData.initialJoints.find(j => j.id === joint.id);
        if (initialDraggedJoint) {
          return { ...joint, x: initialDraggedJoint.x + dx, y: initialDraggedJoint.y + dy };
        }
        return joint;
      });
      return { ...prevSkeleton, joints: newJoints };
    });

  }, [dragStartData, setSkeleton]);

  const handleMouseUp = useCallback(() => {
    setDragStartData(null);
  }, []);
  
  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
      if (e.target === e.currentTarget) {
          setSelectedJointIds(new Set());
      }
  }

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);


  return (
    <div className="w-full h-full bg-gray-800 rounded-lg p-2 flex items-center justify-center">
      <svg ref={svgRef} className="w-full h-full" viewBox="0 0 400 300" onClick={handleSvgClick}>
        {skeleton.bones.map((bone, index) => {
          const fromJoint = getJointById(bone.from);
          const toJoint = getJointById(bone.to);
          if (!fromJoint || !toJoint) return null;
          return (
            <line
              key={index}
              x1={fromJoint.x}
              y1={fromJoint.y}
              x2={toJoint.x}
              y2={toJoint.y}
              stroke="white"
              strokeWidth="5"
            />
          );
        })}
        {skeleton.joints.map(joint => {
           const isSelected = selectedJointIds.has(joint.id);
           const isDragging = !!dragStartData?.initialJoints.find(j => j.id === joint.id);

          return (
          <circle
            key={joint.id}
            cx={joint.x}
            cy={joint.y}
            r="10"
            fill={isDragging ? '#fde047' : isSelected ? '#a78bfa' : '#facc15'}
            stroke={isSelected ? '#c4b5fd' : 'white'}
            strokeWidth="3"
            onMouseDown={e => handleMouseDown(e, joint.id)}
            className="cursor-grab active:cursor-grabbing"
          />
        )})}
      </svg>
    </div>
  );
};

export default BonePoseEditor;
