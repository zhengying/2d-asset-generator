
import React from 'react';
import type { Asset } from '../types';
import { Tool } from '../types';

interface ControlPanelProps {
  activeTool: Tool;
  setActiveTool: (tool: Tool) => void;
  prompt: string;
  setPrompt: React.Dispatch<React.SetStateAction<string>>;
  handleGenerate: () => void;
  selectedAsset1?: Asset | null;
  selectedAsset2?: Asset | null;
  onUpload1: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUpload2: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClear1: () => void;
  onClear2: () => void;
}

const ToolButton: React.FC<{
  label: string;
  icon: JSX.Element;
  isActive: boolean;
  onClick: () => void;
}> = ({ label, icon, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`flex-1 flex flex-col items-center justify-center p-3 text-sm font-medium transition-all duration-200 rounded-md ${
      isActive
        ? 'bg-purple-600 text-white shadow-lg'
        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
    }`}
  >
    {icon}
    <span className="mt-1">{label}</span>
  </button>
);

const Icons = {
  Generate: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m12.728 0l.707-.707M6.343 17.657l.707.707m12.728 0l-.707.707M12 21v-1m0-16a1 1 0 011 1v1a1 1 0 01-2 0V5a1 1 0 011-1z" /></svg>,
  Edit: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" /></svg>,
  Pose: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
  Merge: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14v6m-3-3h6M6 10h2a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2zm10 0h2a2 2 0 002-2V6a2 2 0 00-2-2h-2a2 2 0 00-2 2v2a2 2 0 002 2zM6 20h2a2 2 0 002-2v-2a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2z" /></svg>,
};


const FileInput: React.FC<{
    asset: Asset | null, 
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, 
    id: string,
    onClear?: () => void
}> = ({asset, onChange, id, onClear}) => (
    <div className="mt-2 p-3 border-2 border-dashed border-gray-600 rounded-lg text-center">
        {asset ? (
             <div className="relative inline-block">
                <img src={`data:${asset.mimeType};base64,${asset.base64}`} alt="Uploaded asset" className="h-20 w-20 object-contain mx-auto rounded-md" />
                {onClear && (
                     <button 
                        onClick={onClear} 
                        className="absolute top-0 right-0 -mt-2 -mr-2 bg-red-600 hover:bg-red-700 text-white rounded-full h-6 w-6 flex items-center justify-center font-bold text-xs z-10"
                        aria-label="Clear image"
                    >
                        &times;
                    </button>
                )}
             </div>
        ) : (
            <label htmlFor={id} className="cursor-pointer text-purple-400 hover:text-purple-300">
                <p>Select Image</p>
                <input id={id} type="file" className="hidden" accept="image/*" onChange={onChange} />
            </label>
        )}
    </div>
);


const ControlPanel: React.FC<ControlPanelProps> = ({ 
    activeTool, setActiveTool, prompt, setPrompt, handleGenerate,
    selectedAsset1, selectedAsset2, onUpload1, onUpload2, onClear1, onClear2
}) => {
  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-2xl flex flex-col h-full">
        <div className="flex gap-2 mb-4">
            <ToolButton label="Generate" icon={Icons.Generate} isActive={activeTool === Tool.GENERATE} onClick={() => setActiveTool(Tool.GENERATE)} />
            <ToolButton label="Edit" icon={Icons.Edit} isActive={activeTool === Tool.EDIT} onClick={() => setActiveTool(Tool.EDIT)} />
            <ToolButton label="Pose" icon={Icons.Pose} isActive={activeTool === Tool.POSE} onClick={() => setActiveTool(Tool.POSE)} />
            <ToolButton label="Merge" icon={Icons.Merge} isActive={activeTool === Tool.MERGE} onClick={() => setActiveTool(Tool.MERGE)} />
        </div>
        
        <label htmlFor="prompt" className="text-sm font-bold text-gray-400 mb-2">
            {activeTool === Tool.GENERATE && "Describe the asset, or add a reference image..."}
            {activeTool === Tool.EDIT && "Describe the changes you want to make..."}
            {activeTool === Tool.POSE && "Describe the character, optionally with a reference image..."}
            {activeTool === Tool.MERGE && "Describe how to merge the two assets..."}
        </label>
        <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="flex-grow bg-gray-900 text-gray-200 p-3 rounded-md resize-none focus:ring-2 focus:ring-purple-500 focus:outline-none"
            placeholder={
              activeTool === Tool.EDIT ? "e.g., make the sword glow, add a helmet" :
              activeTool === Tool.MERGE ? "e.g., place the character on the background" :
              "e.g., a pixel art knight, 8-frame walk cycle sprite sheet..."
            }
        />

        {(activeTool === Tool.GENERATE || activeTool === Tool.EDIT) && (
            <div>
                 <h3 className="text-sm font-bold text-gray-400 mt-4 mb-1">
                    {activeTool === Tool.GENERATE ? "Reference Image (Optional)" : "Asset to Edit"}
                 </h3>
                 <p className="text-xs text-gray-500 mb-2">Select an asset from the gallery or upload one.</p>
                 <FileInput asset={selectedAsset1 ?? null} onChange={onUpload1} id="generate-edit-upload" onClear={onClear1}/>
            </div>
        )}

        {activeTool === Tool.POSE && (
             <div>
                 <h3 className="text-sm font-bold text-gray-400 mt-4 mb-1">Reference Image (Optional)</h3>
                 <p className="text-xs text-gray-500 mb-2">Provide an image to influence the style.</p>
                 <FileInput asset={selectedAsset1 ?? null} onChange={onUpload1} id="pose-upload" onClear={onClear1}/>
            </div>
        )}

         {activeTool === Tool.MERGE && (
            <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                    <h3 className="text-sm font-bold text-gray-400 mb-1">Asset 1</h3>
                    <FileInput asset={selectedAsset1 ?? null} onChange={onUpload1} id="merge-upload-1" onClear={onClear1}/>
                </div>
                 <div>
                    <h3 className="text-sm font-bold text-gray-400 mb-1">Asset 2</h3>
                    <FileInput asset={selectedAsset2 ?? null} onChange={onUpload2} id="merge-upload-2" onClear={onClear2}/>
                </div>
            </div>
        )}

        {activeTool === Tool.EDIT && prompt && (
            <div className="mt-4">
                <h3 className="text-sm font-bold text-gray-400 mb-2">Quick Edits:</h3>
                <div className="flex gap-2 flex-wrap">
                    <button onClick={() => setPrompt(p => `${p}, change color to red`)} className="text-xs bg-red-800 hover:bg-red-700 p-2 rounded">To Red</button>
                    <button onClick={() => setPrompt(p => `${p}, change color to blue`)} className="text-xs bg-blue-800 hover:bg-blue-700 p-2 rounded">To Blue</button>
                    <button onClick={() => setPrompt(p => `${p}, resize to 128x128 pixels`)} className="text-xs bg-gray-600 hover:bg-gray-500 p-2 rounded">Resize 128x128</button>
                </div>
            </div>
        )}

        <button
            onClick={handleGenerate}
            disabled={!prompt}
            className="w-full mt-4 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 shadow-lg"
        >
            Generate
        </button>
    </div>
  );
};

export default ControlPanel;
