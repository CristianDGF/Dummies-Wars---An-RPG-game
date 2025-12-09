// Obtiene referencia al elemento HTML donde se renderizará el tablero
const board = document.getElementById("chess-board");

// Objeto con las rutas de las imágenes de todas las piezas de ajedrez
const pieceImages = {
  "w-pawn": "../img/w_pawn.png",    // Peón blanco
  "w-rook": "../img/w_rook.png",    // Torre blanca
  "w-knight": "../img/w_knight.png", // Caballo blanco
  "w-bishop": "../img/w_bishop.png", // Alfil blanco
  "w-queen": "../img/w_queen.png",  // Reina blanca
  "w-king": "../img/w_king.png",    // Rey blanco
  "b-pawn": "../img/b_pawn.png",    // Peón negro
  "b-rook": "../img/b_rook.png",    // Torre negra
  "b-knight": "../img/b_knight.png", // Caballo negro
  "b-bishop": "../img/b_bishop.png", // Alfil negro
  "b-queen": "../img/b_queen.png",  // Reina negra
  "b-king": "../img/b_king.png"     // Rey negro
};

// Objeto con las rutas de las imágenes de obstáculos
const obstacleImages = {
  "mountain": "../img/mountain.png", // Imagen de montaña
  "trees": "../img/trees.png"        // Imagen de árboles/bosque
};

// Definir zonas de aparición para las piezas negras (parte superior del tablero)
const BLACK_ZONE = {
  rows: [0, 1],                    // Filas 0 y 1 (las dos primeras)
  cols: [2, 3, 4, 5, 6, 7, 8, 9]  // Columnas 2 a 9 (centrales, no los bordes)
};

// Definir zonas de aparición para las piezas blancas (parte inferior del tablero)
const WHITE_ZONE = {
  rows: [10, 11],                  // Filas 10 y 11 (las dos últimas)
  cols: [2, 3, 4, 5, 6, 7, 8, 9]  // Columnas 2 a 9
};

// Zona donde pueden aparecer obstáculos (área central del tablero, excluyendo bordes)
const OBSTACLE_ZONE = {
  rows: [2, 3, 4, 5, 6, 7, 8, 9], // Filas 2 a 9
  cols: [2, 3, 4, 5, 6, 7, 8, 9]  // Columnas 2 a 9 (64 casillas centrales)
};

// Configuración para la generación del tablero
const CONFIG = {
  MIN_TREES: 15,           // Mínimo de árboles a generar
  MAX_TREES: 25,           // Máximo de árboles a generar
  MIN_MOUNTAINS: 4,        // Mínimo de montañas a generar
  MAX_MOUNTAINS: 10,       // Máximo de montañas a generar
  TREE_FORMATIONS: [2, 4], // Rango de formaciones de árboles (2 a 4 grupos)
  MOUNTAIN_FORMATIONS: [1, 2] // Rango de formaciones de montañas (1 a 2 grupos)
};

// Función para crear una matriz 12x12 vacía que represente el tablero
function createEmptyBoard() {
  // Crea un array de 12 elementos, cada uno es un array de 12 strings vacíos
  return Array.from({ length: 12 }, () => Array(12).fill(""));
}

// Función para obtener posiciones vacías aleatorias dentro de una zona
function getRandomEmptyPositions(zone, count, occupied) {
  const available = []; // Array para almacenar posiciones disponibles
  
  // Itera sobre todas las casillas de la zona especificada
  for (const row of zone.rows) {
    for (const col of zone.cols) {
      // Crea una clave única para esta posición
      const posKey = `${row},${col}`;
      // Si la posición no está ocupada, la agrega a disponibles
      if (!occupied.has(posKey)) {
        available.push({ row, col });
      }
    }
  }
  
  // Algoritmo para mezclar aleatoriamente las posiciones disponibles
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [available[i], available[j]] = [available[j], available[i]];
  }
  
  // Devuelve las primeras 'count' posiciones
  return available.slice(0, Math.min(count, available.length));
}

// Función para crear lista de piezas con probabilidad de reinas extra
function createPieceList(color, hasExtraQueen) {
  const prefix = color === 'white' ? 'w-' : 'b-'; // Prefijo según color
  
  // Lista base de piezas (8 peones, 2 torres, 2 caballos, 2 alfiles, 1 reina)
  const basePieces = [
    `${prefix}pawn`, `${prefix}pawn`, `${prefix}pawn`, `${prefix}pawn`,
    `${prefix}pawn`, `${prefix}pawn`, `${prefix}pawn`, `${prefix}pawn`,
    `${prefix}rook`, `${prefix}rook`,
    `${prefix}knight`, `${prefix}knight`,
    `${prefix}bishop`, `${prefix}bishop`,
    `${prefix}queen`  // Solo 1 reina base
  ];
  
  // Añadir reinas extra con probabilidad (0-3 reinas adicionales)
  if (hasExtraQueen) {
    const extraQueens = Math.floor(Math.random() * 3) + 1; // 1 a 3 reinas extra
    for (let i = 0; i < extraQueens; i++) {
      basePieces.push(`${prefix}queen`);
    }
  }
  
  return basePieces;
}

// Función para verificar si se puede colocar una formación (grupo de obstáculos)
function canPlaceFormation(startRow, startCol, rows, cols, occupied) {
  // Verifica cada casilla de la formación
  for (let r = startRow; r < startRow + rows; r++) {
    for (let c = startCol; c < startCol + cols; c++) {
      const posKey = `${r},${c}`;
      // Si la casilla está fuera de la zona de obstáculos o ya está ocupada, no se puede colocar
      if (r < 2 || r > 9 || c < 2 || c > 9 || occupied.has(posKey)) {
        return false;
      }
    }
  }
  return true; // Todas las casillas están disponibles
}

// Función para crear formaciones de obstáculos (grupos de árboles o montañas)
function createFormations(occupied, type) {
  const formations = []; // Array para almacenar las formaciones creadas
  const usedPositions = new Set([...occupied]); // Copia de posiciones ocupadas
  
  // Decide cuántas formaciones crear según el tipo
  const numFormations = type === 'trees' ? 
    // Para árboles: entre 2 y 4 formaciones
    Math.floor(Math.random() * (CONFIG.TREE_FORMATIONS[1] - CONFIG.TREE_FORMATIONS[0] + 1)) + CONFIG.TREE_FORMATIONS[0] :
    // Para montañas: entre 1 y 2 formaciones
    Math.floor(Math.random() * (CONFIG.MOUNTAIN_FORMATIONS[1] - CONFIG.MOUNTAIN_FORMATIONS[0] + 1)) + CONFIG.MOUNTAIN_FORMATIONS[0];
  
  // Crea cada formación
  for (let f = 0; f < numFormations; f++) {
    let rows, cols; // Dimensiones de la formación
    
    // Determina el tamaño según el tipo de obstáculo
    if (type === 'trees') {
      const sizeType = Math.random();
      if (sizeType < 0.4) { rows = 2; cols = 2; }       // 40%: 2x2
      else if (sizeType < 0.7) { rows = 3; cols = 2; } // 30%: 3x2
      else if (sizeType < 0.9) { rows = 2; cols = 3; } // 20%: 2x3
      else { rows = 3; cols = 3; }                     // 10%: 3x3
    } else { // Montañas
      if (Math.random() < 0.4) {
        // 40%: formaciones lineales (1x3 o 3x1)
        rows = Math.random() < 0.5 ? 1 : 3;
        cols = rows === 1 ? 3 : 1;
      } else {
        // 60%: formaciones cuadradas (2x2 o 3x3)
        rows = cols = Math.random() < 0.7 ? 2 : 3;
      }
    }
    
    let formationPlaced = false; // Bandera para saber si se pudo colocar
    let attempts = 0;
    const maxAttempts = 50; // Límite de intentos para evitar bucle infinito
    
    // Intenta colocar la formación hasta 50 veces
    while (!formationPlaced && attempts < maxAttempts) {
      attempts++;
      
      // Calcula la posición máxima de inicio para que la formación no se salga del tablero
      const maxStartRow = 9 - (rows - 1);
      const maxStartCol = 9 - (cols - 1);
      
      // Verifica que haya espacio suficiente
      if (maxStartRow < 2 || maxStartCol < 2) continue;
      
      // Posición aleatoria dentro de los límites
      const startRow = Math.floor(Math.random() * (maxStartRow - 2 + 1)) + 2;
      const startCol = Math.floor(Math.random() * (maxStartCol - 2 + 1)) + 2;
      
      // Verifica si se puede colocar la formación en esta posición
      if (canPlaceFormation(startRow, startCol, rows, cols, usedPositions)) {
        const formationTiles = []; // Casillas que ocupa esta formación
        
        // Marca todas las casillas de la formación como ocupadas
        for (let r = startRow; r < startRow + rows; r++) {
          for (let c = startCol; c < startCol + cols; c++) {
            formationTiles.push({ row: r, col: c });
            usedPositions.add(`${r},${c}`);
          }
        }
        
        // Guarda la información de la formación
        formations.push({
          tiles: formationTiles,
          rows: rows,
          cols: cols,
          startRow: startRow,
          startCol: startCol,
          type: type
        });
        
        formationPlaced = true; // Éxito
      }
    }
  }
  
  // Añade obstáculos individuales además de las formaciones
  const extraCount = type === 'trees' ? 
    Math.floor(Math.random() * 8) + 3 : // 3-10 árboles individuales
    Math.floor(Math.random() * 3);      // 0-2 montañas individuales
  
  // Obtiene posiciones aleatorias para obstáculos individuales
  const extraPositions = getRandomEmptyPositions(OBSTACLE_ZONE, extraCount, usedPositions);
  // Marca estas posiciones como ocupadas
  extraPositions.forEach(pos => usedPositions.add(`${pos.row},${pos.col}`));
  
  // Retorna todas las casillas con obstáculos de este tipo
  return {
    tiles: [...formations.flatMap(f => f.tiles), ...extraPositions], // Todas las casillas
    formations: formations // Información de las formaciones (para depuración)
  };
}

// Función principal para generar una posición aleatoria del tablero
function generateRandomPosition() {
  const board = createEmptyBoard(); // Tablero vacío
  const occupied = new Set(); // Conjunto de posiciones ocupadas
  
  // Decidir aleatoriamente si cada equipo tendrá reinas extra
  const blackHasExtraQueen = Math.random() < 0.05; // 5% probabilidad
  const whiteHasExtraQueen = Math.random() < 0.05; // 5% probabilidad
  
  // Crear listas de piezas para cada equipo
  const blackPieces = createPieceList('black', blackHasExtraQueen);
  const whitePieces = createPieceList('white', whiteHasExtraQueen);
  
  // 1. COLOCAR REYES (primero para asegurar su posición)
  const blackKingPositions = getRandomEmptyPositions(BLACK_ZONE, 1, occupied);
  if (blackKingPositions.length > 0) {
    const { row, col } = blackKingPositions[0];
    board[row][col] = "b-king";
    occupied.add(`${row},${col}`);
  }
  
  const whiteKingPositions = getRandomEmptyPositions(WHITE_ZONE, 1, occupied);
  if (whiteKingPositions.length > 0) {
    const { row, col } = whiteKingPositions[0];
    board[row][col] = "w-king";
    occupied.add(`${row},${col}`);
  }
  
  // 2. CREAR BOSQUES (ÁRBOLES) - generando más árboles
  const forests = createFormations(occupied, 'trees');
  forests.tiles.forEach(({ row, col }) => {
    board[row][col] = "obs-trees"; // "obs-" indica obstáculo
    occupied.add(`${row},${col}`);
  });
  
  // 3. CREAR MONTAÑAS - generando menos montañas
  const mountains = createFormations(occupied, 'mountain');
  mountains.tiles.forEach(({ row, col }) => {
    board[row][col] = "obs-mountain";
    occupied.add(`${row},${col}`);
  });
  
  // 4. COLOCAR PIEZAS ADICIONALES (además de los reyes)
  const blackExtraCount = Math.floor(Math.random() * 8) + 1; // 1-8 piezas extra
  const whiteExtraCount = Math.floor(Math.random() * 8) + 1; // 1-8 piezas extra
  
  const blackExtraPositions = getRandomEmptyPositions(BLACK_ZONE, blackExtraCount, occupied);
  blackExtraPositions.forEach(({ row, col }) => {
    // Selecciona una pieza aleatoria de la lista negra
    const randomPiece = blackPieces[Math.floor(Math.random() * blackPieces.length)];
    board[row][col] = randomPiece;
    occupied.add(`${row},${col}`);
  });
  
  const whiteExtraPositions = getRandomEmptyPositions(WHITE_ZONE, whiteExtraCount, occupied);
  whiteExtraPositions.forEach(({ row, col }) => {
    const randomPiece = whitePieces[Math.floor(Math.random() * whitePieces.length)];
    board[row][col] = randomPiece;
    occupied.add(`${row},${col}`);
  });
  
  // 5. VERIFICAR CAMINOS TRANSITABLES
  // Asegura que haya rutas disponibles para que las piezas puedan moverse
  ensurePassablePaths(board);
  
  // 6. ESTADÍSTICAS (para depuración)
  let stats = { black: 0, white: 0, trees: 0, mountains: 0 };
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 12; col++) {
      const cell = board[row][col];
      if (cell.startsWith('b-')) stats.black++;
      if (cell.startsWith('w-')) stats.white++;
      if (cell === "obs-trees") stats.trees++;
      if (cell === "obs-mountain") stats.mountains++;
    }
  }
  
  // Imprimir estadísticas en consola
  console.log(`🌳 BOSQUES: ${stats.trees} árboles | 🏔️ MONTAÑAS: ${stats.mountains}`);
  console.log(`⚫ NEGRAS: ${stats.black} piezas | ⚪ BLANCAS: ${stats.white} piezas`);
  console.log(`📊 Obstáculos: ${stats.trees + stats.mountains}/64 casillas`);
  
  return board; // Retorna la matriz del tablero generada
}

// Función mejorada para asegurar caminos transitables en el tablero
function ensurePassablePaths(board) {
  // Verificar que haya al menos un camino de 2 casillas de ancho horizontalmente
  let hasHorizontalPath = false;
  for (let col = 3; col <= 8; col++) {
    let freeCount = 0;
    // Cuenta casillas libres en esta columna (filas 2 a 9)
    for (let row = 2; row <= 9; row++) {
      if (!board[row][col].startsWith('obs-')) freeCount++;
    }
    // Si hay al menos 6 casillas libres (de 8), hay camino horizontal
    if (freeCount >= 6) {
      hasHorizontalPath = true;
      break;
    }
  }
  
  // Verificar que haya al menos un camino de 2 casillas de ancho verticalmente
  let hasVerticalPath = false;
  for (let row = 3; row <= 8; row++) {
    let freeCount = 0;
    // Cuenta casillas libres en esta fila (columnas 2 a 9)
    for (let col = 2; col <= 9; col++) {
      if (!board[row][col].startsWith('obs-')) freeCount++;
    }
    if (freeCount >= 6) {
      hasVerticalPath = true;
      break;
    }
  }
  
  // Si no hay caminos adecuados, liberar obstáculos en el centro
  if (!hasHorizontalPath || !hasVerticalPath) {
    console.log("Liberando pasos en el centro del mapa para asegurar transitabilidad...");
    
    // Crear un corredor central más amplio (área 4x4 en el centro)
    const centerRows = [4, 5, 6, 7];
    const centerCols = [4, 5, 6, 7];
    
    let clearedCount = 0;
    // Limpiar obstáculos en el área central
    for (let row of centerRows) {
      for (let col of centerCols) {
        if (board[row][col].startsWith('obs-')) {
          board[row][col] = ""; // Vaciar la casilla
          clearedCount++;
        }
      }
    }
    
    // Si aún no hay suficiente espacio, liberar más casillas
    if (clearedCount < 4) {
      // Limpiar un corredor horizontal más amplio
      for (let row = 5; row <= 6; row++) {
        for (let col = 3; col <= 8; col++) {
          if (board[row][col].startsWith('obs-')) {
            board[row][col] = "";
          }
        }
      }
    }
  }
}

// Función para crear el tablero visual en el DOM con obstáculos intransitables
function createChessBoard() {
  // Genera la matriz lógica del tablero
  const chessBoard = generateRandomPosition();
  
  // Verifica que el elemento contenedor exista
  if (!board) {
    console.error("No se encontró el elemento #chess-board");
    return;
  }
  
  // Limpia el tablero anterior
  board.innerHTML = "";
  
  // Crea las 144 casillas (12x12)
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 12; col++) {
      // Crea elemento div para la casilla
      const square = document.createElement("div");
      square.className = `square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
      square.dataset.row = row;
      square.dataset.col = col;
      
      // AÑADIR atributo para identificar obstáculos (inicialmente falso)
      square.dataset.obstacle = "false";

      const cellContent = chessBoard[row][col]; // Contenido de esta casilla
      
      // Si hay una pieza en esta casilla
      if (cellContent && (cellContent.startsWith('w-') || cellContent.startsWith('b-'))) {
        const pieceContainer = document.createElement("div");
        pieceContainer.className = `piece ${cellContent.startsWith('w-') ? 'white' : 'black'}`;
        pieceContainer.dataset.id = `${cellContent}_${row}_${col}`;

        // Crea imagen de la pieza
        const img = document.createElement("img");
        img.src = pieceImages[cellContent];
        img.alt = cellContent;
        img.draggable = false; // Evita comportamiento de arrastrar por defecto

        // Crea barra de vida (inicialmente oculta)
        const hpBar = document.createElement("div");
        hpBar.className = "hp-bar";
        hpBar.style.display = "none";
        hpBar.innerHTML = '<div class="hp-fill" style="width:100%"></div>';

        // Ensambla la pieza
        pieceContainer.append(img, hpBar);
        square.appendChild(pieceContainer);
      }
      // Si hay un obstáculo en esta casilla
      else if (cellContent && cellContent.startsWith('obs-')) {
        const obstacleType = cellContent.replace('obs-', ''); // Extrae tipo (trees/mountain)
        const obstacleContainer = document.createElement("div");
        obstacleContainer.className = "obstacle";
        obstacleContainer.dataset.type = obstacleType;
        obstacleContainer.dataset.obstacle = "true"; // Marcar como obstáculo
        
        // AÑADIR atributos a la casilla para identificar el obstáculo
        square.dataset.obstacle = "true";
        square.dataset.obstacleType = obstacleType;
        
        // Crea imagen del obstáculo
        const img = document.createElement("img");
        img.src = obstacleImages[obstacleType];
        img.alt = obstacleType;
        img.draggable = false;
        
        obstacleContainer.appendChild(img);
        square.appendChild(obstacleContainer);
        
        // AÑADIR clase especial para estilizar casillas con obstáculos
        square.classList.add("has-obstacle");
      }

      board.appendChild(square); // Agrega la casilla al tablero
    }
  }
  
  // Exportar función para verificar si hay obstáculo en una posición específica
  window.hasObstacleAt = function(row, col) {
    const square = board.querySelector(`.square[data-row="${row}"][data-col="${col}"]`);
    return square && square.dataset.obstacle === "true";
  };
  
  // Exportar función para obtener tipo de obstáculo en una posición
  window.getObstacleTypeAt = function(row, col) {
    const square = board.querySelector(`.square[data-row="${row}"][data-col="${col}"]`);
    return square ? square.dataset.obstacleType : null;
  };
  
  console.log("Tablero creado con obstáculos intransitables");
}

// Ejecutar cuando el DOM esté listo
if (document.readyState === 'loading') {
  // Si el DOM aún no está cargado, esperar al evento
  document.addEventListener('DOMContentLoaded', createChessBoard);
} else {
  // Si el DOM ya está cargado, ejecutar inmediatamente
  createChessBoard();
}