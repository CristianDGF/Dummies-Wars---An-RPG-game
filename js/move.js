// SISTEMA DE MOVIMIENTO Y TURNOS PARA AJEDREZ RPG - VERSIÓN CORREGIDA
// CONTROL TOTAL DEL JUGADOR - SIN CAMBIO AUTOMÁTICO DE TURNO
document.addEventListener("DOMContentLoaded", () => {
  // REFERENCIAS PRINCIPALES
  const board = document.getElementById("chess-board"); // Tablero principal (12x12)

  // VARIABLES DE ESTADO DEL JUEGO
  let selectedPiece = null;           // Pieza actualmente seleccionada por el jugador
  let selectedSquareEl = null;        // Casilla donde está la pieza seleccionada
  window.turn = "w";                  // Turno actual (w = blancas, b = negras) - GLOBAL para IA

  // SISTEMA DE CONTROL DE PIEZAS ACTUADAS
  const actedUnitsThisTurn = new Set(); // Conjunto de IDs de piezas que ya actuaron este turno
  let mode = null;                    // Modo actual: "move", "attack", "heal" o null
  let currentMoveHighlights = [];     // Casillas marcadas como movimientos posibles
  let currentAttackRangeHighlights = []; // Casillas marcadas como rango de ataque
  let currentHealRangeHighlights = [];   // Casillas marcadas como rango de curación

  let uidCounter = Date.now();        // Contador para generar IDs únicos de piezas

  // CONTROL DE VISIBILIDAD DE RANGOS
  let showMovementRange = false;      // Mostrar rango de movimiento
  let showAttackRange = false;        // Mostrar rango de ataque
  let showHealRange = false;          // Mostrar rango de curación

  // CONTROL DE EJECUCIÓN DE IA
  let iaEjecutandoTurno = false;      // Indica si la IA está en medio de su turno
  let iaControlaCambioTurno = false;  // Flag para evitar cambio automático de turno durante IA

  // IMPORTACIÓN DE APIS EXTERNAS (stats_pz.js)
  const initStats = window.initPieceStats;        // Inicializar estadísticas de piezas
  const attackPiece = window.attackPiece;         // Función de ataque
  const updateHPBar = window.updateHPBar;         // Actualizar barra de HP
  const getStats = window.getStats;               // Obtener estadísticas de una pieza
  const setPieceStatsByElement = window.setPieceStatsByElement; // Establecer estadísticas
  const healPiece = window.healPiece;             // Función de curación
  const canPieceHeal = window.canPieceHeal;       // Verificar si pieza puede curar

  // VERIFICACIÓN DE DEPENDENCIAS
  if (!initStats || !attackPiece || !updateHPBar || !getStats) {
    console.error("ERROR: stats_pz.js no está cargado o falta alguna API.");
    return;
  }

  // INICIALIZACIÓN DEL SISTEMA DE ESTADÍSTICAS
  initStats();

  // FUNCIÓN: Asegurar IDs únicos para todas las piezas existentes
  // Asigna un ID único a cada pieza si no lo tiene, necesario para rastreo
  function ensureUIDsForExistingPieces() {
    document.querySelectorAll(".piece").forEach(p => {
      if (!p.dataset.uid) {
        p.dataset.uid = `p${(uidCounter++).toString(36)}`;
      }
    });
  }
  ensureUIDsForExistingPieces();

  // SISTEMA DE SONIDOS
  const moveSounds = {
    "pawn": document.getElementById("sound-pawn"),
    "rook": document.getElementById("sound-rook"),
    "knight": document.getElementById("sound-knight"),
    "bishop": document.getElementById("sound-bishop"),
    "queen": document.getElementById("sound-queen"),
    "king": document.getElementById("sound-king")
  };

  const atkSounds = {
    "pawn": document.getElementById("atk-pawn"),
    "rook": document.getElementById("atk-rook"),
    "knight": document.getElementById("atk-knight"),
    "bishop": document.getElementById("atk-bishop"),
    "queen": document.getElementById("atk-queen"),
    "king": document.getElementById("atk-king"),
  };

  const atkMissSound = document.getElementById("atk-miss");
  const healSound = document.getElementById("heal-sound") || new Audio();
  const soundWin = document.getElementById("sound-win");
  const soundLose = document.getElementById("sound-lose");

  // FUNCIÓN: Reproducir sonido de manera segura
  // Maneja errores de reproducción de audio silenciosamente
  function safePlay(audioEl, vol) {
    if (!audioEl) return;
    try {
      audioEl.currentTime = 0;
      if (typeof vol === "number") audioEl.volume = vol;
      audioEl.play().catch(() => {});
    } catch (e) {}
  }

  // FUNCIÓN: Reproducir sonido de movimiento según tipo de pieza
  function playMoveSound(type) {
    if (!type) return;
    const clean = type.replace(/^w-/, "").replace(/^b-/, "");
    safePlay(moveSounds[clean], 0.7);
  }

  // FUNCIÓN: Reproducir sonido de ataque según tipo de pieza
  function playAttackSound(type) {
    if (!type) return;
    const clean = type.replace(/^w-/, "").replace(/^b-/, "");
    safePlay(atkSounds[clean], 0.9);
  }

  // FUNCIÓN: Reproducir sonido de ataque fallido
  function playMissSound() {
    safePlay(atkMissSound, 0.8);
  }

  // FUNCIÓN: Reproducir sonido de curación
  function playHealSound() {
    safePlay(healSound, 0.7);
  }

  // FUNCIÓN: Verificar si hay obstáculo en una posición específica
  // Los obstáculos son elementos como rocas, árboles, etc. que bloquean movimiento
  function hasObstacleAt(r, c) {
    const square = board.querySelector(`.square[data-row="${r}"][data-col="${c}"]`);
    if (!square) return false;

    const obstacle = square.querySelector('.obstacle');
    return obstacle !== null;
  }

  // FUNCIÓN: Actualizar estado visual de todas las piezas
  // Controla opacidad, clases y colores según turno y estado de acción
  function updatePieceVisualStates() {
    Array.from(document.querySelectorAll(".piece:not(.obstacle)")).forEach(p => {
      const t = getPieceType(p);
      if (!t) return;

      const isWhite = t.startsWith("w");
      const isBlack = t.startsWith("b");

      p.classList.remove("unit-inactive", "unit-acted");

      // Piezas del color contrario al turno actual se muestran semi-transparentes
      if (window.turn === "w" && isBlack) {
        p.classList.add("unit-inactive");
        p.style.opacity = "0.4";
      } else if (window.turn === "b" && isWhite) {
        p.classList.add("unit-inactive");
        p.style.opacity = "0.4";
      } else if ((window.turn === "w" && isWhite) || (window.turn === "b" && isBlack)) {
        // Piezas del color del turno actual: si ya actuaron, se muestran opacas
        if (unitHasActed(p)) {
          p.classList.add("unit-acted");
          p.style.opacity = "0.6";
        } else {
          p.style.opacity = "";
        }
      }
    });
  }

  // FUNCIONES UTILITARIAS
  // FUNCIÓN: Obtener tipo de pieza desde elemento DOM
  function getPieceType(piece) {
    if (!piece) return null;
    const img = piece.querySelector("img");
    return img ? img.alt : null;
  }

  // FUNCIÓN: Obtener coordenadas de una casilla
  function getCoords(square) {
    return {
      row: parseInt(square.dataset.row, 10),
      col: parseInt(square.dataset.col, 10)
    };
  }

  // FUNCIÓN: Obtener pieza en una posición específica
  function pieceAt(r, c) {
    return board.querySelector(`.square[data-row="${r}"][data-col="${c}"] .piece:not(.obstacle)`);
  }

  // FUNCIÓN: Verificar si una pieza es enemiga del color dado
  function isEnemy(piece, color) {
    if (!piece) return false;
    const type = getPieceType(piece);
    return (color === "w" && type && type.startsWith("b")) ||
           (color === "b" && type && type.startsWith("w"));
  }

  // FUNCIÓN: Verificar si una pieza es aliada del color dado
  function isOwnPiece(piece, color) {
    if (!piece) return false;
    const type = getPieceType(piece);
    return (color === "w" && type && type.startsWith("w")) ||
           (color === "b" && type && type.startsWith("b"));
  }

  // FUNCIÓN: Verificar si una casilla está vacía
  function empty(r, c) {
    return !pieceAt(r, c);
  }

  // FUNCIÓN: Mostrar barra de HP solo en el objetivo (optimización visual)
  function showBarOnlyOnTarget(targetEl) {
    if (!targetEl) return;
    try { updateHPBar(targetEl); } catch (e) {}
    try {
      const stats = getStats(targetEl);
      const bar = targetEl.querySelector(".hp-bar") || 
                  (targetEl.parentElement && targetEl.parentElement.querySelector(".hp-bar"));
      if (!bar) return;
      bar.style.display = (stats && typeof stats.hp === "number" && 
                          typeof stats.maxHP === "number" && stats.hp < stats.maxHP)
                          ? "block" : "none";
    } catch (e) {}
  }

  // FUNCIÓN: Aplicar daño suplementario si es necesario (para ataques con 0 daño)
  function applySupplementalDamageIfNeeded(attackerEl, targetEl, originalDamage) {
    if (!attackerEl || !targetEl) return { applied: 0, died: false };

    if (typeof originalDamage !== "number") originalDamage = 0;
    if (originalDamage > 0) return { applied: 0, died: false };

    const aStats = getStats(attackerEl);
    const tStats = getStats(targetEl);
    if (!aStats || !tStats) return { applied: 0, died: false };

    // Fórmula de daño básica: ataque * (100 / (100 + defensa))
    const applied = Math.max(1, Math.round(aStats.attack * (100 / (100 + tStats.defense))));
    const newHp = Math.max(0, tStats.hp - applied);

    if (typeof setPieceStatsByElement === "function") {
      setPieceStatsByElement(targetEl, { hp: newHp });
    } else {
      tStats.hp = newHp;
      try { updateHPBar(targetEl); } catch (e) {}
    }

    showBarOnlyOnTarget(targetEl);

    let died = false;
    if (newHp <= 0) {
      try { targetEl.remove(); } catch (e) {}
      died = true;
    }

    return { applied, died };
  }

  // SISTEMA DE COMBATE
  // FUNCIÓN: Resolver un ataque entre dos piezas
  function resolveAttack(attacker, target) {
    if (!attacker || !target) return { result: "fail" };

    const atkType = getPieceType(attacker);
    const targetParent = target.parentElement;

    let result;
    try { result = attackPiece(attacker, target); } catch (e) { result = null; }

    if (!result) {
      playMissSound();
      showBarOnlyOnTarget(target);
      showFloatingText("FALLO", targetParent, "#ff4444", "24px");
      return { result: "fail", died: false };
    }

    if (result.missed) {
      playMissSound();
      showBarOnlyOnTarget(target);
      showFloatingText("FALLO", targetParent, "#ff4444", "24px");
      return { result: "miss", died: false, reason: "accuracy" };
    }

    if (!result.success) {
      playMissSound();
      showBarOnlyOnTarget(target);
      showFloatingText("FALLO", targetParent, "#ff4444", "24px");
      return { result: "fail", died: false };
    }

    playAttackSound(atkType);

    if (result.died) {
      target.remove();
      try { targetParent.appendChild(attacker); } catch (e) {}
      return { result: "hit", died: true };
    }

    if (typeof result.damage === "number" && result.damage > 0) {
      showBarOnlyOnTarget(target);
      return { result: "hit", died: false, damage: result.damage };
    }

    const sup = applySupplementalDamageIfNeeded(attacker, target, result.damage);
    if (sup.died) {
      target.remove();
      try { targetParent.appendChild(attacker); } catch (e) {}
      return { result: "hit", died: true };
    }

    return { result: "hit", died: false };
  }

  // FUNCIÓN: Resolver una curación
  function resolveHeal(healer, target) {
    if (!healer || !target) return { result: "fail" };

    const healResult = healPiece(healer, target);

    if (healResult && healResult.success) {
      playHealSound();
      showFloatingText(`+${healResult.healAmount}`, target.parentElement, "#27ff43", "18px");
      return {
        result: "heal",
        healAmount: healResult.healAmount,
        newHP: healResult.newHP
      };
    }

    return { result: "fail" };
  }

  // SISTEMA DE FIN DE JUEGO
  // FUNCIÓN: Mostrar menú de fin de juego
  function showGameOverMenu(winner) {
    const menu = document.getElementById('game-over-menu');
    const overlay = document.getElementById('game-over-overlay');
    const title = document.getElementById('game-over-title');

    if (winner === 'w') {
      title.textContent = '¡Las Blancas Ganaron!';
      title.style.color = '#ffffff';
      safePlay(soundWin, 1);
    } else {
      title.textContent = '¡Las Negras Ganaron!';
      title.style.color = '#ffffff';
      safePlay(soundLose, 1);
    }

    menu.style.display = 'block';
    overlay.style.display = 'block';

    const acceptBtn = document.getElementById('game-over-accept-btn');
    acceptBtn.onclick = () => {
      window.location.href = 'index.html';
    };
  }

  // FUNCIÓN: Verificar condición de fin de juego (rey eliminado)
  function gameOverCheck() {
    const wKing = document.querySelector("img[alt='w-king']");
    const bKing = document.querySelector("img[alt='b-king']");

    if (!wKing) {
      showGameOverMenu('b');
      return true;
    }

    if (!bKing) {
      showGameOverMenu('w');
      return true;
    }

    return false;
  }

  // FUNCIÓN: Obtener nombre base del tipo de pieza (sin prefijo de color)
  function getBaseName(pType) {
    if (!pType) return null;
    const parts = pType.split("-");
    return parts[1] || parts[0] || null;
  }

  // SISTEMA DE MOVIMIENTOS
  // FUNCIÓN: Obtener movimientos posibles para una pieza seleccionada
  function getMovementMoves(square, pType) {
    const { row, col } = getCoords(square);
    const moves = [];
    const base = getBaseName(pType);

    if (!base || !selectedPiece) return moves;

    const stats = getStats(selectedPiece);
    if (!stats || !stats.moveOffsets) return moves;

    stats.moveOffsets.forEach(offset => {
      const r = row + offset.r;
      const c = col + offset.c;
      if (r >= 0 && r <= 11 && c >= 0 && c <= 11) {
        const pieceHere = pieceAt(r, c);
        const obstacleHere = hasObstacleAt(r, c);

        if (!pieceHere && !obstacleHere) {
          moves.push({ r, c });
        }
      }
    });

    return moves;
  }

  // FUNCIÓN: Obtener rango de ataque para una pieza seleccionada
  function getAttackRange(square, pType) {
    const { row, col } = getCoords(square);
    const attackRange = [];
    const base = getBaseName(pType);

    if (!base || !selectedPiece) return attackRange;

    const stats = getStats(selectedPiece);
    if (!stats || !stats.attackOffsets) return attackRange;

    stats.attackOffsets.forEach(offset => {
      const r = row + offset.r;
      const c = col + offset.c;
      if (r >= 0 && r <= 11 && c >= 0 && c <= 11) {
        attackRange.push({ r, c });
      }
    });

    return attackRange;
  }

  // FUNCIÓN: Obtener rango de curación para una pieza seleccionada (solo alfiles)
  function getHealRange(square, pType) {
    const { row, col } = getCoords(square);
    const healRange = [];
    const base = getBaseName(pType);

    if (!base || base !== "bishop" || !selectedPiece) return healRange;

    const stats = getStats(selectedPiece);
    if (!stats) return healRange;

    // Los alfiles curan en las 8 direcciones adyacentes
    const healOffsets = [
      { r:-1, c:0 }, { r:1, c:0 }, { r:0, c:-1 }, { r:0, c:1 },
      { r:-1, c:-1 }, { r:-1, c:1 }, { r:1, c:-1 }, { r:1, c:1 }
    ];

    healOffsets.forEach(offset => {
      const r = row + offset.r;
      const c = col + offset.c;
      if (r >= 0 && r <= 11 && c >= 0 && c <= 11) {
        healRange.push({ r, c });
      }
    });

    return healRange;
  }

  // SISTEMA DE MOVIMIENTOS PARA IA
  // FUNCIÓN: Obtener movimientos posibles para IA (sin pieza seleccionada)
  function getMovementMovesForAI(square, pType) {
    const { row, col } = getCoords(square);
    const moves = [];
    const base = getBaseName(pType);

    if (!base) return moves;

    const piece = square.querySelector(".piece:not(.obstacle)");
    if (!piece) return moves;

    const stats = getStats(piece);
    if (!stats || !stats.moveOffsets) return moves;

    stats.moveOffsets.forEach(offset => {
      const r = row + offset.r;
      const c = col + offset.c;
      if (r >= 0 && r <= 11 && c >= 0 && c <= 11) {
        const pieceHere = pieceAt(r, c);
        const obstacleHere = hasObstacleAt(r, c);

        if (!pieceHere && !obstacleHere) {
          moves.push({ r, c });
        }
      }
    });

    return moves;
  }

  // FUNCIÓN: Obtener rango de ataque para IA
  function getAttackRangeForAI(square, pType) {
    const { row, col } = getCoords(square);
    const attackRange = [];
    const base = getBaseName(pType);

    if (!base) return attackRange;

    const piece = square.querySelector(".piece:not(.obstacle)");
    if (!piece) return attackRange;

    const stats = getStats(piece);
    if (!stats || !stats.attackOffsets) return attackRange;

    stats.attackOffsets.forEach(offset => {
      const r = row + offset.r;
      const c = col + offset.c;
      if (r >= 0 && r <= 11 && c >= 0 && c <= 11) {
        attackRange.push({ r, c });
      }
    });

    return attackRange;
  }

  // FUNCIÓN: Obtener rango de curación para IA (solo alfiles)
  function getHealRangeForAI(square, pType) {
    const { row, col } = getCoords(square);
    const healRange = [];
    const base = getBaseName(pType);

    if (!base || base !== "bishop") return healRange;

    const piece = square.querySelector(".piece:not(.obstacle)");
    if (!piece) return healRange;

    const stats = getStats(piece);
    if (!stats) return healRange;

    const healOffsets = [
      { r: -1, c: 0 }, { r: 1, c: 0 }, { r: 0, c: -1 }, { r: 0, c: 1 },
      { r: -1, c: -1 }, { r: -1, c: 1 }, { r: 1, c: -1 }, { r: 1, c: 1 }
    ];

    healOffsets.forEach(offset => {
      const r = row + offset.r;
      const c = col + offset.c;
      if (r >= 0 && r <= 11 && c >= 0 && c <= 11) {
        healRange.push({ r, c });
      }
    });

    return healRange;
  }

  // SISTEMA DE VISUALIZACIÓN DE RANGOS
  // FUNCIÓN: Limpiar todas las marcas del tablero (movimiento, ataque, curación)
  function clearMarks() {
    document.querySelectorAll(".highlight").forEach(s => s.classList.remove("highlight"));
    document.querySelectorAll(".attack-range").forEach(s => s.classList.remove("attack-range"));
    document.querySelectorAll(".heal-range").forEach(s => s.classList.remove("heal-range"));
    currentMoveHighlights = [];
    currentAttackRangeHighlights = [];
    currentHealRangeHighlights = [];
    showMovementRange = false;
    showAttackRange = false;
    showHealRange = false;
  }

  // FUNCIÓN: Marcar movimientos y rangos en el tablero
  function markMoves(moves, rangeToMark, rangeType = "attack") {
    if (showMovementRange) {
      moves.forEach(m => {
        const sq = board.querySelector(`.square[data-row="${m.r}"][data-col="${m.c}"]`);
        if (!sq) return;

        const p = sq.querySelector(".piece:not(.obstacle)");
        const hasObstacle = hasObstacleAt(m.r, m.c);

        if (!p && !hasObstacle) {
          sq.classList.add("highlight");
          currentMoveHighlights.push(sq);
        }
      });
    }

    if (showAttackRange && rangeType === "attack") {
      rangeToMark.forEach(m => {
        const sq = board.querySelector(`.square[data-row="${m.r}"][data-col="${m.c}"]`);
        if (!sq) return;
        sq.classList.add("attack-range");
        currentAttackRangeHighlights.push(sq);
      });
    }

    if (showHealRange && rangeType === "heal") {
      rangeToMark.forEach(m => {
        const sq = board.querySelector(`.square[data-row="${m.r}"][data-col="${m.c}"]`);
        if (!sq) return;
        sq.classList.add("heal-range");
        currentHealRangeHighlights.push(sq);
      });
    }
  }

  // SISTEMA DE CONTROL DE PIEZAS ACTUADAS
  // FUNCIÓN: Marcar una pieza como ya actuada en este turno
  function markUnitActed(pieceEl) {
    if (!pieceEl) return;
    if (!pieceEl.dataset.uid) {
      pieceEl.dataset.uid = `p${(uidCounter++).toString(36)}`;
    }
    const key = pieceEl.dataset.uid;
    actedUnitsThisTurn.add(key);
    pieceEl.classList.add("unit-acted");
    pieceEl.style.opacity = "0.6";
    pieceEl.dataset.moved = "1";

    updatePieceVisualStates();
  }

  // FUNCIÓN: Obtener clave única para una pieza
  function pieceUniqueKey(pieceEl) {
    if (!pieceEl) return null;
    if (pieceEl.dataset && pieceEl.dataset.uid) return pieceEl.dataset.uid;
    return `${getPieceType(pieceEl) || 'x'}#${Math.random().toString(36).slice(2, 8)}`;
  }

  // FUNCIÓN: Verificar si una pieza ya actuó en ESTE turno
  function unitHasActed(pieceEl) {
    if (!pieceEl) return false;
    const key = pieceUniqueKey(pieceEl);
    return actedUnitsThisTurn.has(key);
  }

  // FUNCIÓN: Verificar si todas las piezas de un color han actuado
  // MODIFICADO: NUNCA cambia turno automáticamente - control total del jugador
  function allUnitsOfColorActed(color) {
    // SIEMPRE devolver false para desactivar cambio automático de turno
    // El turno solo cambia cuando el jugador presiona el botón "Terminar Turno"
    return false;
  }

  // FUNCIÓN: Reiniciar estado de piezas actuadas para un color específico
  function resetActedForColor(color) {
    actedUnitsThisTurn.clear();

    Array.from(document.querySelectorAll(".piece:not(.obstacle)")).forEach(p => {
      const t = getPieceType(p);
      if (t && t.startsWith(color)) {
        p.classList.remove("unit-acted");
        delete p.dataset.moved;
      }
    });

    updatePieceVisualStates();
  }

  // CONTROL DEL BOTÓN "TERMINAR TURNO"
  // FUNCIÓN: Actualizar estado del botón global de terminar turno
  function updateGlobalEndTurnButton() {
    const globalEndTurnBtn = document.getElementById('global-end-turn');
    if (!globalEndTurnBtn) return;

    const isWhiteTurn = window.turn === "w";
    const puedeHabilitar = isWhiteTurn && !iaEjecutandoTurno;

    globalEndTurnBtn.disabled = !puedeHabilitar;

    if (puedeHabilitar) {
      globalEndTurnBtn.textContent = 'Terminar Turno';
      globalEndTurnBtn.classList.remove('disabled');
    } else {
      globalEndTurnBtn.textContent = iaEjecutandoTurno ? 'IA Pensando...' : 'Turno de la IA';
      globalEndTurnBtn.classList.add('disabled');
    }
  }

  // FUNCIÓN: Configurar evento click del botón global de terminar turno
  function setupGlobalEndTurnButton() {
    const globalEndTurnBtn = document.getElementById('global-end-turn');
    if (!globalEndTurnBtn) return;

    globalEndTurnBtn.addEventListener('click', () => {
      // Solo funciona durante turno del jugador (blancas) y si la IA no está pensando
      if (window.turn !== "w" || iaEjecutandoTurno) return;

      // Marcar todas las piezas blancas restantes como actuadas
      // Esto asegura que todas las piezas se marquen antes de cambiar turno
      Array.from(document.querySelectorAll('.piece:not(.obstacle)')).forEach(p => {
        const type = getPieceType(p);
        if (type && type.startsWith(window.turn) && !unitHasActed(p)) {
          markUnitActed(p);
        }
      });

      // Cambiar turno manualmente (solo cuando el jugador presiona el botón)
      endTurnSwitch();
    });

    updateGlobalEndTurnButton();
  }

  // FUNCIONES DE CONTROL DE IA
  // FUNCIÓN: Iniciar turno de la IA (para efectos visuales)
  function iniciarTurnoIA() {
    iaEjecutandoTurno = true;
    updateGlobalEndTurnButton();
  }

  // FUNCIÓN: Finalizar turno de la IA (para efectos visuales)
  function finalizarTurnoIA() {
    iaEjecutandoTurno = false;
    updateGlobalEndTurnButton();
  }

  // FUNCIÓN: Verificar si hay enemigos en rango de ataque desde una posición
  function hasEnemiesInAttackRange(pieceEl, squareEl) {
    if (!pieceEl || !squareEl) return false;

    const attackRange = getAttackRange(squareEl, getPieceType(pieceEl));

    for (const pos of attackRange) {
      const p = pieceAt(pos.r, pos.c);
      if (p && isEnemy(p, window.turn)) {
        return true;
      }
    }

    return false;
  }

  // FUNCIÓN: Verificar si hay aliados para curar desde una posición
  function hasAlliesToHeal(pieceEl, squareEl) {
    if (!pieceEl || !squareEl || !canPieceHeal(pieceEl)) return false;

    const healRange = getHealRange(squareEl, getPieceType(pieceEl));

    for (const pos of healRange) {
      const p = pieceAt(pos.r, pos.c);
      if (p && isOwnPiece(p, window.turn) && p !== pieceEl) {
        const targetStats = getStats(p);
        if (targetStats && targetStats.hp < targetStats.maxHP) {
          return true;
        }
      }
    }

    return false;
  }

  // SISTEMA DE EFECTOS VISUALES
  // FUNCIÓN: Mostrar texto flotante (daño, curación, fallo, etc.)
  function showFloatingText(text, element, color = "white", fontSize = "14px") {
    const floatingText = document.createElement("div");
    floatingText.textContent = text;
    floatingText.className = "floating-text";
    floatingText.style.cssText = `
      position: fixed;
      color: ${color};
      font-weight: bold;
      font-size: ${fontSize};
      font-family: 'Medieval', sans-serif;
      z-index: 10000;
      pointer-events: none;
      animation: floatUp 1.5s ease-out forwards;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
      white-space: nowrap;
    `;

    const rect = element.getBoundingClientRect();
    const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;

    floatingText.style.left = (rect.left + rect.width / 2 + scrollX) + 'px';
    floatingText.style.top = (rect.top + rect.height / 2 + scrollY) + 'px';
    floatingText.style.transform = 'translate(-50%, -50%)';

    document.body.appendChild(floatingText);
    setTimeout(() => floatingText.remove(), 1500);
  }

  // MANEJADOR PRINCIPAL DE CLICS EN CASILLAS
  // FUNCIÓN: Manejar clic en una casilla del tablero
  // MODIFICADO: Eliminado cambio automático de turno
  function clickSquare(e) {
    const square = e.currentTarget;
    const clickedPiece = square.querySelector(".piece:not(.obstacle)");
    const clickedType = getPieceType(clickedPiece);

    // Cancelar acción si se hace clic fuera de rangos con modo activo
    if (mode && !square.classList.contains("highlight") && 
        !square.classList.contains("attack-range") && 
        !square.classList.contains("heal-range")) {
      clearMarks();
      mode = null;
      if (selectedPiece) selectedPiece.style.outline = "2px solid yellow";
      return;
    }

    // MOVER: casilla vacía en modo "move"
    if (mode === "move" && selectedPiece && square.classList.contains("highlight") && !clickedPiece) {
      // VERIFICAR OBSTÁCULOS
      if (hasObstacleAt(getCoords(square).row, getCoords(square).col)) {
        showFloatingText("¡OBSTÁCULO!", square, "#ff8800", "20px");
        square.style.boxShadow = "0 0 15px 5px #ff8800";
        square.style.transition = "box-shadow 0.3s";
        setTimeout(() => { square.style.boxShadow = ""; }, 800);
        return;
      }

      selectedSquareEl = square;
      square.appendChild(selectedPiece);
      playMoveSound(getPieceType(selectedPiece));

      clearMarks();
      mode = null;

      const hasEnemies = hasEnemiesInAttackRange(selectedPiece, square);
      const hasHealTargets = hasAlliesToHeal(selectedPiece, square);

      // Si después de moverse puede atacar o curar, mostrar menú de acción
      if (hasEnemies || hasHealTargets) {
        markUnitActed(selectedPiece);
        openActionMenuForPiece(selectedPiece, square);
      } else {
        markUnitActed(selectedPiece);
        if (selectedPiece) selectedPiece.style.outline = "";
        selectedPiece = null;
        selectedSquareEl = null;
      }

      updatePieceVisualStates();
      
      // NOTA: NO hay cambio automático de turno aquí
      // El turno solo cambia cuando el jugador presiona el botón "Terminar Turno"
      
      return;
    }

    // ATAQUE: casilla con enemigo en modo "attack"
    if (mode === "attack" && selectedPiece && clickedPiece && 
        isEnemy(clickedPiece, window.turn) && square.classList.contains("attack-range")) {
      const attackResult = resolveAttack(selectedPiece, clickedPiece);

      if (selectedPiece && selectedPiece.parentElement) {
        markUnitActed(selectedPiece);
      }

      if (selectedPiece) selectedPiece.style.outline = "";
      selectedPiece = null;
      selectedSquareEl = null;
      clearMarks();
      mode = null;

      if (gameOverCheck()) return;

      // NOTA: NO hay cambio automático de turno aquí
      // El turno solo cambia cuando el jugador presiona el botón "Terminar Turno"

      updatePieceVisualStates();
      return;
    }

    // CURACIÓN: casilla con aliado en modo "heal"
    if (mode === "heal" && selectedPiece && clickedPiece && 
        isOwnPiece(clickedPiece, window.turn) && clickedPiece !== selectedPiece && 
        square.classList.contains("heal-range")) {
      const healResult = resolveHeal(selectedPiece, clickedPiece);

      if (selectedPiece && selectedPiece.parentElement) {
        markUnitActed(selectedPiece);
      }

      if (selectedPiece) selectedPiece.style.outline = "";
      selectedPiece = null;
      selectedSquareEl = null;
      clearMarks();
      mode = null;

      // NOTA: NO hay cambio automático de turno aquí
      // El turno solo cambia cuando el jugador presiona el botón "Terminar Turno"

      updatePieceVisualStates();
      return;
    }

    // Clic sobre rangos sin modo activo → ignorar
    if ((square.classList.contains("highlight") || 
         square.classList.contains("attack-range") || 
         square.classList.contains("heal-range")) && !mode) {
      return;
    }

    // Selección de pieza propia (solo si es turno de ese color y no ha actuado)
    if (clickedPiece && clickedType && isOwnPiece(clickedPiece, window.turn)) {
      if (unitHasActed(clickedPiece)) {
        clickedPiece.style.outline = "2px solid rgba(255,0,0,0.8)";
        setTimeout(() => { if (clickedPiece) clickedPiece.style.outline = ""; }, 350);
        return;
      }

      if (selectedPiece) selectedPiece.style.outline = "";
      clearMarks();

      selectedPiece = clickedPiece;
      selectedPiece.style.outline = "2px solid yellow";
      selectedSquareEl = square;

      openActionMenuForPiece(selectedPiece, square);
      return;
    }

    // Clic fuera de cualquier acción válida → limpiar selección
    if (selectedPiece) selectedPiece.style.outline = "";
    selectedPiece = null;
    selectedSquareEl = null;
    clearMarks();
    document.dispatchEvent(new CustomEvent("hide-action-menu"));
  }

  // FUNCIÓN: Asignar manejadores de clic a todas las casillas
  function attachSquareHandlers() {
    document.querySelectorAll(".square").forEach(sq => {
      if (!sq._hasClick) {
        sq.addEventListener("click", clickSquare);
        sq._hasClick = true;
      }
    });
  }
  attachSquareHandlers();

  // SISTEMA DE COMANDOS (MENÚ DE ACCIONES)
  // MANEJADOR: Eventos de comando desde el menú de acciones
  document.addEventListener("unit-command", (ev) => {
    const cmd = ev.detail && ev.detail.command;
    if (!cmd || !selectedPiece) return;

    if (cmd === "move") {
      if (unitHasActed(selectedPiece)) {
        document.dispatchEvent(new CustomEvent("hide-action-menu"));
        selectedPiece.style.outline = "2px solid rgba(255,0,0,0.8)";
        setTimeout(() => { if (selectedPiece) selectedPiece.style.outline = ""; }, 300);
        return;
      }

      mode = "move";
      clearMarks();
      showMovementRange = true;
      showAttackRange = false;
      showHealRange = false;

      if (selectedSquareEl) {
        const moves = getMovementMoves(selectedSquareEl, getPieceType(selectedPiece));
        const attackRange = getAttackRange(selectedSquareEl, getPieceType(selectedPiece));
        markMoves(moves, attackRange, "attack");
      }
      return;
    }

    if (cmd === "attack") {
      mode = "attack";
      showMovementRange = false;
      showAttackRange = true;
      showHealRange = false;

      if (selectedSquareEl) {
        const moves = getMovementMoves(selectedSquareEl, getPieceType(selectedPiece));
        const attackRange = getAttackRange(selectedSquareEl, getPieceType(selectedPiece));
        markMoves(moves, attackRange, "attack");
      }
      return;
    }

    if (cmd === "heal") {
      mode = "heal";
      showMovementRange = false;
      showAttackRange = false;
      showHealRange = true;

      if (selectedSquareEl) {
        const moves = getMovementMoves(selectedSquareEl, getPieceType(selectedPiece));
        const healRange = getHealRange(selectedSquareEl, getPieceType(selectedPiece));
        markMoves(moves, healRange, "heal");
      }
      return;
    }
  });

  // FUNCIÓN: Abrir menú de acciones para una pieza específica
  function openActionMenuForPiece(pieceEl, squareEl) {
    if (!pieceEl || !squareEl) return;

    const attackRange = getAttackRange(squareEl, getPieceType(pieceEl));
    let hasAttackTargets = false;
    let hasHealTargets = false;

    // Verificar si hay enemigos en rango de ataque
    for (const pos of attackRange) {
      const p = pieceAt(pos.r, pos.c);
      if (p && isEnemy(p, window.turn)) {
        hasAttackTargets = true;
        break;
      }
    }

    // Verificar si hay aliados para curar (solo alfiles)
    if (canPieceHeal && canPieceHeal(pieceEl)) {
      const healRange = getHealRange(squareEl, getPieceType(pieceEl));
      for (const pos of healRange) {
        const p = pieceAt(pos.r, pos.c);
        if (p && isOwnPiece(p, window.turn) && p !== pieceEl) {
          const targetStats = getStats(p);
          if (targetStats && targetStats.hp < targetStats.maxHP) {
            hasHealTargets = true;
            break;
          }
        }
      }
    }

    const moved = unitHasActed(pieceEl);

    const rect = squareEl.getBoundingClientRect();
    document.dispatchEvent(new CustomEvent("show-action-menu", {
      detail: {
        pieceEl,
        squareEl,
        canAttack: hasAttackTargets,
        canHeal: hasHealTargets,
        moved: moved,
        x: rect.right + 6,
        y: rect.top
      }
    }));
  }

  // SISTEMA PRINCIPAL DE CAMBIO DE TURNO
  // FUNCIÓN: Cambiar turno del juego (jugador ↔ IA)
  // MODIFICADO: Control manual total - solo cambia con botón o cuando la IA termina
  function endTurnSwitch() {
    console.log("🔄 Cambio de turno solicitado");
    
    // Prevenir cambio si la IA está ejecutando y no controla el cambio
    if (iaEjecutandoTurno && !iaControlaCambioTurno) {
      console.log("⚠️ Ignorando cambio durante ejecución de IA");
      return;
    }
    
    // Cambiar turno
    window.turn = (window.turn === "w") ? "b" : "w";

    // Limpiar registro de piezas actuadas para el nuevo turno
    actedUnitsThisTurn.clear();

    // Restablecer estado visual de todas las piezas
    Array.from(document.querySelectorAll(".piece:not(.obstacle)")).forEach(p => {
      p.classList.remove("unit-acted", "unit-inactive");
      delete p.dataset.moved;
    });

    // Limpiar interfaces
    document.dispatchEvent(new CustomEvent("hide-action-menu"));
    clearMarks();

    if (selectedPiece) selectedPiece.style.outline = "";
    selectedPiece = null;
    selectedSquareEl = null;

    updateGlobalEndTurnButton();
    updatePieceVisualStates();

    // ACTIVAR IA CUANDO ES TURNO DE LAS NEGRAS
    if (window.turn === "b" && window.ia) {
      console.log("🤖 Activando turno de la IA...");
      iniciarTurnoIA();

      // Pequeña pausa antes de que la IA empiece
      setTimeout(() => {
        if (window.ia && window.ia.jugarTurnoIA) {
          // Marcar que la IA ahora controla el cambio de turno
          iaControlaCambioTurno = true;
          window.ia.jugarTurnoIA();
        } else {
          // Fallback si la IA no está disponible
          console.error("⚠️ IA no disponible");
          finalizarTurnoIA();
          iaControlaCambioTurno = false;
          setTimeout(() => {
            window.turn = "w";
            updateGlobalEndTurnButton();
            updatePieceVisualStates();
          }, 1000);
        }
      }, 500);
    } else {
      // Restaurar control cuando no es turno de la IA
      iaControlaCambioTurno = false;
    }

    if (gameOverCheck()) return;
  }

  // FUNCIÓN: Compactar conjunto de piezas actuadas (limpieza de IDs obsoletos)
  function compactActedSet() {
    const presentUids = new Set();
    Array.from(document.querySelectorAll(".piece:not(.obstacle)")).forEach(p => {
      if (!p.dataset.uid) p.dataset.uid = `p${(uidCounter++).toString(36)}`;
      presentUids.add(p.dataset.uid);
    });

    for (const k of Array.from(actedUnitsThisTurn)) {
      if (!presentUids.has(k)) actedUnitsThisTurn.delete(k);
    }
  }

  // SISTEMA DE OBSERVACIÓN DE CAMBIOS EN EL DOM
  // OBSERVADOR: Detectar cambios en el tablero (piezas añadidas/eliminadas)
  const observer = new MutationObserver((mutations) => {
    let added = false;
    for (const m of mutations) {
      if (m.addedNodes && m.addedNodes.length) {
        m.addedNodes.forEach(node => {
          if (node.nodeType === 1) {
            if (node.classList && node.classList.contains("piece") && !node.dataset.uid) {
              node.dataset.uid = `p${(uidCounter++).toString(36)}`;
              added = true;
            }
            const nested = node.querySelector && node.querySelectorAll && 
                          node.querySelectorAll(".piece:not(.obstacle)");
            if (nested && nested.length) {
              nested.forEach(n => {
                if (!n.dataset.uid) {
                  n.dataset.uid = `p${(uidCounter++).toString(36)}`;
                  added = true;
                }
              });
            }
          }
        });
      }
    }
    if (added) {
      attachSquareHandlers();
      updatePieceVisualStates();
    }
    compactActedSet();

    if (!iaEjecutandoTurno) {
      updateGlobalEndTurnButton();
    }
  });
  observer.observe(board, { childList: true, subtree: true });

  // Configuración inicial después de cargar todo
  setTimeout(() => {
    setupGlobalEndTurnButton();
    updatePieceVisualStates();
  }, 500);

  // EXPORTACIÓN DE FUNCIONES PARA IA Y OTROS MÓDULOS
  window.getMovementMoves = getMovementMoves;
  window.getAttackRange = getAttackRange;
  window.getHealRange = getHealRange;
  window.getMovementMovesForAI = getMovementMovesForAI;
  window.getAttackRangeForAI = getAttackRangeForAI;
  window.getHealRangeForAI = getHealRangeForAI;
  window.endTurnSwitch = endTurnSwitch;
  window.updateGlobalEndTurnButton = updateGlobalEndTurnButton;
  window.resetActedForColor = resetActedForColor;
  window.clearMarks = clearMarks;
  window.iniciarTurnoIA = iniciarTurnoIA;
  window.finalizarTurnoIA = finalizarTurnoIA;
  window.pieceAt = pieceAt;
  window.isEnemy = isEnemy;
  window.isOwnPiece = isOwnPiece;
  window.getStats = getStats;
  window.getPieceType = getPieceType;
  window.getCoords = getCoords;
  window.pieceUniqueKey = pieceUniqueKey;
  window.turn = window.turn;
  window.actedUnits = actedUnitsThisTurn;
  window.iaEjecutandoTurno = iaEjecutandoTurno;
  window.hasObstacleAt = hasObstacleAt;
  window.updatePieceVisualStates = updatePieceVisualStates;
  window.iaControlaCambioTurno = iaControlaCambioTurno;
  
  // Función adicional para forzar cambio manual de turno
  window.forzarCambioTurno = function() {
    console.log("⚡ Forzando cambio de turno manualmente");
    endTurnSwitch();
  };
});