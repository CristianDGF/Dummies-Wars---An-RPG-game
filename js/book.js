// Función de Inmediata Autoejecutada - Aísla el código para evitar contaminar todo lo demás
(function() {
  'use strict'; // Modo estricto para detectar errores comunes y mejorar seguridad
  
  console.log("book.js cargado"); // Mensaje de depuración para confirmar carga
  
  // Array de imágenes del libro/menú de doom (instrucciones del juego)
  const doomImages = [
    "../img/book/move_pawn.png",    // 0: Movimiento peón
    "../img/book/atk_pawn.png",     // 1: Ataque peón
    "../img/book/move_rook.png",    // 2: Movimiento torre
    "../img/book/atk_rook.png",     // 3: Ataque torre
    "../img/book/move_knight.png",  // 4: Movimiento caballo
    "../img/book/atk_knight.png",   // 5: Ataque caballo
    "../img/book/move_queen.png",   // 6: Movimiento reina
    "../img/book/atk_queen.png",    // 7: Ataque reina
    "../img/book/move_king.png",    // 8: Movimiento rey
    "../img/book/atk_king.png",     // 9: Ataque rey
    "../img/book/move_bishop.png",  // 10: Movimiento alfil
    "../img/book/atk_bishop.png",   // 11: Ataque alfil
    "../img/book/healing_bishop.png" // 12: Curación alfil
  ];

  // Estadísticas por defecto SOLO para book.js (menú de instrucciones)
  // NO interfieren con stats_pz.js (sistema real del juego)
  const bookDefaults = {
    // Piezas blancas
    "w-pawn": { hp: 85, attack: 20, defense: 50, accuracy: 90 },
    "w-rook": { hp: 190, attack: 25, defense: 150, accuracy: 95 },
    "w-knight": { hp: 120, attack: 22, defense: 115, accuracy: 85 },
    "w-queen": { hp: 180, attack: 40, defense: 100, accuracy: 90 },
    "w-king": { hp: 200, attack: 25, defense: 55, accuracy: 100 },
    "w-bishop": { hp: 100, attack: 12, defense: 100, accuracy: 80, healPower: 25 },
    
    // Piezas negras (mismas estadísticas que las blancas)
    "b-pawn": { hp: 85, attack: 20, defense: 50, accuracy: 90 },
    "b-rook": { hp: 190, attack: 25, defense: 150, accuracy: 95 },
    "b-knight": { hp: 120, attack: 22, defense: 115, accuracy: 85 },
    "b-queen": { hp: 180, attack: 40, defense: 100, accuracy: 90 },
    "b-king": { hp: 200, attack: 25, defense: 55, accuracy: 100 },
    "b-bishop": { hp: 100, attack: 12, defense: 100, accuracy: 80, healPower: 25 }
  };

  // Función PRIVADA para obtener estadísticas (solo visible dentro de este IIFE)
  function getBookStats(pieceKey) {
    // Intento 1: Usar la función real del juego si existe
    if (typeof window.getPieceData === 'function') {
      try {
        const data = window.getPieceData(pieceKey);
        if (data && typeof data === 'object') {
          // Extrae y formatea los datos reales del juego
          return {
            hp: data.hp || 0,
            attack: data.attack || 0,
            defense: data.defense || 0,
            accuracy: Math.round((data.accuracy || 0) * 100), // Convierte a porcentaje
            healPower: data.healPower || 0
          };
        }
      } catch(e) {
        // Si falla, usa los valores por defecto del libro
        console.log("book.js: No se pudo obtener datos reales, usando defaults");
      }
    }
    
    // Intento 2: Usar los valores por defecto del libro
    return bookDefaults[pieceKey] || { 
      hp: 0, attack: 0, defense: 0, accuracy: 0, healPower: 0 
    };
  }

  // Array de textos del libro - GENERADOS DINÁMICAMENTE usando una IIFE
  const doomTexts = (function() {
    const texts = []; // Array que contendrá todos los textos
    
    // PEÓN
    const pawnStats = getBookStats("w-pawn");
    texts[0] = `ÁREA DE MOVIMIENTO - PEÓN\n\nESTADÍSTICAS:\nVida: ${pawnStats.hp}\nAtaque: ${pawnStats.attack}\nDefensa: ${pawnStats.defense}\nPrecisión: ${pawnStats.accuracy}%`;
    texts[1] = `ÁREA DE ATAQUE - PEÓN\n\nESTADÍSTICAS:\nVida: ${pawnStats.hp}\nAtaque: ${pawnStats.attack}\nDefensa: ${pawnStats.defense}\nPrecisión: ${pawnStats.accuracy}%`;
    
    // TORRE
    const rookStats = getBookStats("w-rook");
    texts[2] = `ÁREA DE MOVIMIENTO - TORRE\n\nESTADÍSTICAS:\nVida: ${rookStats.hp}\nAtaque: ${rookStats.attack}\nDefensa: ${rookStats.defense}\nPrecisión: ${rookStats.accuracy}%`;
    texts[3] = `ÁREA DE ATAQUE - TORRE\n\nESTADÍSTICAS:\nVida: ${rookStats.hp}\nAtaque: ${rookStats.attack}\nDefensa: ${rookStats.defense}\nPrecisión: ${rookStats.accuracy}%`;
    
    // CABALLO
    const knightStats = getBookStats("w-knight");
    texts[4] = `ÁREA DE MOVIMIENTO - CABALLO\n\nESTADÍSTICAS:\nVida: ${knightStats.hp}\nAtaque: ${knightStats.attack}\nDefensa: ${knightStats.defense}\nPrecisión: ${knightStats.accuracy}%`;
    texts[5] = `ÁREA DE ATAQUE - CABALLO\n\nESTADÍSTICAS:\nVida: ${knightStats.hp}\nAtaque: ${knightStats.attack}\nDefensa: ${knightStats.defense}\nPrecisión: ${knightStats.accuracy}%`;
    
    // REINA
    const queenStats = getBookStats("w-queen");
    texts[6] = `ÁREA DE MOVIMIENTO - REINA\n\nESTADÍSTICAS:\nVida: ${queenStats.hp}\nAtaque: ${queenStats.attack}\nDefensa: ${queenStats.defense}\nPrecisión: ${queenStats.accuracy}%`;
    texts[7] = `ÁREA DE ATAQUE - REINA\n\nESTADÍSTICAS:\nVida: ${queenStats.hp}\nAtaque: ${queenStats.attack}\nDefensa: ${queenStats.defense}\nPrecisión: ${queenStats.accuracy}%`;
    
    // REY
    const kingStats = getBookStats("w-king");
    texts[8] = `ÁREA DE MOVIMIENTO - REY\n\nESTADÍSTICAS:\nVida: ${kingStats.hp}\nAtaque: ${kingStats.attack}\nDefensa: ${kingStats.defense}\nPrecisión: ${kingStats.accuracy}%`;
    texts[9] = `ÁREA DE ATAQUE - REY\n\nESTADÍSTICAS:\nVida: ${kingStats.hp}\nAtaque: ${kingStats.attack}\nDefensa: ${kingStats.defense}\nPrecisión: ${kingStats.accuracy}%`;
    
    // ALFIL
    const bishopStats = getBookStats("w-bishop");
    texts[10] = `ÁREA DE MOVIMIENTO - ALFIL\n\nESTADÍSTICAS:\nVida: ${bishopStats.hp}\nAtaque: ${bishopStats.attack}\nDefensa: ${bishopStats.defense}\nPrecisión: ${bishopStats.accuracy}%\nCuración: ${bishopStats.healPower}`;
    texts[11] = `ÁREA DE ATAQUE - ALFIL\n\nESTADÍSTICAS:\nVida: ${bishopStats.hp}\nAtaque: ${bishopStats.attack}\nDefensa: ${bishopStats.defense}\nPrecisión: ${bishopStats.accuracy}%\nCuración: ${bishopStats.healPower}`;
    texts[12] = `ÁREA DE CURACIÓN - ALFIL\n\nESTADÍSTICAS:\nVida: ${bishopStats.hp}\nAtaque: ${bishopStats.attack}\nDefensa: ${bishopStats.defense}\nPrecisión: ${bishopStats.accuracy}%\nCuración: ${bishopStats.healPower}`;
    
    return texts; // Devuelve el array completo de textos
  })(); // IIFE se ejecuta inmediatamente

  // Variable privada para seguir la página/imagen actual
  let doomIndex = 0;

  // Función para actualizar el panel Doom (imagen y texto)
  function updateDoomPanel() {
    // Obtiene referencias a los elementos del DOM
    const doomImg = document.getElementById("doom-img");
    const doomTxt = document.getElementById("doom-text-box");
    
    // Verifica que los elementos existan
    if (!doomImg || !doomTxt) {
      console.error("book.js: Elementos del panel Doom no encontrados");
      return;
    }
    
    try {
      // Actualiza la imagen y el texto según el índice actual
      doomImg.src = doomImages[doomIndex];
      doomTxt.innerText = doomTexts[doomIndex];
      // NOTA: Se ha eliminado el indicador de página (ej: "1/13") aquí
    } catch(error) {
      console.error("book.js: Error actualizando panel:", error);
    }
  }

  // Función para navegar entre páginas del libro
  function navigateDoom(direction) {
    if (direction === 'next') {
      // Avanza al siguiente índice, vuelve al inicio si llega al final
      doomIndex = (doomIndex + 1) % doomImages.length;
    } else if (direction === 'prev') {
      // Retrocede al índice anterior, va al final si está en el inicio
      doomIndex = (doomIndex - 1 + doomImages.length) % doomImages.length;
    }
    updateDoomPanel(); // Actualiza la vista con la nueva página
  }

  // Inicialización cuando el DOM esté completamente cargado
  document.addEventListener("DOMContentLoaded", () => {
    console.log("book.js: Inicializando panel Doom");
    
    // Obtiene referencias a los botones de navegación
    const doomPrev = document.getElementById("doom-prev");
    const doomNext = document.getElementById("doom-next");
    
    // Verifica que los botones existan
    if (!doomPrev || !doomNext) {
      console.warn("book.js: Botones del panel Doom no encontrados");
      return;
    }
    
    // Configura eventos de clic para los botones
    doomPrev.addEventListener("click", () => navigateDoom('prev'));
    doomNext.addEventListener("click", () => navigateDoom('next'));
    
    // Añade navegación con teclado (OPCIONAL)
    document.addEventListener("keydown", (e) => {
      if (e.key === 'ArrowLeft') {
        navigateDoom('prev'); // Flecha izquierda = página anterior
      } else if (e.key === 'ArrowRight') {
        navigateDoom('next'); // Flecha derecha = página siguiente
      }
    });
    
    // Actualiza el panel con la primera página
    updateDoomPanel();
    
    // Verificación de compatibilidad con funciones del juego
    if (typeof window.getStats !== 'undefined' && typeof window.getStats === 'function') {
      console.log("book.js: getStats del juego está disponible (no la sobreescribimos)");
    }
    
    if (typeof window.getPieceData !== 'undefined') {
      console.log("book.js: getPieceData está disponible");
    }
  });

  // API pública limitada (expuesta al objeto window solo si es necesario)
  window.bookAPI = {
    // Obtiene la página actual (índice + 1 porque empieza en 0)
    getCurrentPage: () => doomIndex + 1,
    
    // Obtiene el total de páginas
    getTotalPages: () => doomImages.length,
    
    // Va a una página específica
    goToPage: (page) => {
      if (page >= 1 && page <= doomImages.length) {
        doomIndex = page - 1; // Convierte a índice base 0
        updateDoomPanel();
        return true; // Éxito
      }
      return false; // Página inválida
    },
    
    // Función de DEBUG para verificar que no hemos roto funciones
    checkGameFunctions: () => {
      return {
        getStatsExists: typeof window.getStats === 'function',
        getPieceDataExists: typeof window.getPieceData === 'function',
        initPieceStatsExists: typeof window.initPieceStats === 'function'
      };
    }
  };
})(); // Fin de la Función de Inmediata Autoejecutada