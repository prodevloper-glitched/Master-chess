import { Chess, Move, PieceSymbol, Color } from 'chess.js';

export enum GameMode {
  PlayerVsComputer = 'playerVsComputer',
  TwoPlayers = 'twoPlayers',
}

export enum Difficulty {
  Easy = 'easy',
  Medium = 'medium',
  Hard = 'hard',
}

// Basic piece values for evaluation
const PIECE_VALUES: { [key in PieceSymbol]: number } = {
  p: 10,
  n: 30,
  b: 30,
  r: 50,
  q: 90,
  k: 900, // King value is high to represent its importance, not material value
};

/**
 * Evaluates the board state from the perspective of the current player.
 * A positive score is good for the current player, negative is bad.
 *
 * @param game The current Chess.js game instance.
 * @returns The evaluation score.
 */
function evaluateBoard(game: Chess): number {
  let score = 0;
  game.board().forEach(row => {
    row.forEach(square => {
      if (square) {
        const value = PIECE_VALUES[square.type];
        if (square.color === game.turn()) {
          score += value;
        } else {
          score -= value;
        }
      }
    });
  });
  return score;
}

/**
 * Makes an AI move based on the selected difficulty.
 *
 * @param game The current Chess.js game instance.
 * @param difficulty The AI difficulty level.
 * @returns The chosen AI move.
 */
export function makeAIMove(game: Chess, difficulty: Difficulty): Move {
  const legalMoves = game.moves({ verbose: true });

  if (legalMoves.length === 0) {
    return null as any; // Should not happen in a valid game state unless game is over
  }

  switch (difficulty) {
    case Difficulty.Easy:
      // Easy: Random legal move
      const randomIndex = Math.floor(Math.random() * legalMoves.length);
      return legalMoves[randomIndex];

    case Difficulty.Medium:
      // Medium: One-ply lookahead, choose move that maximizes material difference
      let bestMoveMedium: Move | null = null;
      let bestScoreMedium = -Infinity; // AI is playing for Black, wants to minimize White's score, maximize its own

      for (const move of legalMoves) {
        game.move(move);
        const score = -evaluateBoard(game); // Evaluate from opponent's perspective, then negate
        game.undo(); // Undo the move
        if (score > bestScoreMedium) {
          bestScoreMedium = score;
          bestMoveMedium = move;
        }
      }
      return bestMoveMedium!;

    case Difficulty.Hard:
      // Hard: Two-ply minimax with alpha-beta pruning (simplified for client-side)
      // This is a basic implementation and can be further optimized or replaced with a more robust engine.
      // For truly hard AI, integration with a powerful AI model like Gemini for strategic suggestions would be ideal.
      // Placeholder for Gemini integration: The Chessboard component now directly uses aiUtils.ts for Hard mode.
      // This logic will serve as a fallback or a simpler "Hard" if Gemini integration isn't fully enabled or fails.

      let bestMoveHard: Move | null = null;
      let bestScoreHard = -Infinity; // For the current player (AI), maximizing score

      for (const move1 of legalMoves) {
        game.move(move1); // Make first move

        if (game.isGameOver()) {
          game.undo();
          return move1; // If this move ends the game, take it immediately.
        }

        let minOpponentScore = Infinity;
        const opponentMoves = game.moves({ verbose: true });
        if (opponentMoves.length === 0) { // Opponent has no moves (checkmate or stalemate)
             minOpponentScore = -evaluateBoard(game); // Evaluate final position
        } else {
            for (const move2 of opponentMoves) {
                game.move(move2); // Opponent's response
                const score = -evaluateBoard(game); // Evaluate from opponent's perspective, then negate
                minOpponentScore = Math.min(minOpponentScore, score);
                game.undo(); // Undo opponent's move
            }
        }
        game.undo(); // Undo first move

        if (-minOpponentScore > bestScoreHard) { // Negate opponent's score to get current player's score
          bestScoreHard = -minOpponentScore;
          bestMoveHard = move1;
        }
      }
      return bestMoveHard || legalMoves[0]; // Fallback to first legal move if no clear best move (shouldn't happen)

    default:
      return legalMoves[0]; // Default to first legal move
  }
}