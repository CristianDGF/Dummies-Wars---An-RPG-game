// Mapa débil (WeakMap) para almacenar las estadísticas de cada pieza
// WeakMap permite que las piezas sean eliminadas por el recolector de basura cuando se destruyen
const pieceStatsMap = new WeakMap();

// Función para crear las estadísticas base según el tipo de pieza
function buildStatsForType(type) {
  switch(type){
    // PEÓN (blanco y negro tienen las mismas estadísticas)
    case "w-pawn":
    case "b-pawn":
      return {
        hp:85, maxHP:85,                   // Vida actual y vida máxima
        attack:20, defense:50,             // Poder de ataque y defensa
        accuracy:0.9, // 90% de precisión   // Probabilidad de acertar el ataque
        // Movimientos posibles
        moveOffsets: [
          // Adelante y atrás
          {r:-1, c:0}, {r:-2, c:0},  // Adelante
          {r:1, c:0}, {r:2, c:0},    // Atrás
          // Laterales
          {r:0, c:-1}, {r:0, c:-2},  // Izquierda
          {r:0, c:1}, {r:0, c:2},    // Derecha
          // Diagonales
          {r:-1, c:-1}, {r:-1, c:1}, // Diagonal adelante-izquierda/adelante-derecha
          {r:1, c:-1}, {r:1, c:1}    // Diagonal atrás-izquierda/atrás-derecha
        ],
        // Rangos de ataque
        attackOffsets: [
          // Mismos offsets que movimiento para ataque cuerpo a cuerpo
          {r:-1, c:0}, {r:-1, c:0},  // Adelante
          {r:1, c:0}, {r:1, c:0},    // Atrás
          // Laterales
          {r:0, c:-1}, {r:0, c:-1},  // Izquierda
          {r:0, c:1}, {r:0, c:1},    // Derecha
          // Diagonales
          {r:-1, c:-1}, {r:-1, c:1}, // Diagonales adelante
          {r:1, c:-1}, {r:1, c:1}    // Diagonales atrás
        ]
      };

    // REY (blanco y negro)
    case "w-king":
    case "b-king":
      return {
        hp:200, maxHP:200,
        attack:25, defense:55,
        accuracy:1, // 100% de precisión (el rey nunca falla)
        moveOffsets: [
          // Movimientos similares al peón pero con vida mucho mayor
          {r:-1, c:0}, {r:-2, c:0},
          {r:1, c:0}, {r:2, c:0},
          {r:0, c:-1}, {r:0, c:-2},
          {r:0, c:1}, {r:0, c:2},
          {r:-1, c:-1}, {r:-1, c:1},
          {r:1, c:-1}, {r:1, c:1}
        ],
        attackOffsets: [
          {r:-1, c:0}, {r:-1, c:0},
          {r:1, c:0}, {r:1, c:0},
          {r:0, c:-1}, {r:0, c:-1},
          {r:0, c:1}, {r:0, c:1},
          {r:-1, c:-1}, {r:-1, c:1},
          {r:1, c:-1}, {r:1, c:1}
        ]
      };

    // ALFIL (blanco y negro)
    case "w-bishop":
    case "b-bishop":
      return {
        hp:100, maxHP:100,
        attack:12, defense:100,      // Defensa alta, ataque bajo
        accuracy:0.8, // 80% de precisión
        healPower: 25, // Poder de curación (SOLO para alfiles)
        moveOffsets: [
          // Movimientos similares a otras piezas pero con poder de curación
          {r:-1, c:0}, {r:-2, c:0},
          {r:1, c:0}, {r:2, c:0},
          {r:0, c:-1}, {r:0, c:-2},
          {r:0, c:1}, {r:0, c:2},
          {r:-1, c:-1}, {r:-1, c:1},
          {r:1, c:-1}, {r:1, c:1}
        ],
        attackOffsets: [
          {r:-1, c:0}, {r:-1, c:0},
          {r:1, c:0}, {r:1, c:0},
          {r:0, c:-1}, {r:0, c:-1},
          {r:0, c:1}, {r:0, c:1},
          {r:-1, c:-1}, {r:-1, c:1},
          {r:1, c:-1}, {r:1, c:1}
        ]
      };

    // CABALLO (blanco y negro)
    case "w-knight":
    case "b-knight":
      return {
        hp:120, maxHP:120,
        attack:22, defense:115,
        accuracy:0.85, // 85% de precisión
        // Movimientos
        moveOffsets: [
          // Adelante y atrás
          {r:-1, c:0}, {r:-2, c:0}, {r:-3, c:0}, {r:-1, c:-1}, {r:-2, c:-1}, {r:-3, c:-1}, {r:-1, c:1}, {r:-2, c:1}, {r:-3, c:1},
          {r:1, c:0}, {r:2, c:0}, {r:3, c:0}, {r:1, c:-1}, {r:2, c:-1}, {r:3, c:-1}, {r:1, c:1}, {r:2, c:1}, {r:3, c:1},
          // Laterales
          {r:0, c:1}, {r:0, c:2}, {r:0, c:3}, {r:-1, c:2}, {r:-1, c:3}, {r:1, c:2}, {r:1, c:3},
          {r:0, c:-1}, {r:0, c:-2}, {r:0, c:-3}, {r:-1, c:-2}, {r:-1, c:-3}, {r:1, c:-2}, {r:1, c:-3},
          // Diagonales
          {r:-2, c:2}, {r:2, c:2},
          {r:-2, c:-2}, {r:2, c:-2}
        ],
        attackOffsets: [
          // Ataque en rangos cortos
          {r:-1, c:0}, {r:-1, c:0},
          {r:1, c:0}, {r:1, c:0},
          {r:0, c:-1}, {r:0, c:-1},
          {r:0, c:1}, {r:0, c:1},
          {r:-1, c:-1}, {r:-1, c:1},
          {r:1, c:-1}, {r:1, c:1}
        ]
      };

    // TORRE (blanco y negro)
    case "w-rook":
    case "b-rook":
      return {
        hp:190, maxHP:190,             // Vida muy alta
        attack:25, defense:150,        // Defensa muy alta
        accuracy:0.95, // 95% de precisión
        moveOffsets: [
          // Movimientos
          {r:-1, c:0}, {r:-2, c:0},   // Adelante
          {r:1, c:0}, {r:2, c:0},     // Atrás
          {r:0, c:1}, {r:0, c:2},     // Derecha
          {r:0, c:-1}, {r:0, c:-2},   // Izquierda
          // Diagonales
          {r:-1, c:1}, {r:1, c:1},    // Diagonales derecha
          {r:-1, c:-1}, {r:1, c:-1}   // Diagonales izquierda
        ],
        attackOffsets: [
          // Rango de ataque
          {r:-1, c:0}, {r:-2, c:0}, {r:-3, c:0}, {r:-1, c:-1}, {r:-2, c:-1}, {r:-3, c:-1}, {r:-1, c:1}, {r:-2, c:1}, {r:-3, c:1},
          {r:1, c:0}, {r:2, c:0}, {r:3, c:0}, {r:1, c:-1}, {r:2, c:-1}, {r:3, c:-1}, {r:1, c:1}, {r:2, c:1}, {r:3, c:1},
          {r:0, c:1}, {r:0, c:2}, {r:0, c:3}, {r:-1, c:2}, {r:-1, c:3}, {r:1, c:2}, {r:1, c:3},
          {r:0, c:-1}, {r:0, c:-2}, {r:0, c:-3}, {r:-1, c:-2}, {r:-1, c:-3}, {r:1, c:-2}, {r:1, c:-3},
          {r:-2, c:2}, {r:2, c:2},
          {r:-2, c:-2}, {r:2, c:-2}
        ]
      };

    // REINA (blanco y negro)
    case "w-queen":
    case "b-queen":
      return {
        hp:180, maxHP:180,
        attack:40, defense:100,       // Ataque más alto, defensa media
        accuracy:0.9, // 90% de precisión
        moveOffsets: [
          // Movimientos
          {r:-1, c:0}, {r:-2, c:0}, {r:-3, c:0}, {r:-1, c:1}, {r:-2, c:1}, {r:-1, c:-1}, {r:-2, c:-1},
          {r:1, c:0}, {r:2, c:0}, {r:3, c:0}, {r:1, c:1}, {r:2, c:1}, {r:1, c:-1}, {r:2, c:-1},
          {r:0, c:1}, {r:0, c:2}, {r:0, c:3},
          {r:0, c:-1}, {r:0, c:-2}, {r:0, c:-3},
          {r:-1, c:2}, {r:1, c:2},
          {r:-1, c:-2}, {r:1, c:-2}
        ],
        attackOffsets: [
          // Ataque
          {r:-1, c:0}, {r:-2, c:0}, {r:-3, c:0}, {r:-1, c:-1}, {r:-2, c:-1}, {r:-3, c:-1}, {r:-1, c:1}, {r:-2, c:1}, {r:-3, c:1},
          {r:1, c:0}, {r:2, c:0}, {r:3, c:0}, {r:1, c:-1}, {r:2, c:-1}, {r:3, c:-1}, {r:1, c:1}, {r:2, c:1}, {r:3, c:1},
          {r:0, c:1}, {r:0, c:2}, {r:0, c:3}, {r:-1, c:2}, {r:-1, c:3}, {r:1, c:2}, {r:1, c:3},
          {r:0, c:-1}, {r:0, c:-2}, {r:0, c:-3}, {r:-1, c:-2}, {r:-1, c:-3}, {r:1, c:-2}, {r:1, c:-3},
          {r:-2, c:2}, {r:2, c:2},
          {r:-2, c:-2}, {r:2, c:-2}
        ]
      };

    default: return null; // Tipo de pieza no reconocido
  }
}

/* SISTEMA DE BARRA DE VIDA */

// Encuentra la barra de vida asociada a una pieza
function findHPBarForPiece(pieceEl) {
  if (!pieceEl) return null;
  
  // Busca barra dentro del elemento de la pieza
  const barInPiece = pieceEl.querySelector(".hp-bar");
  if (barInPiece) return barInPiece;

  // Si no está en la pieza, busca en la casilla padre
  const parentSquare = pieceEl.parentElement;
  if (!parentSquare) return null;

  return parentSquare.querySelector(".hp-bar");
}

// Inicializa las estadísticas para todas las piezas en el tablero
function initPieceStats() {
  document.querySelectorAll(".piece").forEach(pieceEl => {
    // Si la pieza ya tiene estadísticas, saltar
    if (pieceStatsMap.has(pieceEl)) return;

    // Obtener tipo de pieza del atributo alt de la imagen
    const img = pieceEl.querySelector("img");
    const type = img ? img.alt : null;
    if (!type) return;

    // Construir estadísticas base según el tipo
    const baseStats = buildStatsForType(type);
    if (!baseStats) return;

    // Guardar estadísticas en el WeakMap
    pieceStatsMap.set(pieceEl, { ...baseStats });

    // Buscar o crear barra de vida
    let bar = findHPBarForPiece(pieceEl);

    if (!bar) {
      // Si no hay barra, crear una nueva
      const square = pieceEl.parentElement;
      square.style.position = "relative"; // Para posicionamiento absoluto de la barra

      bar = document.createElement("div");
      bar.className = "hp-bar";
      bar.style.position = "absolute";
      bar.style.bottom = "2px"; // Posición en la parte inferior
      bar.style.left = "2px";   // Pequeño margen izquierdo
      bar.style.width = "90%";  // Ancho casi completo
      bar.style.height = "6px"; // Altura pequeña
      bar.style.background = "red"; // Fondo rojo (vida vacía)
      bar.style.border = "1px solid black"; // Borde negro
      bar.style.display = "block"; // Mostrar siempre

      // Crear el relleno de la barra (parte verde)
      const fill = document.createElement("div");
      fill.className = "hp-fill";
      fill.style.height = "100%";
      fill.style.width = "100%"; // Inicialmente llena
      fill.style.background = "lime"; // Verde para vida llena

      bar.appendChild(fill);
      square.appendChild(bar); // Añadir barra a la casilla
    } else {
      // Si ya hay barra pero no tiene relleno, añadirlo
      if (!bar.querySelector(".hp-fill")) {
        const fill = document.createElement("div");
        fill.className = "hp-fill";
        fill.style.height = "100%";
        fill.style.width = "100%";
        fill.style.background = "lime";
        bar.appendChild(fill);
      }
    }
  });
}

// Obtiene las estadísticas de una pieza específica
function getStats(pieceEl) {
  return pieceStatsMap.get(pieceEl) || null;
}

// Actualiza la barra de vida visualmente según las estadísticas actuales
function updateHPBar(pieceEl) {
  if (!pieceEl) return;
  const stats = getStats(pieceEl);
  if (!stats) return;

  const bar = findHPBarForPiece(pieceEl);
  if (!bar) return;

  const fill = bar.querySelector(".hp-fill");
  if (!fill) return;

  // Calcular porcentaje de vida (0-100)
  const pct = stats.maxHP > 0 ?
    Math.max(0, Math.min(100, (stats.hp / stats.maxHP) * 100)) : 0;

  // Actualizar ancho y color según porcentaje
  fill.style.width = pct + "%";
  // Cambiar color: verde >50%, amarillo 25-50%, rojo <25%
  fill.style.background = pct > 50 ? "lime" : pct > 25 ? "yellow" : "red";
  bar.style.display = "block"; // Asegurar que se muestra
}

/* SISTEMA DE ATAQUE */

// Realiza un ataque de una pieza a otra
function attackPiece(attackerEl, targetEl) {
  const aStats = getStats(attackerEl); // Estadísticas del atacante
  const tStats = getStats(targetEl);   // Estadísticas del objetivo

  // Verificar que ambas piezas tengan estadísticas
  if (!aStats || !tStats)
    return { success:false, damage:0, died:false, reason:"no_stats", missed:false };

  // Probabilidad de fallo basada en accuracy
  if (Math.random() > aStats.accuracy) {
    return { 
      success:false, 
      damage:0, 
      died:false, 
      reason:"accuracy_miss", 
      missed:true 
    };
  }

  // Cálculo de daño (fórmula de reducción por defensa)
  const damage = Math.max(1, Math.round(aStats.attack * (100 / (100 + tStats.defense))));
  tStats.hp = Math.max(0, tStats.hp - damage);

  updateHPBar(targetEl); // Actualizar barra de vida visual

  let died = false;
  // Si la vida llega a 0, eliminar la pieza
  if (tStats.hp <= 0) {
    targetEl.remove();
    pieceStatsMap.delete(targetEl); // Eliminar del WeakMap
    died = true;
  }

  return { 
    success:true, 
    damage, 
    died, 
    reason:null, 
    missed:false 
  };
}

/* SISTEMA DE CURACIÓN (SOLO PARA ALFILES) */

// Realiza una curación de un alfil a otra pieza
function healPiece(healerEl, targetEl) {
  const healerStats = getStats(healerEl);
  const targetStats = getStats(targetEl);

  if (!healerStats || !targetStats)
    return { success: false, reason: "no_stats" };

  // Verificar que el alfil tenga poder de curación
  if (!healerStats.healPower || healerStats.healPower <= 0)
    return { success: false, reason: "cannot_heal" };

  // Calcular curación
  const healAmount = healerStats.healPower;
  const newHP = Math.min(targetStats.maxHP, targetStats.hp + healAmount); // No superar vida máxima
  const actualHeal = newHP - targetStats.hp; // Curación real aplicada

  targetStats.hp = newHP;
  updateHPBar(targetEl);

  return { 
    success: true, 
    healAmount: actualHeal,
    newHP: newHP,
    reason: null 
  };
}

/* OBTENER RANGO DE CURACIÓN (SOLO PARA ALFILES) */

// Obtiene las casillas donde un alfil puede curar
function getHealRange(square, pType) {
  const {row, col} = getCoords(square);
  const healRange = [];
  const base = getBaseName(pType);

  // Solo alfiles pueden curar
  if (!base || base !== "bishop") return healRange;

  const stats = getStats(selectedPiece);
  if (!stats || !stats.healOffsets) return healRange;

  // Usar los offsets de curación definidos
  stats.healOffsets.forEach(offset => {
    const r = row + offset.r;
    const c = col + offset.c;
    if (r >= 0 && r <= 11 && c >= 0 && c <= 11) {
      healRange.push({r, c});
    }
  });

  return healRange;
}

/* ACTUALIZACIÓN DINÁMICA DE ESTADÍSTICAS */

// Actualiza las estadísticas de una pieza específica
function setPieceStatsByElement(pieceEl, newStats) {
  const cur = getStats(pieceEl);
  if (!cur) return false;

  // Fusionar estadísticas actuales con las nuevas
  pieceStatsMap.set(pieceEl, { ...cur, ...newStats });
  updateHPBar(pieceEl); // Actualizar visualmente
  return true;
}

/* VERIFICACIONES */

// Verifica si una pieza puede curar (solo alfiles)
function canPieceHeal(pieceEl) {
  const stats = getStats(pieceEl);
  return stats && stats.healPower && stats.healPower > 0;
}

/* FUNCIONES AUXILIARES */

// Obtiene coordenadas de una casilla
function getCoords(square) {
  return {
    row: parseInt(square.dataset.row, 10),
    col: parseInt(square.dataset.col, 10)
  };
}

// Obtiene el nombre base de un tipo de pieza (ej: "w-pawn" -> "pawn")
function getBaseName(pType) {
  if (!pType) return null;
  const parts = pType.split("-");
  return parts[1] || parts[0] || null;
}

/* EXPOSICIÓN DE FUNCIONES AL ÁMBITO GLOBAL */

window.initPieceStats = initPieceStats;       // Inicializar estadísticas
window.getStats = getStats;                   // Obtener estadísticas
window.attackPiece = attackPiece;             // Realizar ataque
window.updateHPBar = updateHPBar;             // Actualizar barra de vida
window.setPieceStatsByElement = setPieceStatsByElement; // Modificar estadísticas
window.healPiece = healPiece;                 // Realizar curación
window.canPieceHeal = canPieceHeal;           // Verificar si puede curar
window.getHealRange = getHealRange;           // Obtener rango de curación

// Inicializar cuando el DOM esté cargado
document.addEventListener("DOMContentLoaded", () => {
  initPieceStats();
});