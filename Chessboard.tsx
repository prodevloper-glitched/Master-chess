import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Chess, Square, PieceSymbol, Color, Move } from 'chess.js';
import { GameMode, Difficulty, makeAIMove } from './GameLogic';

interface ChessboardProps {
  mode: GameMode;
  difficulty: Difficulty | null;
  playerColor: Color | null; // New prop for player's chosen color
  onNewGame: () => void;
}

const Chessboard: React.FC<ChessboardProps> = ({ mode, difficulty, playerColor, onNewGame }) => {
  const [game, setGame] = useState(new Chess());
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [possibleMoves, setPossibleMoves] = useState<Square[]>([]);
  const [gameStatus, setGameStatus] = useState('');
  const [message, setMessage] = useState('');
  const [aiThinking, setAiThinking] = useState(false);
  const [capturedByWhite, setCapturedByWhite] = useState<PieceSymbol[]>([]); // Pieces captured *by* White (i.e., black pieces)
  const [capturedByBlack, setCapturedByBlack] = useState<PieceSymbol[]>([]); // Pieces captured *by* Black (i.e., white pieces)
  const [promotionSquare, setPromotionSquare] = useState<Square | null>(null); // State for pending promotion
  const [hasGameEnded, setHasGameEnded] = useState(false); // New state to track if game has ended for sound effect

  // A very short, silent MP3 encoded in base64. This prevents "Failed to load" errors
  // if /sounds/move.mp3, /sounds/capture.mp3, or /sounds/game_over.mp3 are not found.
  // Replace these with your actual sound files in the public/sounds directory for real audio.
  const silentMp3Base64 = "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2YzU4LjY1LjEwMAAAAAAAAAAAAAAA//tExAAAAFhAAAAjAAAAAAAAAAADSAwMEEQAACxAgAABOAAAACwAAAAAAAAAABYFAAEABQAAAAAAAAAAAAAAAAAAAAAAAAAAAID/2b/X8AAAAAAAAAAAAAAAAAAAAAAABFTEFZRVJDIDIuMAAAAAAWU0VSVkVSICAwLjMuMC4wLjAAAAAfQ09NTUVOVDMwMDAtMTM2NiAtMTM2NiAtMTAwMCAgIDMyICAgIDMyICAgIDIxNiAgIDMzICAgICAwMCAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgIDAgICAgPTEzOTgyNzk3MTY=";

  // Audio references
  const moveSound = useRef(new Audio('/sounds/move.mp3'));
  const captureSound = useRef(new Audio('/sounds/move.mp3')); // Changed to move.mp3 for initial setup
  const gameOverSound = useRef(new Audio('/sounds/move.mp3')); // Changed to move.mp3 for initial setup

  // Utility function to play sound safely
  const playSound = useCallback((audioRef: React.MutableRefObject<HTMLAudioElement>) => {
    // If the original src path is still set, replace it with the silent base64 placeholder.
    // This handles cases where actual sound files are not provided.
    // The conditional check for window.location.origin is crucial to avoid issues in environments
    // where audioRef.current.src might already be a data URI or blob URL.
    if (audioRef.current.src.startsWith(window.location.origin + '/sounds/')) {
      audioRef.current.src = silentMp3Base64;
    }

    // Attempt to play, but catch and ignore errors if the browser blocks autoplay
    // or if the audio context isn't ready.
    audioRef.current.currentTime = 0; // Rewind to start for quick repeated plays
    audioRef.current.play().catch(e => {
      console.warn("Audio playback failed (e.g., autoplay blocked or no user interaction):", e.message);
      // We don't want to stop the game for this, just log it.
    });
  }, [silentMp3Base64]); // silentMp3Base64 is a constant, but explicitly listing it for clarity.

  const resetGame = useCallback(() => {
    setGame(new Chess());
    setSelectedSquare(null);
    setPossibleMoves([]);
    setGameStatus('');
    setMessage('');
    setAiThinking(false);
    setCapturedByWhite([]); // Reset captured pieces
    setCapturedByBlack([]); // Reset captured pieces
    setPromotionSquare(null); // Reset promotion state
    setHasGameEnded(false); // Reset game ended status
  }, []); // No external dependencies, state setters are stable.

  useEffect(() => {
    resetGame();
  }, [mode, difficulty, playerColor, resetGame]); // Dependencies for re-running resetGame when relevant props change.

  useEffect(() => {
    const updateGameStatus = () => {
      let currentStatus = '';
      if (game.isCheckmate()) {
        const winningColor = game.turn() === 'w' ? 'Black' : 'White';
        if (mode === GameMode.PlayerVsComputer && playerColor !== null) {
          // If it's the player's turn (meaning they are checkmated)
          if (game.turn() === playerColor) {
            currentStatus = 'You lose, checkmated!';
          } else {
            // It's the opponent's turn (meaning AI is checkmated, player wins)
            currentStatus = 'Checkmate! You win!';
          }
        } else {
          // Two-player mode or playerColor not set
          currentStatus = `Checkmate! ${winningColor} wins!`;
        }
      } else if (game.isDraw() || game.isStalemate() || game.isThreefoldRepetition() || game.isInsufficientMaterial()) {
        currentStatus = 'It\'s a Draw!'; // Consolidate all draw conditions
      } else {
        // Regular turn message
        let turnPlayer = game.turn() === 'w' ? 'White' : 'Black';
        if (mode === GameMode.PlayerVsComputer && playerColor !== null) {
          turnPlayer = game.turn() === playerColor ? 'Your' : 'AI\'s';
        }
        currentStatus = `${turnPlayer} turn`;
      }
      setGameStatus(currentStatus);

      if (game.isGameOver() && !hasGameEnded) {
        setHasGameEnded(true);
        playSound(gameOverSound);
      }
    };
    updateGameStatus();

    // AI's turn logic for Player vs. Computer mode
    const isAITurn = mode === GameMode.PlayerVsComputer && playerColor !== null && game.turn() !== playerColor;

    if (isAITurn && !game.isGameOver() && !aiThinking) {
      setAiThinking(true);
      setMessage('AI is thinking...');
      setTimeout(async () => {
        const proposedMove = makeAIMove(game, difficulty as Difficulty);
        
        let moveResult: Move | null = null;
        if (proposedMove) {
          moveResult = game.move(proposedMove);
        }

        if (moveResult) {
          if (moveResult.captured) {
            playSound(captureSound); // Play capture sound
            if (moveResult.color === 'w') { // White AI captured a piece
              setCapturedByWhite(prev => [...prev, moveResult.captured!]);
            } else { // Black AI captured a piece
              setCapturedByBlack(prev => [...prev, moveResult.captured!]);
            }
          } else {
            playSound(moveSound); // Play move sound
          }
          setGame(new Chess(game.fen())); // Force re-render with new FEN
          setMessage('');
        } else {
          console.error("AI failed to make a valid move.");
          setMessage("AI failed to make a valid move.");
        }
        setAiThinking(false);
      }, difficulty === Difficulty.Easy ? 500 : 1000); // Simulate thinking time
    }
  }, [game, mode, difficulty, playerColor, aiThinking, hasGameEnded, playSound, gameOverSound, captureSound, moveSound, setAiThinking, setCapturedByBlack, setCapturedByWhite, setGame, setMessage, setGameStatus, setHasGameEnded]);


  const undoMove = useCallback(() => {
    if (game.history().length === 0) {
      return;
    }

    // Reset game ended status if we are undoing a move that ended the game
    if (game.isGameOver() && hasGameEnded) {
      setHasGameEnded(false);
    }

    const undoneMove = game.undo(); // Undo the last move
    if (undoneMove && undoneMove.captured) {
      if (undoneMove.color === 'w') { // White's move was undone, so a black piece was "un-captured" by White
        setCapturedByWhite(prev => {
          const index = prev.lastIndexOf(undoneMove.captured!); // Remove the last instance of this piece
          if (index > -1) {
            return prev.slice(0, index).concat(prev.slice(index + 1));
          }
          return prev;
        });
      } else { // Black's move was undone, so a white piece was "un-captured" by Black
        setCapturedByBlack(prev => {
          const index = prev.lastIndexOf(undoneMove.captured!);
          if (index > -1) {
            return prev.slice(0, index).concat(prev.slice(index + 1));
          }
          return prev;
        });
      }
    }

    // In Player vs. Computer mode, if undoing brings it back to AI's turn,
    // undo again to put it back to the human player's turn.
    // This handles the case where the AI has already made its move.
    if (mode === GameMode.PlayerVsComputer && playerColor !== null && game.turn() !== playerColor && game.history().length > 0) {
      const aiUndoneMove = game.undo(); // Undo the AI's previous move
      if (aiUndoneMove && aiUndoneMove.captured) {
        if (aiUndoneMove.color === 'w') { // AI (white) move undone
          setCapturedByWhite(prev => {
            const index = prev.lastIndexOf(aiUndoneMove.captured!);
            if (index > -1) {
              return prev.slice(0, index).concat(prev.slice(index + 1));
            }
            return prev;
          });
        } else { // AI (black) move undone
          setCapturedByBlack(prev => {
            const index = prev.lastIndexOf(aiUndoneMove.captured!);
            if (index > -1) {
              return prev.slice(0, index).concat(prev.slice(index + 1));
            }
            return prev;
          });
        }
      }
    }

    setGame(new Chess(game.fen()));
    setSelectedSquare(null);
    setPossibleMoves([]);
    setMessage('');
    setAiThinking(false); // Ensure AI thinking state is reset
    setPromotionSquare(null); // Clear promotion state on undo
  }, [game, mode, playerColor, hasGameEnded, setGame, setSelectedSquare, setPossibleMoves, setMessage, setAiThinking, setPromotionSquare, setCapturedByWhite, setCapturedByBlack]);

  const handlePromotionSelection = useCallback((promotionType: PieceSymbol) => {
    if (!selectedSquare || !promotionSquare) return;

    try {
      const moveResult = game.move({
        from: selectedSquare,
        to: promotionSquare,
        promotion: promotionType,
      });

      if (moveResult) {
        if (moveResult.captured) {
          playSound(captureSound); // Play capture sound
          if (moveResult.color === 'w') { // White captured a piece
            setCapturedByWhite(prev => [...prev, moveResult.captured!]);
          } else { // Black captured a piece
            setCapturedByBlack(prev => [...prev, moveResult.captured!]);
          }
        } else {
          playSound(moveSound); // Play move sound
        }
        setGame(new Chess(game.fen()));
        setSelectedSquare(null);
        setPossibleMoves([]);
        setPromotionSquare(null); // Clear promotion state
        setMessage('');
      } else {
        setMessage('Invalid promotion choice, please try again.');
      }
    } catch (e) {
      console.error("Error during pawn promotion:", e);
      setMessage('Error during promotion, please try again.');
    }
  }, [game, selectedSquare, promotionSquare, playSound, captureSound, moveSound, setCapturedByWhite, setCapturedByBlack, setGame, setSelectedSquare, setPossibleMoves, setPromotionSquare, setMessage]);

  const onSquareClick = useCallback((square: Square) => {
    // Prevent human player from moving if it's AI's turn in PvC mode, or if promotion is pending
    if (game.isGameOver() || aiThinking || promotionSquare || (mode === GameMode.PlayerVsComputer && game.turn() !== playerColor)) return;

    if (selectedSquare) {
      const pieceToMove = game.get(selectedSquare);
      const isPawnPromotion =
        pieceToMove?.type === 'p' &&
        possibleMoves.includes(square) && // Ensure it's a legal move for the pawn
        ((pieceToMove.color === 'w' && square.endsWith('8')) ||
         (pieceToMove.color === 'b' && square.endsWith('1')));

      if (isPawnPromotion) {
        setPromotionSquare(square); // Store target square for promotion
        setMessage('Choose a piece for promotion!');
        return; // Halt here, wait for promotion selection
      }

      // Try to make a regular move (non-promotion)
      try {
        const moveResult = game.move({
          from: selectedSquare,
          to: square,
        });

        if (moveResult) {
          if (moveResult.captured) {
            playSound(captureSound); // Play capture sound
            if (moveResult.color === 'w') { // White captured a piece
              setCapturedByWhite(prev => [...prev, moveResult.captured!]);
            } else { // Black captured a piece
              setCapturedByBlack(prev => [...prev, moveResult.captured!]);
            }
          } else {
            playSound(moveSound); // Play move sound
          }
          setGame(new Chess(game.fen())); // Create new Chess instance to force state update
          setSelectedSquare(null);
          setPossibleMoves([]);
          setMessage('');
        } else {
          // Invalid move, maybe select new piece or re-select
          const piece = game.get(square);
          if (piece && piece.color === game.turn()) {
            setSelectedSquare(square);
            setPossibleMoves(game.moves({ square, verbose: true }).map(m => m.to));
            setMessage('');
          } else {
            setSelectedSquare(null);
            setPossibleMoves([]);
            setMessage('Invalid move or selected square');
          }
        }
      } catch (e) {
        setSelectedSquare(null);
        setPossibleMoves([]);
        setMessage('Invalid move');
      }
    } else {
      // Select a piece
      const piece = game.get(square);
      if (piece && piece.color === game.turn()) {
        setSelectedSquare(square);
        setPossibleMoves(game.moves({ square, verbose: true }).map(m => m.to));
        setMessage('');
      } else {
        setMessage('No piece selected or not your turn');
      }
    }
  }, [
    game, selectedSquare, possibleMoves, aiThinking, promotionSquare, mode, playerColor,
    playSound, captureSound, moveSound, setCapturedByWhite, setCapturedByBlack,
    setGame, setSelectedSquare, setPossibleMoves, setPromotionSquare, setMessage
  ]);

  const isBoardFlipped = mode === GameMode.PlayerVsComputer && playerColor === 'b';

  const renderSquare = (square: Square) => {
    const [file, rank] = square.split('');
    // Updated colors for better contrast for both black and white pieces
    const isLight = (file.charCodeAt(0) - 'a'.charCodeAt(0) + parseInt(rank)) % 2 === 0;
    // Changed to gray shades for consistent contrast with text-white and text-black
    const backgroundColor = isLight ? 'bg-gray-200' : 'bg-gray-700'; 
    const piece = game.get(square);

    const isSelected = selectedSquare === square;
    const isPossibleMove = possibleMoves.includes(square);
    const hasLastMove = game.history({ verbose: true }).length > 0;
    const lastMove = hasLastMove ? game.history({ verbose: true })[game.history({ verbose: true }).length - 1] : null;
    const isLastMoveOrigin = lastMove && lastMove.from === square;
    const isLastMoveDest = lastMove && lastMove.to === square;

    let extraClasses = '';
    if (isSelected) {
      extraClasses = 'border-4 border-blue-500 ring-4 ring-blue-500';
    } else if (isPossibleMove) {
      extraClasses = 'hover:bg-blue-300 cursor-pointer relative';
    } else if (isLastMoveOrigin || isLastMoveDest) {
      extraClasses = 'bg-yellow-300 bg-opacity-70';
    }

    return (
      <div
        key={square}
        className={`w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center text-4xl sm:text-5xl font-bold relative ${backgroundColor} ${extraClasses} transition-colors duration-100`}
        onClick={() => onSquareClick(square)}
        aria-label={`Square ${square}`}
      >
        {piece && (
          // Apply inverse rotation to pieces if the board is flipped
          // Explicitly set text color to ensure visual distinction
          <span className={`${isBoardFlipped ? 'rotate-180 transform' : ''} ${piece.color === 'w' ? 'text-white' : 'text-black'}`}>
            {getPieceSymbol(piece.type, piece.color)}
          </span>
        )}
        {isPossibleMove && !piece && (
          <div className="absolute w-4 h-4 rounded-full bg-blue-500 opacity-50"></div>
        )}
        {isPossibleMove && piece && (
          <div className="absolute w-full h-full border-4 border-blue-500 rounded-full opacity-50"></div>
        )}
      </div>
    );
  };

  const getPieceSymbol = (type: PieceSymbol, color: Color) => {
    const pieceSymbols: Record<Color, Record<PieceSymbol, string>> = {
      b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' },
      w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' },
    };
    return pieceSymbols[color][type];
  };

  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1']; // White at bottom

  return (
    <div className="flex flex-col items-center">
      <div className="text-2xl font-semibold mb-4 text-center text-gray-200">
        {gameStatus}
        {game.isCheck() && !game.isCheckmate() && <span className="text-red-500 ml-2">(Check!)</span>}
      </div>
      {message && <div className="text-lg text-yellow-400 mb-2">{message}</div>}
      {aiThinking && <div className="text-lg text-blue-400 mb-2">AI is thinking...</div>}

      {/* Display pieces captured BY BLACK (which are white pieces) */}
      <div className="flex flex-col items-center mb-4">
        <h3 className="text-xl font-semibold text-gray-100 mb-2">Captured by Black:</h3>
        <div className="flex justify-center flex-wrap gap-1 text-4xl">
          {capturedByBlack.map((pieceType, index) => (
            <span key={`cb-${index}`} className="text-white" aria-label={`White ${pieceType}`}>
              {getPieceSymbol(pieceType, 'w')}
            </span>
          ))}
        </div>
      </div>

      {/* Main chessboard container with border and conditional rotation */}
      <div className={`grid grid-cols-8 gap-0 border-4 border-red-900 shadow-xl rounded-lg overflow-hidden ${isBoardFlipped ? 'rotate-180 transform' : ''}`}>
        {ranks.map((rank) => (
          <React.Fragment key={rank}>
            {files.map((file) => renderSquare(`${file}${rank}` as Square))}
          </React.Fragment>
        ))}
      </div>
      <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 mt-6">
        <button
          onClick={undoMove}
          disabled={game.history().length === 0 || aiThinking || game.isGameOver() || promotionSquare !== null}
          className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white font-semibold rounded-lg shadow-md transform transition-transform duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Undo Last Move"
        >
          Undo Move
        </button>
      </div>

      {/* Display pieces captured BY WHITE (which are black pieces) */}
      <div className="flex flex-col items-center mt-4">
        <h3 className="text-xl font-semibold text-gray-100 mb-2">Captured by White:</h3>
        <div className="flex justify-center flex-wrap gap-1 text-4xl">
          {capturedByWhite.map((pieceType, index) => (
            <span key={`cw-${index}`} className="text-black" aria-label={`Black ${pieceType}`}>
              {getPieceSymbol(pieceType, 'b')}
            </span>
          ))}
        </div>
      </div>

      {/* Promotion UI Overlay */}
      {promotionSquare && (
        <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-gray-800 p-6 rounded-lg shadow-xl text-center">
            <h3 className="text-2xl font-semibold text-white mb-4">Promote Pawn to:</h3>
            <div className="flex gap-4 justify-center">
              {['q', 'r', 'b', 'n'].map((type: PieceSymbol) => (
                <button
                  key={type}
                  onClick={() => handlePromotionSelection(type)}
                  className={`px-6 py-3 bg-blue-600 hover:bg-blue-700 ${game.turn() === 'w' ? 'text-white' : 'text-black'} text-5xl rounded-lg shadow-md transform transition-transform duration-200 hover:scale-110`}
                  aria-label={`Promote to ${type}`}
                >
                  {getPieceSymbol(type, game.turn())}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chessboard;