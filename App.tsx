
import React, { useState, useCallback, useRef, useEffect } from 'react';
import ControlPanel from './components/ControlPanel';
import BonePoseEditor from './components/BonePoseEditor';
import Spinner from './components/Spinner';
import { Tool } from './types';
import type { Asset, Skeleton, SavedPose } from './types';
import * as geminiService from './services/geminiService';
import { INITIAL_SKELETON } from './constants';


const PoseThumbnail: React.FC<{ skeleton: Skeleton }> = ({ skeleton }) => {
    const getJointById = (id: string) => skeleton.joints.find(j => j.id === id);
    return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
            <rect width="400" height="300" fill="#4a5568" />
            {skeleton.bones.map((bone, index) => {
                const fromJoint = getJointById(bone.from);
                const toJoint = getJointById(bone.to);
                if (!fromJoint || !toJoint) return null;
                return <line key={index} x1={fromJoint.x} y1={fromJoint.y} x2={toJoint.x} y2={toJoint.y} stroke="white" strokeWidth="5" />;
            })}
            {skeleton.joints.map(joint => (
                <circle key={joint.id} cx={joint.x} cy={joint.y} r="10" fill="#facc15" stroke="white" strokeWidth="3" />
            ))}
        </svg>
    );
};


const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState<Tool>(Tool.GENERATE);
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [assets, setAssets] = useState<Asset[]>([]);
  const [referenceAssets, setReferenceAssets] = useState<Asset[]>([]);
  const [selectedAsset1, setSelectedAsset1] = useState<Asset | null>(null);
  const [selectedAsset2, setSelectedAsset2] = useState<Asset | null>(null);
  const [mainDisplayAsset, setMainDisplayAsset] = useState<Asset | null>(null);
  
  const [skeleton, setSkeleton] = useState<Skeleton>(INITIAL_SKELETON);
  const [savedPoses, setSavedPoses] = useState<SavedPose[]>([]);
  const poseEditorSvgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedAsset1(null);
    setSelectedAsset2(null);
    setMainDisplayAsset(null);
  }, [activeTool]);

  const handleResetPose = () => setSkeleton(INITIAL_SKELETON);

  const handleSavePose = () => {
      const newPose: SavedPose = {
          id: `pose_${Date.now()}`,
          skeleton: JSON.parse(JSON.stringify(skeleton)) // Deep copy
      };
      setSavedPoses(prev => [newPose, ...prev]);
  };

  const handleLoadPose = (poseId: string) => {
      const poseToLoad = savedPoses.find(p => p.id === poseId);
      if (poseToLoad) {
          setSkeleton(poseToLoad.skeleton);
      }
  };

  const handleDeletePose = (poseId: string) => {
      setSavedPoses(prev => prev.filter(p => p.id !== poseId));
  };

  const getPoseAsPngBase64 = useCallback((): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!poseEditorSvgRef.current) {
        return reject(new Error('Pose editor ref not found.'));
      }
      const svgElement = poseEditorSvgRef.current.querySelector('svg');
      if (!svgElement) {
        return reject(new Error('SVG element not found in pose editor.'));
      }

      const svgClone = svgElement.cloneNode(true) as SVGSVGElement;
      svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const viewBox = svgElement.getAttribute('viewBox');
      const [, , width = 400, height = 300] = viewBox ? viewBox.split(' ').map(parseFloat) : [];
      svgClone.setAttribute('width', `${width}`);
      svgClone.setAttribute('height', `${height}`);

      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgClone);
      const svgBase64 = window.btoa(unescape(encodeURIComponent(svgString)));

      const img = new Image();
      const canvas = document.createElement('canvas');

      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return reject(new Error('Could not get canvas context.'));
      }

      img.onload = () => {
        // Fill background with black for high contrast
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngDataUrl = canvas.toDataURL('image/png');
        const pngBase64 = pngDataUrl.split(',')[1];
        resolve(pngBase64);
      };

      img.onerror = () => {
        reject(new Error('Failed to load SVG image for conversion.'));
      };

      img.src = `data:image/svg+xml;base64,${svgBase64}`;
    });
  }, []);

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    assetSetter: React.Dispatch<React.SetStateAction<Asset | null>>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsLoading(true);
      setError(null);
      try {
        const uploadedAsset = await geminiService.uploadAndConvertImage(file);
        assetSetter(uploadedAsset);
        setReferenceAssets(prev => {
            const isDuplicate = prev.some(asset => asset.base64 === uploadedAsset.base64);
            return isDuplicate ? prev : [uploadedAsset, ...prev];
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to upload image.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleClearSelectedAsset1 = () => {
      if (mainDisplayAsset?.id === selectedAsset1?.id) {
          setMainDisplayAsset(null);
      }
      setSelectedAsset1(null);
  };

  const handleClearSelectedAsset2 = () => {
      if (mainDisplayAsset?.id === selectedAsset2?.id) {
          setMainDisplayAsset(null);
      }
      setSelectedAsset2(null);
  };

  const handleDeleteAsset = (assetIdToDelete: string) => {
      setAssets(prev => prev.filter(asset => asset.id !== assetIdToDelete));
      if (selectedAsset1?.id === assetIdToDelete) setSelectedAsset1(null);
      if (selectedAsset2?.id === assetIdToDelete) setSelectedAsset2(null);
      if (mainDisplayAsset?.id === assetIdToDelete) setMainDisplayAsset(null);
  };

  const handleDeleteReferenceAsset = (assetIdToDelete: string) => {
      setReferenceAssets(prev => prev.filter(asset => asset.id !== assetIdToDelete));
      if (selectedAsset1?.id === assetIdToDelete) setSelectedAsset1(null);
      if (selectedAsset2?.id === assetIdToDelete) setSelectedAsset2(null);
      if (mainDisplayAsset?.id === assetIdToDelete) setMainDisplayAsset(null);
  };

  const handleGenerate = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      let newAsset: Asset | null = null;
      switch (activeTool) {
        case Tool.GENERATE:
          if (selectedAsset1) {
            newAsset = await geminiService.editAsset(prompt, selectedAsset1);
          } else {
            newAsset = await geminiService.generateAsset(prompt);
          }
          break;
        case Tool.EDIT:
          if (!selectedAsset1) throw new Error("Please select an asset to edit.");
          newAsset = await geminiService.editAsset(prompt, selectedAsset1);
          break;
        case Tool.POSE:
            const posePngBase64 = await getPoseAsPngBase64();
            if (!posePngBase64) throw new Error("Could not capture pose.");
            const detailedPrompt = `Using the provided skeleton diagram as a pose reference, create an image of the character. ` +
                                 `The character should match this description: "${prompt}". ` +
                                 `If a reference image is also provided, match the character's art style, clothing, and appearance from that image. ` +
                                 `Do not include the skeleton diagram in the final output.`;
            newAsset = await geminiService.generateWithPose(detailedPrompt, posePngBase64, selectedAsset1);
            break;
        case Tool.MERGE:
          if (!selectedAsset1 || !selectedAsset2) throw new Error("Please select two assets to merge.");
          newAsset = await geminiService.mergeAssets(prompt, selectedAsset1, selectedAsset2);
          break;
      }

      if (newAsset) {
        setAssets(prev => [newAsset, ...prev]);
        setMainDisplayAsset(newAsset);
        setPrompt('');
      } else {
        throw new Error("Generation did not return a valid asset.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [activeTool, prompt, selectedAsset1, selectedAsset2, getPoseAsPngBase64]);

  const selectAssetForEditing = (asset: Asset) => {
      if (activeTool === Tool.MERGE) {
          if (!selectedAsset1) {
              setSelectedAsset1(asset);
          } else if (asset.id === selectedAsset1.id) {
              // deselect
              setSelectedAsset1(null);
          } else if (!selectedAsset2) {
              setSelectedAsset2(asset);
          } else {
              // cycle selection
              setSelectedAsset1(asset);
              setSelectedAsset2(null);
          }
      } else {
          setSelectedAsset1(asset);
      }
      setMainDisplayAsset(asset);
  };

  const renderPoseLibrary = () => (
      <section className="mt-4">
        <h2 className="text-xl font-semibold mb-2 text-gray-400">Pose Library</h2>
        <div className="bg-gray-800 p-4 rounded-lg h-48 overflow-x-auto whitespace-nowrap">
          {savedPoses.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-500">
                <p>No poses saved yet. Click "Save Pose" to add one.</p>
            </div>
          ) : (
            savedPoses.map((pose) => (
                <div key={pose.id} 
                     className="relative inline-block h-36 w-36 bg-gray-700 rounded-lg mr-4 p-1 group">
                    <PoseThumbnail skeleton={pose.skeleton} />
                    <div className="absolute inset-0 bg-black bg-opacity-60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                        <button onClick={() => handleLoadPose(pose.id)} className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded text-sm">Load</button>
                        <button onClick={() => handleDeletePose(pose.id)} className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded text-sm">Delete</button>
                    </div>
                </div>
            ))
          )}
        </div>
      </section>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col p-4 font-sans">
      <header className="text-center mb-4">
        <h1 className="text-4xl font-bold text-purple-400">2D Game Asset Generator</h1>
        <p className="text-gray-400">Powered by Gemini</p>
      </header>
      
      {error && (
        <div className="bg-red-800 border border-red-600 text-white px-4 py-3 rounded-lg relative mb-4" role="alert">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
          <span className="absolute top-0 bottom-0 right-0 px-4 py-3" onClick={() => setError(null)}>
            <svg className="fill-current h-6 w-6 text-red-300" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Close</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/></svg>
          </span>
        </div>
      )}

      <main className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Control Panel */}
        <div className="lg:col-span-1">
          <ControlPanel
            activeTool={activeTool}
            setActiveTool={setActiveTool}
            prompt={prompt}
            setPrompt={setPrompt}
            handleGenerate={handleGenerate}
            selectedAsset1={selectedAsset1}
            selectedAsset2={selectedAsset2}
            onUpload1={(e) => handleFileChange(e, setSelectedAsset1)}
            onUpload2={(e) => handleFileChange(e, setSelectedAsset2)}
            onClear1={handleClearSelectedAsset1}
            onClear2={handleClearSelectedAsset2}
          />
        </div>

        {/* Center: Workspace */}
        <div className="lg:col-span-2 bg-gray-800 p-4 rounded-lg shadow-2xl flex items-center justify-center relative min-h-[400px]">
           {isLoading && <Spinner />}
           {activeTool === Tool.POSE ? (
               <div className="w-full h-full flex flex-col">
                   <div ref={poseEditorSvgRef} className="flex-grow relative">
                       <BonePoseEditor skeleton={skeleton} setSkeleton={setSkeleton} />
                       <div className="absolute top-2 right-2 flex flex-col gap-2 z-10">
                           <button onClick={handleSavePose} className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-3 rounded text-sm shadow-lg">Save Pose</button>
                           <button onClick={handleResetPose} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-3 rounded text-sm shadow-lg">Reset Pose</button>
                       </div>
                   </div>
               </div>
           ) : mainDisplayAsset ? (
                <img 
                    src={`data:${mainDisplayAsset.mimeType};base64,${mainDisplayAsset.base64}`}
                    alt="Generated asset"
                    className="max-w-full max-h-full object-contain"
                />
           ) : (
             <div className="text-center text-gray-500">
                <p className="text-xl">Your generated assets will appear here.</p>
                <p>Start by typing a prompt and clicking 'Generate'.</p>
             </div>
           )}
        </div>
      </main>
      
      {activeTool === Tool.POSE && renderPoseLibrary()}

      {/* Bottom: Asset Galleries */}
       <footer className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
            <h2 className="text-xl font-semibold mb-2 text-gray-400">Reference Gallery</h2>
            <div className="bg-gray-800 p-4 rounded-lg h-48 overflow-x-auto whitespace-nowrap">
            {referenceAssets.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-500">
                    <p>Upload images to use them here.</p>
                </div>
            ) : (
                referenceAssets.map((asset) => (
                    <div key={asset.id} 
                        className={`relative inline-block h-36 w-36 bg-gray-700 rounded-lg mr-4 p-1 cursor-pointer transition-all duration-200
                                    ${(selectedAsset1?.id === asset.id || selectedAsset2?.id === asset.id) ? 'ring-4 ring-purple-500' : 'hover:ring-2 hover:ring-purple-400'}`}
                        onClick={() => selectAssetForEditing(asset)}>
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteReferenceAsset(asset.id);
                            }}
                            className="absolute top-0 right-0 z-10 -mt-2 -mr-2 bg-red-600 hover:bg-red-700 text-white rounded-full h-6 w-6 flex items-center justify-center font-bold text-sm"
                            aria-label="Delete reference asset"
                        >
                            &times;
                        </button>
                        <img 
                            src={`data:${asset.mimeType};base64,${asset.base64}`}
                            alt="reference thumbnail"
                            className="w-full h-full object-contain"
                        />
                    </div>
                ))
            )}
            </div>
        </div>
        <div>
            <h2 className="text-xl font-semibold mb-2 text-gray-400">Asset Gallery</h2>
            <div className="bg-gray-800 p-4 rounded-lg h-48 overflow-x-auto whitespace-nowrap">
            {assets.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-500">
                    <p>No assets generated yet.</p>
                </div>
            ) : (
                assets.map((asset) => (
                    <div key={asset.id} 
                        className={`relative inline-block h-36 w-36 bg-gray-700 rounded-lg mr-4 p-1 cursor-pointer transition-all duration-200
                                    ${(selectedAsset1?.id === asset.id || selectedAsset2?.id === asset.id) ? 'ring-4 ring-purple-500' : 'hover:ring-2 hover:ring-purple-400'}`}
                        onClick={() => selectAssetForEditing(asset)}>
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteAsset(asset.id);
                            }}
                            className="absolute top-0 right-0 z-10 -mt-2 -mr-2 bg-red-600 hover:bg-red-700 text-white rounded-full h-6 w-6 flex items-center justify-center font-bold text-sm"
                            aria-label="Delete asset"
                        >
                            &times;
                        </button>
                        <img 
                            src={`data:${asset.mimeType};base64,${asset.base64}`}
                            alt="asset thumbnail"
                            className="w-full h-full object-contain"
                        />
                    </div>
                ))
            )}
            </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
