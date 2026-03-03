/**
 * Chess Repertoire Trainer - Main Application
 */
(function () {
  'use strict';

  // ===== STATE =====
  const state = {
    // Explore view
    engine: new ChessEngine(),
    moveHistory: [],    // [{san, fen}]
    currentMoveIndex: -1,
    selectedSquare: null,
    flipped: false,
    activeOpening: null,

    // Repertoire
    repertoire: { white: [], black: [] },
    repColor: 'white',
    repEngine: new ChessEngine(),
    repMoveHistory: [],
    repCurrentMoveIndex: -1,
    repFlipped: false,
    repSelectedLine: null,

    // Training
    trainEngine: new ChessEngine(),
    trainColor: 'white',
    trainFlipped: false,
    trainActive: false,
    trainLine: null,
    trainComputedMoves: [],
    trainMoveIndex: 0,
    trainScore: { correct: 0, incorrect: 0 },
    trainSelectedSquare: null,
    trainMode: 'learn',           // 'learn' or 'test'
    trainShowingHint: false,
    trainArrowFrom: null,
    trainArrowTo: null,
    trainProgress: {},            // { lineId: { attempts, completions, mistakes, moveErrors, lastPracticed } }

    // Chess.com
    chesscomUsername: null,
    chesscomProfile: null,
    chesscomStats: null,
    chesscomGames: null,
  };

  // ===== PERSISTENCE =====
  function saveRepertoire() {
    localStorage.setItem('chess-repertoire', JSON.stringify(state.repertoire));
  }

  function loadRepertoire() {
    try {
      const data = localStorage.getItem('chess-repertoire');
      if (data) {
        state.repertoire = JSON.parse(data);
      }
    } catch (e) {
      console.warn('Failed to load repertoire:', e);
    }
  }

  // ===== TOAST =====
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  // ===== CHESS PIECE UNICODE =====
  // Use filled glyphs for both sides; color controlled via CSS
  const PIECE_UNICODE = {
    K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟',
    k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'
  };

  // ===== ANIMATION & DRAG-AND-DROP =====
  function getSquareFromPoint(boardEl, clientX, clientY, flipped) {
    const rect = boardEl.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    const displayC = Math.floor(x / (rect.width / 8));
    const displayR = Math.floor(y / (rect.height / 8));
    return {
      r: flipped ? 7 - displayR : displayR,
      c: flipped ? 7 - displayC : displayC
    };
  }

  function animatePieceMove(boardElId, fromR, fromC, toR, toC, flipped) {
    const boardEl = document.getElementById(boardElId);
    if (!boardEl) return;
    const squares = boardEl.querySelectorAll('.square');
    const fromDR = flipped ? 7 - fromR : fromR;
    const fromDC = flipped ? 7 - fromC : fromC;
    const toDR = flipped ? 7 - toR : toR;
    const toDC = flipped ? 7 - toC : toC;
    const fromSq = squares[fromDR * 8 + fromDC];
    const toSq = squares[toDR * 8 + toDC];
    if (!fromSq || !toSq) return;
    const destPiece = toSq.querySelector('.piece');
    if (!destPiece) return;
    const boardRect = boardEl.getBoundingClientRect();
    const fromRect = fromSq.getBoundingClientRect();
    const toRect = toSq.getBoundingClientRect();
    destPiece.style.visibility = 'hidden';
    const floater = destPiece.cloneNode(true);
    floater.classList.add('animating-piece');
    floater.style.visibility = 'visible';
    floater.style.position = 'absolute';
    floater.style.left = (fromRect.left - boardRect.left) + 'px';
    floater.style.top = (fromRect.top - boardRect.top) + 'px';
    floater.style.width = fromRect.width + 'px';
    floater.style.height = fromRect.height + 'px';
    floater.style.zIndex = '100';
    floater.style.pointerEvents = 'none';
    boardEl.appendChild(floater);
    requestAnimationFrame(() => {
      floater.style.left = (toRect.left - boardRect.left) + 'px';
      floater.style.top = (toRect.top - boardRect.top) + 'px';
    });
    const cleanup = () => {
      if (floater.parentNode) floater.remove();
      if (destPiece) destPiece.style.visibility = '';
    };
    floater.addEventListener('transitionend', cleanup, { once: true });
    setTimeout(cleanup, 250);
  }

  function startDragTracking(boardEl, e, fromR, fromC, piece, flipped, onSquareClick, onPieceDrop) {
    const startX = e.clientX;
    const startY = e.clientY;
    const isWhite = piece === piece.toUpperCase();
    let isDragging = false;
    let floater = null;
    const squares = boardEl.querySelectorAll('.square');
    const displayR = flipped ? 7 - fromR : fromR;
    const displayC = flipped ? 7 - fromC : fromC;
    const sourceIndex = displayR * 8 + displayC;
    const sourcePieceEl = squares[sourceIndex]?.querySelector('.piece');

    function onMove(ev) {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!isDragging && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
        isDragging = true;
        const sqSize = boardEl.getBoundingClientRect().width / 8;
        floater = document.createElement('span');
        floater.className = `piece ${isWhite ? 'white-piece' : 'black-piece'} dragging-piece`;
        floater.textContent = PIECE_UNICODE[piece];
        floater.style.fontSize = (sqSize * 0.8) + 'px';
        floater.style.left = ev.clientX + 'px';
        floater.style.top = ev.clientY + 'px';
        document.body.appendChild(floater);
        if (sourcePieceEl) sourcePieceEl.style.visibility = 'hidden';
        boardEl.classList.add('dragging');
      }
      if (isDragging && floater) {
        floater.style.left = ev.clientX + 'px';
        floater.style.top = ev.clientY + 'px';
      }
    }

    function onUp(ev) {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      if (isDragging) {
        if (floater) floater.remove();
        if (sourcePieceEl) sourcePieceEl.style.visibility = '';
        boardEl.classList.remove('dragging');
        const target = getSquareFromPoint(boardEl, ev.clientX, ev.clientY, flipped);
        if (target && (target.r !== fromR || target.c !== fromC)) {
          onPieceDrop(fromR, fromC, target.r, target.c);
        } else if (onSquareClick) {
          onSquareClick(fromR, fromC);
        }
      } else {
        if (onSquareClick) onSquareClick(fromR, fromC);
      }
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // ===== BOARD RENDERING =====
  function renderBoard(boardEl, engine, options = {}) {
    const {
      flipped = false,
      selectedSquare = null,
      lastMove = null,
      legalMoves = [],
      interactive = true,
      onSquareClick = null,
      onPieceDrop = null,
      dragColor = null,
      arrowFrom = null,
      arrowTo = null,
    } = options;

    boardEl.innerHTML = '';

    for (let displayR = 0; displayR < 8; displayR++) {
      for (let displayC = 0; displayC < 8; displayC++) {
        const r = flipped ? 7 - displayR : displayR;
        const c = flipped ? 7 - displayC : displayC;

        const sq = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        sq.className = `square ${isLight ? 'light' : 'dark'}`;
        sq.dataset.row = r;
        sq.dataset.col = c;

        // Highlights
        if (selectedSquare && selectedSquare[0] === r && selectedSquare[1] === c) {
          sq.classList.add('selected');
        }
        if (lastMove) {
          if ((lastMove.from[0] === r && lastMove.from[1] === c) ||
              (lastMove.to[0] === r && lastMove.to[1] === c)) {
            sq.classList.add('last-move');
          }
        }

        // Legal move dots
        const isLegal = legalMoves.some(m => m.to[0] === r && m.to[1] === c);
        if (isLegal) {
          if (engine.board[r][c]) {
            sq.classList.add('legal-capture');
          } else {
            sq.classList.add('legal-move');
          }
        }

        // Arrow highlights (for trainer)
        if (arrowFrom && arrowFrom[0] === r && arrowFrom[1] === c) {
          sq.classList.add('arrow-from');
        }
        if (arrowTo && arrowTo[0] === r && arrowTo[1] === c) {
          sq.classList.add('arrow-to');
        }

        // Piece
        const piece = engine.board[r][c];
        if (piece) {
          const pieceSpan = document.createElement('span');
          const isWhitePiece = piece === piece.toUpperCase();
          pieceSpan.className = `piece ${isWhitePiece ? 'white-piece' : 'black-piece'}`;
          pieceSpan.textContent = PIECE_UNICODE[piece];
          sq.appendChild(pieceSpan);
        }

        // Coordinates
        if (displayC === 0) {
          const rankLabel = document.createElement('span');
          rankLabel.className = 'coord-label coord-rank';
          rankLabel.textContent = 8 - r;
          sq.appendChild(rankLabel);
        }
        if (displayR === 7) {
          const fileLabel = document.createElement('span');
          fileLabel.className = 'coord-label coord-file';
          fileLabel.textContent = String.fromCharCode(97 + c);
          sq.appendChild(fileLabel);
        }

        if (interactive && (onSquareClick || onPieceDrop)) {
          const canDragThis = piece && onPieceDrop && dragColor && (
            dragColor === 'both' ||
            (dragColor === 'white' && piece === piece.toUpperCase()) ||
            (dragColor === 'black' && piece === piece.toLowerCase())
          );
          if (canDragThis) sq.classList.add('draggable');
          sq.addEventListener('mousedown', (ev) => {
            if (ev.button !== 0) return;
            if (canDragThis) {
              ev.preventDefault();
              startDragTracking(boardEl, ev, r, c, piece, flipped, onSquareClick, onPieceDrop);
            } else if (onSquareClick) {
              onSquareClick(r, c);
            }
          });
        }

        boardEl.appendChild(sq);
      }
    }
  }

  // ===== MOVE LIST RENDERING =====
  function renderMoveList(container, moveHistory, currentIndex, onMoveClick) {
    container.innerHTML = '';
    for (let i = 0; i < moveHistory.length; i++) {
      if (i % 2 === 0) {
        const num = document.createElement('span');
        num.className = 'move-number';
        num.textContent = Math.floor(i / 2) + 1 + '.';
        container.appendChild(num);
      }
      const moveEl = document.createElement('span');
      moveEl.className = `move-item${i === currentIndex ? ' active' : ''}`;
      moveEl.textContent = moveHistory[i].san;
      moveEl.addEventListener('click', () => onMoveClick(i));
      container.appendChild(moveEl);
    }
    // Auto-scroll to end
    container.scrollTop = container.scrollHeight;
  }

  // ==============================
  //       EXPLORE VIEW
  // ==============================

  function getLastMove() {
    if (state.currentMoveIndex < 0) return null;
    const move = state.moveHistory[state.currentMoveIndex];
    if (!move) return null;
    return move.lastMove || null;
  }

  function getLegalMovesForSelected() {
    if (!state.selectedSquare) return [];
    return state.engine.getLegalMoves(state.selectedSquare[0], state.selectedSquare[1]);
  }

  function refreshExploreBoard() {
    const boardEl = document.getElementById('chessboard');
    renderBoard(boardEl, state.engine, {
      flipped: state.flipped,
      selectedSquare: state.selectedSquare,
      lastMove: getLastMove(),
      legalMoves: getLegalMovesForSelected(),
      onSquareClick: handleExploreBoardClick,
      onPieceDrop: handleExploreDrop,
      dragColor: state.engine.turn,
    });
    renderMoveList(
      document.getElementById('move-list'),
      state.moveHistory,
      state.currentMoveIndex,
      goToExploreMove
    );

    // Update add-to-repertoire button
    const btn = document.getElementById('btn-add-to-repertoire');
    btn.disabled = state.moveHistory.length === 0;

    // Try to identify the current opening
    identifyOpening();
  }

  function handleExploreBoardClick(r, c) {
    const piece = state.engine.board[r][c];

    if (state.selectedSquare) {
      const [sr, sc] = state.selectedSquare;
      // Try to make the move
      const result = tryExploreMove(sr, sc, r, c);
      if (result) {
        state.selectedSquare = null;
        refreshExploreBoard();
        animatePieceMove('chessboard', sr, sc, r, c, state.flipped);
        return;
      }
    }

    // Select the piece
    if (piece && ((state.engine.turn === 'white' && piece === piece.toUpperCase()) ||
                  (state.engine.turn === 'black' && piece === piece.toLowerCase()))) {
      state.selectedSquare = [r, c];
    } else {
      state.selectedSquare = null;
    }
    refreshExploreBoard();
  }

  function handleExploreDrop(fromR, fromC, toR, toC) {
    const result = tryExploreMove(fromR, fromC, toR, toC);
    if (result) {
      state.selectedSquare = null;
      refreshExploreBoard();
    }
  }

  function tryExploreMove(fromR, fromC, toR, toC) {
    // Truncate future moves if we're not at the end
    if (state.currentMoveIndex < state.moveHistory.length - 1) {
      state.moveHistory = state.moveHistory.slice(0, state.currentMoveIndex + 1);
    }

    const engineClone = state.engine.clone();
    const san = engineClone.makeMove(fromR, fromC, toR, toC);
    if (!san) return false;

    state.engine = engineClone;
    state.moveHistory.push({
      san,
      fen: state.engine.getFEN(),
      lastMove: { from: [fromR, fromC], to: [toR, toC] }
    });
    state.currentMoveIndex = state.moveHistory.length - 1;
    return true;
  }

  function goToExploreMove(index) {
    if (index < -1 || index >= state.moveHistory.length) return;
    state.currentMoveIndex = index;
    state.selectedSquare = null;
    if (index === -1) {
      state.engine.reset();
    } else {
      state.engine.loadFEN(state.moveHistory[index].fen);
    }
    refreshExploreBoard();
  }

  function loadOpeningMoves(opening) {
    state.engine.reset();
    state.moveHistory = [];
    state.currentMoveIndex = -1;
    state.selectedSquare = null;
    state.activeOpening = opening;

    const moves = parseMoves(opening.moves);
    for (const san of moves) {
      const prevFEN = state.engine.getFEN();
      // Find the move to get from/to
      const allMoves = state.engine.getAllLegalMoves();
      let madeMove = false;
      for (const move of allMoves) {
        const testEngine = state.engine.clone();
        const notation = testEngine.makeMove(move.from[0], move.from[1], move.to[0], move.to[1]);
        if (notation && notation.replace(/[+#]/g, '') === san.replace(/[+#]/g, '')) {
          state.engine.makeMove(move.from[0], move.from[1], move.to[0], move.to[1]);
          state.moveHistory.push({
            san: notation,
            fen: state.engine.getFEN(),
            lastMove: { from: move.from, to: move.to }
          });
          state.currentMoveIndex = state.moveHistory.length - 1;
          madeMove = true;
          break;
        }
      }
      if (!madeMove) {
        console.warn('Could not make move:', san);
        break;
      }
    }

    document.getElementById('opening-name').textContent = opening.name;
    document.getElementById('opening-eco').textContent = opening.eco;
    refreshExploreBoard();
  }

  function identifyOpening() {
    const currentMoves = state.moveHistory.map(m => m.san).join(' ');
    let bestMatch = null;
    let bestLength = 0;

    for (const opening of OPENINGS_DB) {
      const openingMoves = parseMoves(opening.moves).join(' ');
      if (currentMoves.startsWith(openingMoves) || openingMoves.startsWith(currentMoves)) {
        // Prefer longer/more specific matches
        const moves = parseMoves(opening.moves);
        if (moves.length <= state.moveHistory.length && moves.length > bestLength) {
          bestMatch = opening;
          bestLength = moves.length;
        }
      }
    }

    if (bestMatch) {
      document.getElementById('opening-name').textContent = bestMatch.name;
      document.getElementById('opening-eco').textContent = bestMatch.eco;

      // Highlight in opening browser
      document.querySelectorAll('#opening-browser .opening-item').forEach(el => {
        el.classList.toggle('active', el.dataset.name === bestMatch.name);
      });
    } else if (state.moveHistory.length === 0) {
      document.getElementById('opening-name').textContent = 'Starting Position';
      document.getElementById('opening-eco').textContent = '';
    }
  }

  // ===== OPENING BROWSER =====
  function renderOpeningBrowser(filter = '') {
    const container = document.getElementById('opening-browser');
    container.innerHTML = '';
    const categories = getOpeningsByCategory();
    const lowerFilter = filter.toLowerCase();

    for (const [cat, openings] of Object.entries(categories)) {
      const filtered = openings.filter(o =>
        !filter ||
        o.name.toLowerCase().includes(lowerFilter) ||
        o.eco.toLowerCase().includes(lowerFilter) ||
        o.moves.toLowerCase().includes(lowerFilter)
      );
      if (filtered.length === 0) continue;

      const catEl = document.createElement('div');
      catEl.className = 'opening-category';
      catEl.textContent = cat;
      container.appendChild(catEl);

      for (const opening of filtered) {
        const item = document.createElement('div');
        item.className = 'opening-item';
        item.dataset.name = opening.name;
        item.innerHTML = `
          <span class="eco">${opening.eco}</span>
          <span class="name">${opening.name}</span>
          <span class="moves">${opening.moves}</span>
        `;
        item.addEventListener('click', () => loadOpeningMoves(opening));
        container.appendChild(item);
      }
    }

    if (container.children.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="icon">🔍</div>
          <p>No openings match your search</p>
        </div>
      `;
    }
  }

  // ===== ADD TO REPERTOIRE =====
  function addToRepertoire() {
    if (state.moveHistory.length === 0) return;

    const name = state.activeOpening
      ? state.activeOpening.name
      : 'Custom Line';

    const moves = state.moveHistory.map(m => m.san);
    const firstMoveSan = moves[0];

    // Determine color: if first move is by white, it's a white repertoire line
    const color = 'white'; // Lines always start with white's move
    // But the player might be playing as black
    // Heuristic: check first move - common black defenses start with 1...
    // For simplicity, ask user or use the opening category
    let playerColor = 'white';
    if (state.activeOpening) {
      const cat = state.activeOpening.category;
      // If it's a defense name, might be for black
      if (cat.includes('Sicilian') || cat.includes('French') || cat.includes('Caro') ||
          cat.includes('Indian') || cat.includes('Other 1.d4') || cat.includes('Other 1.e4')) {
        // These could be for either side; default to white for now
      }
    }

    // Check for duplicates
    const moveStr = moves.join(' ');
    const existing = state.repertoire.white.find(l => l.moves.join(' ') === moveStr) ||
                     state.repertoire.black.find(l => l.moves.join(' ') === moveStr);
    if (existing) {
      showToast('This line is already in your repertoire', 'error');
      return;
    }

    const line = {
      id: Date.now(),
      name: name,
      eco: state.activeOpening ? state.activeOpening.eco : '',
      moves: moves,
      color: playerColor,
      addedAt: new Date().toISOString(),
    };

    state.repertoire[playerColor].push(line);
    saveRepertoire();
    showToast(`Added "${name}" to your repertoire!`, 'success');
    updateAddButton();
  }

  function updateAddButton() {
    const btn = document.getElementById('btn-add-to-repertoire');
    btn.disabled = state.moveHistory.length === 0;
  }

  // ==============================
  //     REPERTOIRE VIEW
  // ==============================

  function renderRepertoire() {
    const list = document.getElementById('repertoire-list');
    const lines = state.repertoire[state.repColor];

    if (lines.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="icon">📚</div>
          <p>No lines in your ${state.repColor} repertoire yet.</p>
          <p>Go to Explore to add openings!</p>
        </div>
      `;
    } else {
      list.innerHTML = '';
      for (const line of lines) {
        const item = document.createElement('div');
        item.className = `rep-line-item${state.repSelectedLine && state.repSelectedLine.id === line.id ? ' active' : ''}`;
        item.innerHTML = `
          <div class="rep-line-info">
            <div class="name">${line.name} ${line.eco ? `<span style="color:var(--primary);font-size:0.75rem">${line.eco}</span>` : ''}</div>
            <div class="moves">${formatMovesString(line.moves)}</div>
          </div>
          <button class="rep-line-delete" title="Remove from repertoire">&times;</button>
        `;

        item.querySelector('.rep-line-info').addEventListener('click', () => {
          loadRepertoireLine(line);
        });

        item.querySelector('.rep-line-delete').addEventListener('click', (e) => {
          e.stopPropagation();
          removeFromRepertoire(line.id);
        });

        list.appendChild(item);
      }
    }

    const stats = document.getElementById('repertoire-stats');
    const whiteCount = state.repertoire.white.length;
    const blackCount = state.repertoire.black.length;
    stats.textContent = `${whiteCount} white lines · ${blackCount} black lines`;

    // Also update training select
    updateTrainingSelect();
  }

  function formatMovesString(moves) {
    let str = '';
    for (let i = 0; i < moves.length; i++) {
      if (i % 2 === 0) str += Math.floor(i / 2) + 1 + '.';
      str += moves[i] + ' ';
    }
    return str.trim();
  }

  function loadRepertoireLine(line) {
    state.repSelectedLine = line;
    state.repEngine.reset();
    state.repMoveHistory = [];
    state.repCurrentMoveIndex = -1;

    for (const san of line.moves) {
      const allMoves = state.repEngine.getAllLegalMoves();
      for (const move of allMoves) {
        const testEngine = state.repEngine.clone();
        const notation = testEngine.makeMove(move.from[0], move.from[1], move.to[0], move.to[1]);
        if (notation && notation.replace(/[+#]/g, '') === san.replace(/[+#]/g, '')) {
          state.repEngine.makeMove(move.from[0], move.from[1], move.to[0], move.to[1]);
          state.repMoveHistory.push({
            san: notation,
            fen: state.repEngine.getFEN(),
            lastMove: { from: move.from, to: move.to }
          });
          state.repCurrentMoveIndex = state.repMoveHistory.length - 1;
          break;
        }
      }
    }

    document.getElementById('rep-opening-name').textContent = line.name;
    refreshRepBoard();
    renderRepertoire();
  }

  function removeFromRepertoire(id) {
    state.repertoire.white = state.repertoire.white.filter(l => l.id !== id);
    state.repertoire.black = state.repertoire.black.filter(l => l.id !== id);
    saveRepertoire();
    if (state.repSelectedLine && state.repSelectedLine.id === id) {
      state.repSelectedLine = null;
      state.repEngine.reset();
      state.repMoveHistory = [];
      state.repCurrentMoveIndex = -1;
      document.getElementById('rep-opening-name').textContent = 'My Repertoire';
    }
    renderRepertoire();
    refreshRepBoard();
    showToast('Opening removed from repertoire', 'info');
  }

  function refreshRepBoard() {
    const boardEl = document.getElementById('rep-chessboard');
    const lastMove = state.repCurrentMoveIndex >= 0
      ? state.repMoveHistory[state.repCurrentMoveIndex].lastMove
      : null;

    renderBoard(boardEl, state.repEngine, {
      flipped: state.repFlipped,
      lastMove,
      interactive: false,
    });

    renderMoveList(
      document.getElementById('rep-move-list'),
      state.repMoveHistory,
      state.repCurrentMoveIndex,
      goToRepMove
    );
  }

  function goToRepMove(index) {
    if (index < -1 || index >= state.repMoveHistory.length) return;
    state.repCurrentMoveIndex = index;
    if (index === -1) {
      state.repEngine.reset();
    } else {
      state.repEngine.loadFEN(state.repMoveHistory[index].fen);
    }
    refreshRepBoard();
  }

  // ==============================
  //       TRAINING VIEW (chessreps-style)
  // ==============================

  // -- Training progress persistence --
  function saveTrainProgress() {
    localStorage.setItem('chess-train-progress', JSON.stringify(state.trainProgress));
  }

  function loadTrainProgress() {
    try {
      const data = localStorage.getItem('chess-train-progress');
      if (data) state.trainProgress = JSON.parse(data);
    } catch (e) {
      console.warn('Failed to load training progress:', e);
    }
  }

  function getLineProgress(lineId) {
    if (!state.trainProgress[lineId]) {
      state.trainProgress[lineId] = {
        attempts: 0,
        completions: 0,
        mistakes: 0,
        lastPracticed: 0,
        moveErrors: {},  // { moveIndex: errorCount }
      };
    }
    return state.trainProgress[lineId];
  }

  function getMasteryLevel(lineId) {
    const prog = getLineProgress(lineId);
    if (prog.completions === 0) return 'new';
    const accuracy = prog.attempts > 0 ? (prog.attempts - prog.mistakes) / prog.attempts : 0;
    if (prog.completions >= 3 && accuracy >= 0.85) return 'known';
    return 'learning';
  }

  // -- Pre-compute from/to squares for a training line --
  function precomputeTrainMoves(line) {
    const engine = new ChessEngine();
    const computed = [];
    for (const san of line.moves) {
      const allMoves = engine.getAllLegalMoves();
      let found = false;
      for (const move of allMoves) {
        const testEngine = engine.clone();
        const notation = testEngine.makeMove(move.from[0], move.from[1], move.to[0], move.to[1]);
        if (notation && notation.replace(/[+#]/g, '') === san.replace(/[+#]/g, '')) {
          computed.push({ san: notation, from: move.from, to: move.to });
          engine.makeMove(move.from[0], move.from[1], move.to[0], move.to[1]);
          found = true;
          break;
        }
      }
      if (!found) {
        console.warn('Could not precompute move:', san);
        break;
      }
    }
    return computed;
  }

  function updateTrainingSelect() {
    const select = document.getElementById('train-opening-select');
    const currentVal = select.value;
    select.innerHTML = '<option value="all">All Repertoire Lines</option>';

    const lines = state.repertoire[state.trainColor];
    for (const line of lines) {
      const mastery = getMasteryLevel(line.id);
      const icon = mastery === 'known' ? '✓ ' : mastery === 'learning' ? '◐ ' : '';
      const opt = document.createElement('option');
      opt.value = line.id;
      opt.textContent = `${icon}${line.name}`;
      select.appendChild(opt);
    }
    select.value = currentVal;
  }

  // -- Pick next line using spaced repetition logic --
  function pickNextLine(lines) {
    if (lines.length === 0) return null;

    // Priority: new lines first, then lines with most mistakes, then least recently practiced
    const scored = lines.map(line => {
      const prog = getLineProgress(line.id);
      const mastery = getMasteryLevel(line.id);
      let score = 0;
      if (mastery === 'new') score += 100;
      else if (mastery === 'learning') score += 50;
      // Boost lines with more mistakes
      score += Math.min(prog.mistakes, 20) * 3;
      // Boost lines not practiced recently
      const hoursSince = (Date.now() - prog.lastPracticed) / (1000 * 60 * 60);
      score += Math.min(hoursSince, 48);
      // Add some randomness
      score += Math.random() * 15;
      return { line, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0].line;
  }

  function startTraining() {
    const selectVal = document.getElementById('train-opening-select').value;
    let lines = state.repertoire[state.trainColor];

    if (lines.length === 0) {
      showToast(`No lines in your ${state.trainColor} repertoire. Add some first!`, 'error');
      return;
    }

    if (selectVal !== 'all') {
      lines = lines.filter(l => l.id === parseInt(selectVal));
    }

    if (lines.length === 0) {
      showToast('Selected opening not found', 'error');
      return;
    }

    // Pick line (spaced repetition in learn mode, random in test mode)
    const line = state.trainMode === 'learn' ? pickNextLine(lines) : lines[Math.floor(Math.random() * lines.length)];
    state.trainLine = line;
    state.trainComputedMoves = precomputeTrainMoves(line);
    state.trainMoveIndex = 0;
    state.trainActive = true;
    state.trainEngine.reset();
    state.trainSelectedSquare = null;
    state.trainFlipped = state.trainColor === 'black';
    state.trainShowingHint = false;
    state.trainArrowFrom = null;
    state.trainArrowTo = null;

    // Update progress
    const prog = getLineProgress(line.id);
    prog.attempts++;
    prog.lastPracticed = Date.now();
    saveTrainProgress();

    document.getElementById('train-title').textContent = line.name;
    const modeLabel = state.trainMode === 'learn' ? 'Learn the moves' : 'Test yourself';
    document.getElementById('train-subtitle').textContent = `${modeLabel} — play as ${state.trainColor}`;

    document.getElementById('btn-start-training').classList.add('hidden');
    document.getElementById('btn-show-move').disabled = false;
    document.getElementById('btn-skip-move').disabled = false;
    document.getElementById('btn-next-line').classList.remove('hidden');

    const feedback = document.getElementById('train-feedback');
    feedback.textContent = '';
    feedback.className = 'train-feedback';

    document.getElementById('train-move-history').innerHTML = '';

    refreshTrainBoard();
    updateTrainPrompt();

    // If it's the opponent's first move, play it automatically
    if (state.trainColor === 'black') {
      setTimeout(() => playOpponentTrainMove(), 500);
    }
  }

  function updateTrainPrompt() {
    const prompt = document.getElementById('train-move-prompt');
    if (!state.trainActive || state.trainMoveIndex >= state.trainLine.moves.length) {
      prompt.innerHTML = '';
      return;
    }

    const moveIdx = state.trainMoveIndex;
    const san = state.trainLine.moves[moveIdx];
    const moveNum = Math.floor(moveIdx / 2) + 1;
    const isWhiteMove = moveIdx % 2 === 0;
    const moveLabel = isWhiteMove ? `${moveNum}.` : `${moveNum}...`;

    // Check if it's the player's turn
    const isPlayerTurn = (state.trainColor === 'white' && isWhiteMove) ||
                         (state.trainColor === 'black' && !isWhiteMove);

    if (isPlayerTurn) {
      if (state.trainMode === 'learn') {
        prompt.innerHTML = `Your move: <span class="move-san">${moveLabel} ${san}</span> — play it on the board`;
      } else {
        prompt.innerHTML = `Your turn — what is the correct move? <span class="move-san">${moveLabel} ?</span>`;
      }
    } else {
      prompt.innerHTML = `Opponent plays: <span class="move-san">${moveLabel} ${san}</span>`;
    }
  }

  function playOpponentTrainMove() {
    if (!state.trainActive || state.trainMoveIndex >= state.trainLine.moves.length) return;

    const computed = state.trainComputedMoves[state.trainMoveIndex];
    if (!computed) return;

    state.trainEngine.makeMove(computed.from[0], computed.from[1], computed.to[0], computed.to[1]);
    state.trainMoveIndex++;
    state.trainArrowFrom = null;
    state.trainArrowTo = null;
    state.trainShowingHint = false;
    refreshTrainBoard();
    animatePieceMove('train-chessboard', computed.from[0], computed.from[1], computed.to[0], computed.to[1], state.trainFlipped);
    updateTrainPrompt();

    // Check if training is complete
    if (state.trainMoveIndex >= state.trainLine.moves.length) {
      trainLineComplete();
    }
  }

  function handleTrainBoardClick(r, c) {
    if (!state.trainActive) return;

    // Check if it's the player's move
    const isPlayerTurn = (state.trainColor === 'white' && state.trainEngine.turn === 'white') ||
                         (state.trainColor === 'black' && state.trainEngine.turn === 'black');
    if (!isPlayerTurn) return;

    const piece = state.trainEngine.board[r][c];

    if (state.trainSelectedSquare) {
      const [sr, sc] = state.trainSelectedSquare;
      // Try to make the move
      const result = tryTrainMove(sr, sc, r, c);
      if (result !== null) {
        state.trainSelectedSquare = null;
        refreshTrainBoard();
        if (result === true) {
          animatePieceMove('train-chessboard', sr, sc, r, c, state.trainFlipped);
        }
        return;
      }
    }

    // Select the piece
    const isOwn = (state.trainColor === 'white' && piece && piece === piece.toUpperCase()) ||
                  (state.trainColor === 'black' && piece && piece === piece.toLowerCase());
    if (isOwn) {
      state.trainSelectedSquare = [r, c];
    } else {
      state.trainSelectedSquare = null;
    }
    refreshTrainBoard();
  }

  function handleTrainDrop(fromR, fromC, toR, toC) {
    if (!state.trainActive) return;
    const isPlayerTurn = (state.trainColor === 'white' && state.trainEngine.turn === 'white') ||
                         (state.trainColor === 'black' && state.trainEngine.turn === 'black');
    if (!isPlayerTurn) return;
    const result = tryTrainMove(fromR, fromC, toR, toC);
    if (result !== null) {
      state.trainSelectedSquare = null;
      refreshTrainBoard();
    }
  }

  function tryTrainMove(fromR, fromC, toR, toC) {
    const expectedSan = state.trainLine.moves[state.trainMoveIndex];
    if (!expectedSan) return null;

    // Try the move
    const testEngine = state.trainEngine.clone();
    const notation = testEngine.makeMove(fromR, fromC, toR, toC);
    if (!notation) return null;

    const cleanNotation = notation.replace(/[+#]/g, '');
    const cleanExpected = expectedSan.replace(/[+#]/g, '');

    if (cleanNotation === cleanExpected) {
      // Correct!
      state.trainEngine.makeMove(fromR, fromC, toR, toC);
      state.trainMoveIndex++;
      state.trainScore.correct++;
      state.trainArrowFrom = null;
      state.trainArrowTo = null;
      state.trainShowingHint = false;
      updateTrainScore();

      const feedback = document.getElementById('train-feedback');
      feedback.textContent = '✓ Correct!';
      feedback.className = 'train-feedback correct';

      // Check if training is complete
      if (state.trainMoveIndex >= state.trainLine.moves.length) {
        setTimeout(() => trainLineComplete(), 600);
      } else {
        updateTrainPrompt();
        // Play opponent's next move
        setTimeout(() => playOpponentTrainMove(), 700);
      }
      return true;
    } else {
      // Incorrect
      state.trainScore.incorrect++;
      const prog = getLineProgress(state.trainLine.id);
      prog.mistakes++;
      if (!prog.moveErrors[state.trainMoveIndex]) prog.moveErrors[state.trainMoveIndex] = 0;
      prog.moveErrors[state.trainMoveIndex]++;
      saveTrainProgress();
      updateTrainScore();

      const feedback = document.getElementById('train-feedback');

      if (state.trainMode === 'learn') {
        // In learn mode, show the correct move automatically
        feedback.textContent = `✗ Not quite — the correct move is ${expectedSan}. Try again!`;
        feedback.className = 'train-feedback incorrect';
        showMoveArrow();
      } else {
        feedback.textContent = `✗ Incorrect. You played ${notation}`;
        feedback.className = 'train-feedback incorrect';
      }
      return false;
    }
  }

  function showMoveArrow() {
    if (!state.trainActive || state.trainMoveIndex >= state.trainComputedMoves.length) return;
    const computed = state.trainComputedMoves[state.trainMoveIndex];
    if (!computed) return;

    state.trainArrowFrom = computed.from;
    state.trainArrowTo = computed.to;
    state.trainShowingHint = true;
    refreshTrainBoard();
  }

  function skipTrainMove() {
    if (!state.trainActive || state.trainMoveIndex >= state.trainLine.moves.length) return;

    // Mark as a mistake
    const prog = getLineProgress(state.trainLine.id);
    prog.mistakes++;
    saveTrainProgress();
    state.trainScore.incorrect++;
    updateTrainScore();

    // Play the expected move
    const computed = state.trainComputedMoves[state.trainMoveIndex];
    if (!computed) return;

    const feedback = document.getElementById('train-feedback');
    feedback.textContent = `Skipped — the move was ${computed.san}`;
    feedback.className = 'train-feedback info';

    state.trainEngine.makeMove(computed.from[0], computed.from[1], computed.to[0], computed.to[1]);
    state.trainMoveIndex++;
    state.trainArrowFrom = null;
    state.trainArrowTo = null;
    state.trainShowingHint = false;
    refreshTrainBoard();
    animatePieceMove('train-chessboard', computed.from[0], computed.from[1], computed.to[0], computed.to[1], state.trainFlipped);

    if (state.trainMoveIndex >= state.trainLine.moves.length) {
      setTimeout(() => trainLineComplete(), 600);
    } else {
      updateTrainPrompt();
      setTimeout(() => playOpponentTrainMove(), 700);
    }
  }

  function trainLineComplete() {
    state.trainActive = false;
    const feedback = document.getElementById('train-feedback');
    feedback.textContent = '🎉 Line complete! Great job!';
    feedback.className = 'train-feedback correct';

    const prog = getLineProgress(state.trainLine.id);
    prog.completions++;
    saveTrainProgress();

    document.getElementById('btn-show-move').disabled = true;
    document.getElementById('btn-skip-move').disabled = true;
    document.getElementById('btn-next-line').textContent = 'Train Another Line';
    document.getElementById('train-move-prompt').innerHTML = '';

    updateTrainScore();
    renderLineProgress();
  }

  function updateTrainScore() {
    document.getElementById('score-correct').textContent = state.trainScore.correct;
    document.getElementById('score-incorrect').textContent = state.trainScore.incorrect;

    // Count mastered lines
    const lines = state.repertoire[state.trainColor];
    const mastered = lines.filter(l => getMasteryLevel(l.id) === 'known').length;
    document.getElementById('score-mastered').textContent = mastered;
  }

  function renderLineProgress() {
    const container = document.getElementById('train-line-progress');
    const lines = state.repertoire[state.trainColor];
    if (lines.length === 0) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = '<h4>Line Progress</h4>';
    for (const line of lines) {
      const mastery = getMasteryLevel(line.id);
      const prog = getLineProgress(line.id);
      const accuracy = prog.attempts > 0 ? Math.round(((prog.attempts - prog.mistakes) / prog.attempts) * 100) : 0;

      const item = document.createElement('div');
      item.className = 'progress-line-item';

      const barClass = accuracy >= 80 ? 'high' : accuracy >= 50 ? 'mid' : 'low';
      const barWidth = prog.attempts > 0 ? accuracy : 0;

      item.innerHTML = `
        <span class="line-name" title="${line.name}">${line.name}</span>
        <div class="progress-bar"><div class="progress-bar-fill ${barClass}" style="width:${barWidth}%"></div></div>
        <span class="mastery-badge ${mastery}">${mastery}</span>
      `;
      container.appendChild(item);
    }
  }

  function getTrainLegalMoves() {
    if (!state.trainSelectedSquare) return [];
    return state.trainEngine.getLegalMoves(state.trainSelectedSquare[0], state.trainSelectedSquare[1]);
  }

  function refreshTrainBoard() {
    const boardEl = document.getElementById('train-chessboard');
    renderBoard(boardEl, state.trainEngine, {
      flipped: state.trainFlipped,
      selectedSquare: state.trainSelectedSquare,
      legalMoves: getTrainLegalMoves(),
      onSquareClick: handleTrainBoardClick,
      onPieceDrop: handleTrainDrop,
      dragColor: state.trainActive ? state.trainColor : null,
      arrowFrom: state.trainArrowFrom,
      arrowTo: state.trainArrowTo,
    });

    // Update move history display
    const historyEl = document.getElementById('train-move-history');
    const moves = state.trainLine ? state.trainLine.moves.slice(0, state.trainMoveIndex) : [];
    historyEl.innerHTML = '';
    for (let i = 0; i < moves.length; i++) {
      if (i % 2 === 0) {
        const num = document.createElement('span');
        num.className = 'move-number';
        num.textContent = Math.floor(i / 2) + 1 + '.';
        historyEl.appendChild(num);
      }
      const moveEl = document.createElement('span');
      moveEl.className = 'move-item active';
      moveEl.textContent = moves[i];
      historyEl.appendChild(moveEl);
    }
  }

  // ==============================
  //       CHESS.COM VIEW
  // ==============================

  function saveChesscomUser() {
    if (state.chesscomUsername) {
      localStorage.setItem('chesscom-username', state.chesscomUsername);
    } else {
      localStorage.removeItem('chesscom-username');
    }
  }

  function loadChesscomUser() {
    return localStorage.getItem('chesscom-username');
  }

  async function lookupChesscomUser(username) {
    const loadingEl = document.getElementById('chesscom-loading');
    loadingEl.classList.remove('hidden');
    loadingEl.textContent = 'Fetching profile...';

    try {
      const [profile, stats] = await Promise.all([
        ChessComAPI.getProfile(username),
        ChessComAPI.getStats(username),
      ]);

      state.chesscomUsername = username;
      state.chesscomProfile = profile;
      state.chesscomStats = stats;
      saveChesscomUser();

      renderChesscomProfile();

      // Fetch games in the background
      loadingEl.textContent = 'Loading recent games...';
      const games = await ChessComAPI.getRecentGames(username, 50);
      state.chesscomGames = games;
      renderChesscomGames();
      renderChesscomSuggestions();

      loadingEl.classList.add('hidden');
    } catch (err) {
      loadingEl.classList.add('hidden');
      showToast(`Could not find player "${username}"`, 'error');
      console.error('Chess.com lookup error:', err);
    }
  }

  function disconnectChesscom() {
    state.chesscomUsername = null;
    state.chesscomProfile = null;
    state.chesscomStats = null;
    state.chesscomGames = null;
    saveChesscomUser();
    document.getElementById('chesscom-login-card').classList.remove('hidden');
    document.getElementById('chesscom-profile-card').classList.add('hidden');
    document.getElementById('chesscom-suggestions-card').classList.add('hidden');
    document.getElementById('chesscom-games-card').classList.add('hidden');
    document.getElementById('chesscom-username').value = '';
  }

  function renderChesscomProfile() {
    document.getElementById('chesscom-login-card').classList.add('hidden');
    const card = document.getElementById('chesscom-profile-card');
    card.classList.remove('hidden');

    const profile = state.chesscomProfile;
    const stats = state.chesscomStats;

    document.getElementById('chesscom-avatar').src = profile.avatar || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="%23333"/><text x="32" y="40" text-anchor="middle" fill="%23888" font-size="28">♟</text></svg>';
    document.getElementById('chesscom-display-name').textContent = profile.username || state.chesscomUsername;
    document.getElementById('chesscom-profile-url').innerHTML = `<a href="${profile.url}" target="_blank">${profile.url}</a>`;

    // Ratings
    const ratingsEl = document.getElementById('chesscom-ratings');
    ratingsEl.innerHTML = '';
    const ratingTypes = [
      { key: 'chess_rapid', label: 'Rapid' },
      { key: 'chess_blitz', label: 'Blitz' },
      { key: 'chess_bullet', label: 'Bullet' },
      { key: 'chess_daily', label: 'Daily' },
    ];

    for (const { key, label } of ratingTypes) {
      const data = stats[key];
      if (!data || !data.last) continue;
      const record = data.record || {};
      const card = document.createElement('div');
      card.className = 'rating-card';
      card.innerHTML = `
        <div class="rating-type">${label}</div>
        <div class="rating-value">${data.last.rating}</div>
        <div class="rating-record">${record.win || 0}W / ${record.draw || 0}D / ${record.loss || 0}L</div>
      `;
      ratingsEl.appendChild(card);
    }
  }

  function renderChesscomSuggestions() {
    const stats = state.chesscomStats;
    const primary = ChessComAPI.getPrimaryRating(stats);
    if (!primary) return;

    const card = document.getElementById('chesscom-suggestions-card');
    card.classList.remove('hidden');

    const suggestions = getSuggestionsForRating(primary.rating);
    document.getElementById('suggestion-desc').textContent =
      `Based on your ${primary.type} rating of ${primary.rating} (${suggestions.label})`;

    const grid = document.getElementById('chesscom-suggestions');
    grid.innerHTML = '';

    // White suggestions
    const whiteCol = document.createElement('div');
    whiteCol.className = 'suggestion-column';
    whiteCol.innerHTML = '<h4>♔ As White</h4>';
    const whiteOpenings = suggestions.forWhite.slice(0, 8);
    for (const opening of whiteOpenings) {
      whiteCol.appendChild(createSuggestionItem(opening));
    }
    grid.appendChild(whiteCol);

    // Black suggestions
    const blackCol = document.createElement('div');
    blackCol.className = 'suggestion-column';
    blackCol.innerHTML = '<h4>♚ As Black</h4>';
    const blackOpenings = suggestions.forBlack.slice(0, 8);
    for (const opening of blackOpenings) {
      blackCol.appendChild(createSuggestionItem(opening));
    }
    grid.appendChild(blackCol);
  }

  function createSuggestionItem(opening) {
    const item = document.createElement('div');
    item.className = 'suggestion-item';
    item.innerHTML = `
      <div class="s-name">${opening.name}</div>
      <div class="s-desc">${opening.desc || ''}</div>
      <span class="s-badge ${opening.difficulty}">${opening.difficulty}</span>
    `;
    item.addEventListener('click', () => {
      loadOpeningMoves(opening);
      switchView('explore');
    });
    return item;
  }

  function renderChesscomGames() {
    if (!state.chesscomGames || state.chesscomGames.length === 0) return;

    const card = document.getElementById('chesscom-games-card');
    card.classList.remove('hidden');

    // Opening stats
    const openingStats = ChessComAPI.analyzeOpenings(state.chesscomGames, state.chesscomUsername);
    const statsEl = document.getElementById('chesscom-opening-stats');
    statsEl.innerHTML = '';
    const top = openingStats.slice(0, 8);
    const maxCount = top[0] ? top[0].count : 1;

    for (const stat of top) {
      const winPct = stat.count > 0 ? Math.round(stat.wins / stat.count * 100) : 0;
      const drawPct = stat.count > 0 ? Math.round(stat.draws / stat.count * 100) : 0;
      const lossPct = 100 - winPct - drawPct;

      const row = document.createElement('div');
      row.className = 'opening-stat-row';
      row.innerHTML = `
        <span class="os-name" title="${stat.name}">${stat.name}</span>
        <span class="os-count">${stat.count} game${stat.count !== 1 ? 's' : ''}</span>
        <div class="os-bar">
          <div class="os-bar-win" style="width:${winPct}%"></div>
          <div class="os-bar-draw" style="width:${drawPct}%"></div>
          <div class="os-bar-loss" style="width:${lossPct}%"></div>
        </div>
        <span class="os-winrate">${winPct}% W</span>
      `;
      statsEl.appendChild(row);
    }

    // Games list
    const listEl = document.getElementById('chesscom-games-list');
    listEl.innerHTML = '';
    const recentGames = state.chesscomGames.slice(-20).reverse();

    for (const game of recentGames) {
      const info = ChessComAPI.parseGameInfo(game, state.chesscomUsername);
      const row = document.createElement('div');
      row.className = 'game-row';
      const resultIcon = info.result === 'win' ? 'W' : info.result === 'loss' ? 'L' : '½';
      row.innerHTML = `
        <span class="game-result ${info.result}">${resultIcon}</span>
        <span class="game-opening" title="${info.opening.name}">${info.opening.name}</span>
        <span class="game-players">${info.white} vs ${info.black}</span>
        <a href="${info.url}" target="_blank">View</a>
      `;
      listEl.appendChild(row);
    }
  }

  // ==============================
  //       NAVIGATION & INIT
  // ==============================

  function switchView(viewName) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`view-${viewName}`).classList.add('active');
    document.querySelector(`.nav-btn[data-view="${viewName}"]`).classList.add('active');

    if (viewName === 'repertoire') {
      renderRepertoire();
      refreshRepBoard();
    }
    if (viewName === 'train') {
      updateTrainingSelect();
      refreshTrainBoard();
      renderLineProgress();
      updateTrainScore();
    }
  }

  function init() {
    loadRepertoire();
    loadTrainProgress();

    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Explore controls
    document.getElementById('btn-flip').addEventListener('click', () => {
      state.flipped = !state.flipped;
      refreshExploreBoard();
    });
    document.getElementById('btn-first').addEventListener('click', () => goToExploreMove(-1));
    document.getElementById('btn-prev').addEventListener('click', () => goToExploreMove(state.currentMoveIndex - 1));
    document.getElementById('btn-next').addEventListener('click', () => goToExploreMove(state.currentMoveIndex + 1));
    document.getElementById('btn-last').addEventListener('click', () => goToExploreMove(state.moveHistory.length - 1));
    document.getElementById('btn-reset').addEventListener('click', () => {
      state.engine.reset();
      state.moveHistory = [];
      state.currentMoveIndex = -1;
      state.selectedSquare = null;
      state.activeOpening = null;
      document.getElementById('opening-name').textContent = 'Starting Position';
      document.getElementById('opening-eco').textContent = '';
      refreshExploreBoard();
    });

    // Opening search
    document.getElementById('opening-search').addEventListener('input', (e) => {
      renderOpeningBrowser(e.target.value);
    });

    // Add to repertoire
    document.getElementById('btn-add-to-repertoire').addEventListener('click', addToRepertoire);

    // Repertoire controls
    document.getElementById('rep-btn-flip').addEventListener('click', () => {
      state.repFlipped = !state.repFlipped;
      refreshRepBoard();
    });
    document.getElementById('rep-btn-first').addEventListener('click', () => goToRepMove(-1));
    document.getElementById('rep-btn-prev').addEventListener('click', () => goToRepMove(state.repCurrentMoveIndex - 1));
    document.getElementById('rep-btn-next').addEventListener('click', () => goToRepMove(state.repCurrentMoveIndex + 1));
    document.getElementById('rep-btn-last').addEventListener('click', () => goToRepMove(state.repMoveHistory.length - 1));

    // Repertoire tabs
    document.querySelectorAll('.rep-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.rep-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        state.repColor = tab.dataset.color;
        state.repSelectedLine = null;
        renderRepertoire();
      });
    });

    // Training controls
    document.querySelectorAll('.train-color-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.train-color-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.trainColor = btn.dataset.color;
        updateTrainingSelect();
        renderLineProgress();
      });
    });

    document.querySelectorAll('.train-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.train-mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.trainMode = btn.dataset.mode;
        document.getElementById('btn-start-training').textContent =
          state.trainMode === 'learn' ? 'Start Learning' : 'Start Test';
      });
    });

    document.getElementById('btn-start-training').addEventListener('click', startTraining);
    document.getElementById('btn-show-move').addEventListener('click', showMoveArrow);
    document.getElementById('btn-skip-move').addEventListener('click', skipTrainMove);
    document.getElementById('btn-next-line').addEventListener('click', () => {
      document.getElementById('btn-start-training').classList.remove('hidden');
      document.getElementById('btn-next-line').classList.add('hidden');
      document.getElementById('btn-next-line').textContent = 'Next Line';
      document.getElementById('btn-show-move').disabled = true;
      document.getElementById('btn-skip-move').disabled = true;
      document.getElementById('train-move-prompt').innerHTML = '';
      startTraining();
    });

    // GM preset buttons
    document.querySelectorAll('.gm-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const username = btn.dataset.username;
        document.getElementById('chesscom-username').value = username;
        lookupChesscomUser(username);
        // Switch to show the profile area
        const loginCard = document.getElementById('chesscom-login-card');
        if (loginCard) loginCard.scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Chess.com controls
    document.getElementById('btn-chesscom-lookup').addEventListener('click', () => {
      const username = document.getElementById('chesscom-username').value.trim();
      if (username) lookupChesscomUser(username);
    });
    document.getElementById('chesscom-username').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const username = e.target.value.trim();
        if (username) lookupChesscomUser(username);
      }
    });
    document.getElementById('btn-chesscom-logout').addEventListener('click', disconnectChesscom);
    document.getElementById('btn-refresh-games').addEventListener('click', async () => {
      if (state.chesscomUsername) {
        showToast('Refreshing games...', 'info');
        const games = await ChessComAPI.getRecentGames(state.chesscomUsername, 50);
        state.chesscomGames = games;
        renderChesscomGames();
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      const activeView = document.querySelector('.view.active');
      if (!activeView) return;

      if (activeView.id === 'view-explore') {
        if (e.key === 'ArrowLeft') goToExploreMove(state.currentMoveIndex - 1);
        if (e.key === 'ArrowRight') goToExploreMove(state.currentMoveIndex + 1);
        if (e.key === 'Home') goToExploreMove(-1);
        if (e.key === 'End') goToExploreMove(state.moveHistory.length - 1);
        if (e.key === 'f') { state.flipped = !state.flipped; refreshExploreBoard(); }
      }
      if (activeView.id === 'view-repertoire') {
        if (e.key === 'ArrowLeft') goToRepMove(state.repCurrentMoveIndex - 1);
        if (e.key === 'ArrowRight') goToRepMove(state.repCurrentMoveIndex + 1);
      }
    });

    // Render initial state
    renderOpeningBrowser();
    refreshExploreBoard();
    refreshRepBoard();
    refreshTrainBoard();

    // Auto-login saved Chess.com user
    const savedChesscomUser = loadChesscomUser();
    if (savedChesscomUser) {
      lookupChesscomUser(savedChesscomUser);
    }
  }

  // Boot
  document.addEventListener('DOMContentLoaded', init);
})();
