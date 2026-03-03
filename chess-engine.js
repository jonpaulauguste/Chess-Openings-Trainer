/**
 * Minimal chess engine for the repertoire trainer.
 * Handles board representation, legal move generation, and FEN parsing.
 */
class ChessEngine {
  static PIECES = {
    K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
    k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'
  };

  static START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  constructor() {
    this.reset();
  }

  reset() {
    this.loadFEN(ChessEngine.START_FEN);
  }

  clone() {
    const c = new ChessEngine();
    c.board = this.board.map(row => [...row]);
    c.turn = this.turn;
    c.castling = { ...this.castling };
    c.enPassant = this.enPassant;
    c.halfMoves = this.halfMoves;
    c.fullMoves = this.fullMoves;
    return c;
  }

  loadFEN(fen) {
    const parts = fen.split(' ');
    this.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    const rows = parts[0].split('/');
    for (let r = 0; r < 8; r++) {
      let c = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') {
          c += parseInt(ch);
        } else {
          this.board[r][c] = ch;
          c++;
        }
      }
    }
    this.turn = (parts[1] || 'w') === 'w' ? 'white' : 'black';
    const cast = parts[2] || 'KQkq';
    this.castling = {
      K: cast.includes('K'), Q: cast.includes('Q'),
      k: cast.includes('k'), q: cast.includes('q')
    };
    this.enPassant = (parts[3] && parts[3] !== '-') ? this._algebraicToCoord(parts[3]) : null;
    this.halfMoves = parseInt(parts[4]) || 0;
    this.fullMoves = parseInt(parts[5]) || 1;
  }

  getFEN() {
    let fen = '';
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      for (let c = 0; c < 8; c++) {
        if (this.board[r][c]) {
          if (empty) { fen += empty; empty = 0; }
          fen += this.board[r][c];
        } else {
          empty++;
        }
      }
      if (empty) fen += empty;
      if (r < 7) fen += '/';
    }
    fen += ' ' + (this.turn === 'white' ? 'w' : 'b');
    let cast = '';
    if (this.castling.K) cast += 'K';
    if (this.castling.Q) cast += 'Q';
    if (this.castling.k) cast += 'k';
    if (this.castling.q) cast += 'q';
    fen += ' ' + (cast || '-');
    fen += ' ' + (this.enPassant ? this._coordToAlgebraic(this.enPassant[0], this.enPassant[1]) : '-');
    fen += ' ' + this.halfMoves + ' ' + this.fullMoves;
    return fen;
  }

  _algebraicToCoord(sq) {
    return [8 - parseInt(sq[1]), sq.charCodeAt(0) - 97];
  }

  _coordToAlgebraic(r, c) {
    return String.fromCharCode(97 + c) + (8 - r);
  }

  _isWhite(piece) { return piece && piece === piece.toUpperCase(); }
  _isBlack(piece) { return piece && piece === piece.toLowerCase(); }
  _isOwn(piece) { return this.turn === 'white' ? this._isWhite(piece) : this._isBlack(piece); }
  _isEnemy(piece) { return piece && !this._isOwn(piece); }
  _inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

  /**
   * Get all pseudo-legal moves from a square.
   */
  _pseudoMoves(r, c) {
    const piece = this.board[r][c];
    if (!piece) return [];
    const moves = [];
    const isWhite = this._isWhite(piece);
    const type = piece.toLowerCase();

    const addMove = (tr, tc, special) => {
      if (this._inBounds(tr, tc)) moves.push({ from: [r, c], to: [tr, tc], special });
    };

    if (type === 'p') {
      const dir = isWhite ? -1 : 1;
      const startRow = isWhite ? 6 : 1;
      // Forward
      if (this._inBounds(r + dir, c) && !this.board[r + dir][c]) {
        addMove(r + dir, c, (r + dir === 0 || r + dir === 7) ? 'promotion' : null);
        if (r === startRow && !this.board[r + 2 * dir][c]) {
          addMove(r + 2 * dir, c, 'double');
        }
      }
      // Captures
      for (const dc of [-1, 1]) {
        const tr = r + dir, tc = c + dc;
        if (!this._inBounds(tr, tc)) continue;
        if (this.board[tr][tc] && (isWhite ? this._isBlack(this.board[tr][tc]) : this._isWhite(this.board[tr][tc]))) {
          addMove(tr, tc, (tr === 0 || tr === 7) ? 'promotion' : null);
        }
        // En passant
        if (this.enPassant && this.enPassant[0] === tr && this.enPassant[1] === tc) {
          addMove(tr, tc, 'enpassant');
        }
      }
    } else if (type === 'n') {
      for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
        const tr = r + dr, tc = c + dc;
        if (this._inBounds(tr, tc) && !(this.board[tr][tc] && (isWhite ? this._isWhite(this.board[tr][tc]) : this._isBlack(this.board[tr][tc])))) {
          addMove(tr, tc);
        }
      }
    } else if (type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const tr = r + dr, tc = c + dc;
          if (this._inBounds(tr, tc) && !(this.board[tr][tc] && (isWhite ? this._isWhite(this.board[tr][tc]) : this._isBlack(this.board[tr][tc])))) {
            addMove(tr, tc);
          }
        }
      }
      // Castling
      const row = isWhite ? 7 : 0;
      if (r === row && c === 4) {
        if ((isWhite ? this.castling.K : this.castling.k) &&
            !this.board[row][5] && !this.board[row][6] && this.board[row][7] &&
            this.board[row][7].toLowerCase() === 'r') {
          addMove(row, 6, 'castle-king');
        }
        if ((isWhite ? this.castling.Q : this.castling.q) &&
            !this.board[row][3] && !this.board[row][2] && !this.board[row][1] && this.board[row][0] &&
            this.board[row][0].toLowerCase() === 'r') {
          addMove(row, 2, 'castle-queen');
        }
      }
    } else {
      // Sliding pieces
      const directions = [];
      if (type === 'r' || type === 'q') directions.push([-1,0],[1,0],[0,-1],[0,1]);
      if (type === 'b' || type === 'q') directions.push([-1,-1],[-1,1],[1,-1],[1,1]);
      for (const [dr, dc] of directions) {
        let tr = r + dr, tc = c + dc;
        while (this._inBounds(tr, tc)) {
          if (this.board[tr][tc]) {
            if (isWhite ? this._isBlack(this.board[tr][tc]) : this._isWhite(this.board[tr][tc])) {
              addMove(tr, tc);
            }
            break;
          }
          addMove(tr, tc);
          tr += dr;
          tc += dc;
        }
      }
    }
    return moves;
  }

  _isSquareAttacked(r, c, byColor) {
    for (let rr = 0; rr < 8; rr++) {
      for (let cc = 0; cc < 8; cc++) {
        const p = this.board[rr][cc];
        if (!p) continue;
        if (byColor === 'white' && !this._isWhite(p)) continue;
        if (byColor === 'black' && !this._isBlack(p)) continue;
        const moves = this._pseudoMoves(rr, cc);
        if (moves.some(m => m.to[0] === r && m.to[1] === c)) return true;
      }
    }
    return false;
  }

  _findKing(color) {
    const king = color === 'white' ? 'K' : 'k';
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++)
        if (this.board[r][c] === king) return [r, c];
    return null;
  }

  isInCheck(color) {
    color = color || this.turn;
    const kp = this._findKing(color);
    if (!kp) return false;
    return this._isSquareAttacked(kp[0], kp[1], color === 'white' ? 'black' : 'white');
  }

  /**
   * Get all legal moves from a square.
   */
  getLegalMoves(r, c) {
    const piece = this.board[r][c];
    if (!piece || !this._isOwn(piece)) return [];
    const pseudo = this._pseudoMoves(r, c);
    return pseudo.filter(move => {
      const clone = this.clone();
      clone._applyMoveRaw(move);
      // After "our" move, check if our king is safe
      clone.turn = this.turn; // keep same turn for checking
      return !clone.isInCheck(this.turn);
    });
  }

  /**
   * Get all legal moves for the current side.
   */
  getAllLegalMoves() {
    const moves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (this.board[r][c] && this._isOwn(this.board[r][c])) {
          moves.push(...this.getLegalMoves(r, c));
        }
      }
    }
    return moves;
  }

  _applyMoveRaw(move) {
    const { from, to, special } = move;
    const piece = this.board[from[0]][from[1]];
    this.board[to[0]][to[1]] = piece;
    this.board[from[0]][from[1]] = null;

    if (special === 'enpassant') {
      const dir = this._isWhite(piece) ? 1 : -1;
      this.board[to[0] + dir][to[1]] = null;
    }
    if (special === 'castle-king') {
      const row = to[0];
      this.board[row][5] = this.board[row][7];
      this.board[row][7] = null;
    }
    if (special === 'castle-queen') {
      const row = to[0];
      this.board[row][3] = this.board[row][0];
      this.board[row][0] = null;
    }
    if (special === 'promotion') {
      this.board[to[0]][to[1]] = this._isWhite(piece) ? (move.promotionPiece || 'Q') : (move.promotionPiece || 'q');
    }
    if (special === 'double') {
      const epRow = (from[0] + to[0]) / 2;
      this.enPassant = [epRow, to[1]];
    } else {
      this.enPassant = null;
    }
  }

  /**
   * Make a move. Returns move notation or null if illegal.
   */
  makeMove(fromR, fromC, toR, toC, promotionPiece) {
    const legal = this.getLegalMoves(fromR, fromC);
    const move = legal.find(m => m.to[0] === toR && m.to[1] === toC);
    if (!move) return null;

    if (move.special === 'promotion' && promotionPiece) {
      move.promotionPiece = this.turn === 'white' ? promotionPiece.toUpperCase() : promotionPiece.toLowerCase();
    }

    const notation = this._toSAN(move);

    // Update castling rights
    const piece = this.board[fromR][fromC];
    if (piece === 'K') { this.castling.K = false; this.castling.Q = false; }
    if (piece === 'k') { this.castling.k = false; this.castling.q = false; }
    if (piece === 'R' && fromR === 7 && fromC === 7) this.castling.K = false;
    if (piece === 'R' && fromR === 7 && fromC === 0) this.castling.Q = false;
    if (piece === 'r' && fromR === 0 && fromC === 7) this.castling.k = false;
    if (piece === 'r' && fromR === 0 && fromC === 0) this.castling.q = false;
    if (toR === 0 && toC === 7) this.castling.k = false;
    if (toR === 0 && toC === 0) this.castling.q = false;
    if (toR === 7 && toC === 7) this.castling.K = false;
    if (toR === 7 && toC === 0) this.castling.Q = false;

    // Half move clock
    if (piece.toLowerCase() === 'p' || this.board[toR][toC]) {
      this.halfMoves = 0;
    } else {
      this.halfMoves++;
    }

    this._applyMoveRaw(move);

    if (this.turn === 'black') this.fullMoves++;
    this.turn = this.turn === 'white' ? 'black' : 'white';

    return notation;
  }

  /**
   * Make a move from SAN (e.g. "e4", "Nf3", "O-O").
   */
  makeMoveFromSAN(san) {
    const moves = this.getAllLegalMoves();
    for (const move of moves) {
      const notation = this._toSAN(move);
      // Compare without check symbols
      const cleanNotation = notation.replace(/[+#]/g, '');
      const cleanSan = san.replace(/[+#]/g, '');
      if (cleanNotation === cleanSan) {
        return this.makeMove(move.from[0], move.from[1], move.to[0], move.to[1], move.promotionPiece);
      }
    }
    return null;
  }

  _toSAN(move) {
    const { from, to, special } = move;
    const piece = this.board[from[0]][from[1]];
    const type = piece.toLowerCase();

    if (special === 'castle-king') return 'O-O';
    if (special === 'castle-queen') return 'O-O-O';

    let san = '';
    const isCapture = !!this.board[to[0]][to[1]] || special === 'enpassant';

    if (type === 'p') {
      if (isCapture) san += String.fromCharCode(97 + from[1]);
    } else {
      san += type.toUpperCase();
      // Disambiguation
      const others = this.getAllLegalMoves().filter(m =>
        m.from[0] !== from[0] || m.from[1] !== from[1]
      ).filter(m =>
        this.board[m.from[0]][m.from[1]] &&
        this.board[m.from[0]][m.from[1]].toLowerCase() === type &&
        m.to[0] === to[0] && m.to[1] === to[1] &&
        this._isOwn(this.board[m.from[0]][m.from[1]])
      );
      if (others.length > 0) {
        if (others.every(m => m.from[1] !== from[1])) {
          san += String.fromCharCode(97 + from[1]);
        } else if (others.every(m => m.from[0] !== from[0])) {
          san += (8 - from[0]);
        } else {
          san += String.fromCharCode(97 + from[1]) + (8 - from[0]);
        }
      }
    }

    if (isCapture) san += 'x';
    san += this._coordToAlgebraic(to[0], to[1]);

    if (special === 'promotion') {
      san += '=' + (move.promotionPiece || 'Q').toUpperCase();
    }

    // Check / checkmate
    const clone = this.clone();
    clone._applyMoveRaw(move);
    clone.turn = clone.turn === 'white' ? 'black' : 'white';
    // Swap turn for clone to represent next side
    const nextTurn = this.turn === 'white' ? 'black' : 'white';
    clone.turn = nextTurn;
    if (clone.isInCheck(nextTurn)) {
      if (clone.getAllLegalMoves().length === 0) {
        san += '#';
      } else {
        san += '+';
      }
    }

    return san;
  }

  isCheckmate() {
    return this.isInCheck() && this.getAllLegalMoves().length === 0;
  }

  isStalemate() {
    return !this.isInCheck() && this.getAllLegalMoves().length === 0;
  }
}

// Export for use
if (typeof module !== 'undefined') module.exports = ChessEngine;
