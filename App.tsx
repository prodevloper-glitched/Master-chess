import React, { useState, useEffect, useCallback } from 'react';
import Chessboard from './Chessboard';
import { GameMode, Difficulty } from './GameLogic';
import { Color } from 'chess.js'; // Import Color type from chess.js

// The `window.aistudio` object and its methods (`hasSelectedApiKey`, `openSelectKey`)
// are assumed to be pre-configured, valid, and accessible in the execution context.
// No explicit declaration is needed here, as it would conflict with existing global types.

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true); // New state for loading screen
  const [showApiKeySelection, setShowApiKeySelection] = useState(false); // New state for API key selection prompt
  const [mode, setMode] = useState<GameMode | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [playerColor, setPlayerColor] = useState<Color | null>(null); // New state for player's chosen color

  useEffect(() => {
    // Set a timeout to turn off the loading screen after 5 seconds
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 5000); // 5000 milliseconds = 5 seconds

    // Cleanup the timer if the component unmounts
    return () => clearTimeout(timer);
  }, []); // Empty dependency array means this runs once on mount

  // Effect to check for API key after loading screen
  useEffect(() => {
    const checkApiKey = async () => {
      if (!isLoading && window.aistudio) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          setShowApiKeySelection(true);
        }
      }
    };
    checkApiKey();
  }, [isLoading]);

  const handleSelectApiKey = useCallback(async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      // Assume success after opening the dialog and hide the selection screen
      // The API key will be injected via process.env.API_KEY
      setShowApiKeySelection(false);
    }
  }, []);

  const handleSelectMode = (selectedMode: GameMode) => {
    setMode(selectedMode);
    setDifficulty(null); // Reset difficulty when mode changes
    setPlayerColor(null); // Reset player color when mode changes
  };

  const handleSelectPlayerColor = (color: Color) => {
    setPlayerColor(color);
  };

  const handleSelectDifficulty = (selectedDifficulty: Difficulty) => {
    setDifficulty(selectedDifficulty);
    // mode should already be PlayerVsComputer here, no need to set
  };

  const handleNewGame = () => {
    setMode(null);
    setDifficulty(null);
    setPlayerColor(null);
  };

  const renderContent = () => {
    if (showApiKeySelection) {
      return (
        <div className="flex flex-col space-y-4 text-center p-6 bg-gray-800 rounded-lg shadow-xl">
          <h2 className="text-3xl font-semibold mb-4 text-white">API Key Required</h2>
          <p className="text-gray-300">
            To use the AI opponent, please select your Google API key.
          </p>
          <p className="text-gray-300">
            Make sure to select an API key from a paid Google Cloud Project.
          </p>
          <button
            onClick={handleSelectApiKey}
            className="px-8 py-4 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg shadow-lg transform transition-transform duration-200 hover:scale-105"
            aria-label="Select Google API Key"
          >
            Select API Key
          </button>
          <p className="text-sm text-gray-400 mt-4">
            For more information on billing, visit:{' '}
            <a
              href="https://ai.google.dev/gemini-api/docs/billing"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline"
            >
              ai.google.dev/gemini-api/docs/billing
            </a>
          </p>
        </div>
      );
    } else if (!mode) {
      return (
        <div className="flex flex-col space-y-4">
          <button
            onClick={() => handleSelectMode(GameMode.PlayerVsComputer)}
            className="px-8 py-4 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-bold rounded-lg shadow-lg transform transition-transform duration-200 hover:scale-105"
          >
            Player vs. Computer
          </button>
          <button
            onClick={() => handleSelectMode(GameMode.TwoPlayers)}
            className="px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold rounded-lg shadow-lg transform transition-transform duration-200 hover:scale-105"
          >
            Two Players
          </button>
        </div>
      );
    } else if (mode === GameMode.PlayerVsComputer && !playerColor) {
      return (
        <div className="flex flex-col space-y-4">
          <h2 className="text-3xl font-semibold mb-4 text-center">Select Your Color</h2>
          <button
            onClick={() => handleSelectPlayerColor('w')}
            className="px-8 py-4 bg-gray-200 text-gray-900 hover:bg-gray-300 font-bold rounded-lg shadow-lg transform transition-transform duration-200 hover:scale-105"
            aria-label="Play as White"
          >
            Play as White
          </button>
          <button
            onClick={() => handleSelectPlayerColor('b')}
            className="px-8 py-4 bg-gray-800 text-white hover:bg-gray-700 font-bold rounded-lg shadow-lg transform transition-transform duration-200 hover:scale-105"
            aria-label="Play as Black"
          >
            Play as Black
          </button>
          <button
            onClick={() => setMode(null)} // Back to mode selection
            className="mt-4 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg shadow-md transform transition-transform duration-200 hover:scale-105"
          >
            Back to Modes
          </button>
        </div>
      );
    } else if (mode === GameMode.PlayerVsComputer && playerColor && !difficulty) {
      return (
        <div className="flex flex-col space-y-4">
          <h2 className="text-3xl font-semibold mb-4 text-center">Select Difficulty</h2>
          <button
            onClick={() => handleSelectDifficulty(Difficulty.Easy)}
            className="px-8 py-4 bg-yellow-500 hover:bg-yellow-600 text-white font-bold rounded-lg shadow-lg transform transition-transform duration-200 hover:scale-105"
          >
            Easy
          </button>
          <button
            onClick={() => handleSelectDifficulty(Difficulty.Medium)}
            className="px-8 py-4 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg shadow-lg transform transition-transform duration-200 hover:scale-105"
          >
            Medium
          </button>
          <button
            onClick={() => handleSelectDifficulty(Difficulty.Hard)}
            className="px-8 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg shadow-lg transform transition-transform duration-200 hover:scale-105"
          >
            Hard
          </button>
          <button
            onClick={() => setPlayerColor(null)} // Back to color selection
            className="mt-4 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg shadow-md transform transition-transform duration-200 hover:scale-105"
          >
            Back to Colors
          </button>
        </div>
      );
    } else {
      // Game is ready to be played
      return (
        <div className="flex flex-col items-center">
          <Chessboard mode={mode} difficulty={difficulty} playerColor={playerColor} onNewGame={handleNewGame} />
          <button
            onClick={handleNewGame}
            className="mt-8 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-md transform transition-transform duration-200 hover:scale-105"
          >
            New Game
          </button>
        </div>
      );
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4">
        <h1 className="text-5xl font-extrabold mb-4 animate-pulse">
          Gemini Engine is Loading...
        </h1>
        <p className="text-xl">Preparing the chessboard for battle!</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center justify-center p-4">
      <h1 className="text-5xl font-extrabold mb-8 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
        Master Chess
      </h1>
      {renderContent()}
    </div>
  );
};

export default App;