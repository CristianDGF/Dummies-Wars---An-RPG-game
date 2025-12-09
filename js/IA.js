// SISTEMA DE INTELIGENCIA ARTIFICIAL PARA AJEDREZ RPG - VERSIÓN CORREGIDA
// IA QUE RESPETA EL CONTROL DEL JUGADOR - SIN ACTIVACIÓN AUTOMÁTICA
(function() {
  'use strict'; // Modo estricto para mejores prácticas y detección de errores
  
  console.log('🤖 IA para Ajedrez RPG cargando...');
  
  // VARIABLES DE ESTADO DE LA IA
  let iaActiva = false; // Indica si la IA está activa (solo para efectos visuales)
  let turnoIaEnProgreso = false; // Indica si la IA está ejecutando su turno
  let iaBloqueada = false; // Sistema anti-bucle: previene ejecuciones múltiples simultáneas
  let timeoutSeguridad = null; // Timeout para prevenir loops infinitos (30 segundos máximo)
  
  // SISTEMA DE EVALUACIÓN DE PIEZAS
  // Valores basados en ajedrez tradicional ajustados para mecánicas RPG
  // Estos valores determinan qué piezas priorizar para ataque/protección
  const valoresPieza = {
    'pawn': 100,    // Peón: valor más bajo (infantería básica)
    'knight': 320,  // Caballo: movilidad táctil (caballería)
    'bishop': 330,  // Alfil: similar al caballo pero con curación (mago/clerigo)
    'rook': 500,    // Torre: valor intermedio (tanque/guerrero)
    'queen': 900,   // Reina: valor alto (líder/hechicero poderoso)
    'king': 10000   // Rey: valor muy alto (pieza más importante, objetivo principal)
  };
  
  // CREACIÓN DEL OBJETO IA GLOBAL
  // Todas las funciones de la IA están dentro de este objeto para organización
  window.ia = {
    // ============================================
    // MÉTODO PRINCIPAL - INICIA EL TURNO DE LA IA
    // ============================================
    // Esta función solo es llamada por move.js cuando el turno cambia a negras
    jugarTurnoIA: function() {
      console.log('🤖 IA: Iniciando turno de las negras...');
      
      // VERIFICACIÓN CRÍTICA: Prevenir múltiples ejecuciones simultáneas
      if (turnoIaEnProgreso || iaBloqueada) {
        console.warn('⚠️ La IA ya está en ejecución. Ignorando comando.');
        return;
      }
      
      // VERIFICACIÓN DE ESTADO: Asegurar que es realmente turno de la IA
      // CORRECCIÓN: No forzar turno negro - respetar el estado del juego
      if (window.turn !== 'b') {
        console.error('❌ ERROR CRÍTICO: La IA intentó activarse fuera de su turno.');
        console.error(`   Turno actual: ${window.turn}, requerido: b`);
        return; // No forzar, simplemente salir
      }
      
      // ACTIVAR ESTADOS DE LA IA
      iaActiva = true;
      turnoIaEnProgreso = true;
      iaBloqueada = true; // Bloquear para evitar ejecuciones múltiples
      
      // NOTIFICAR INICIO DE TURNO IA (para efectos visuales)
      if (window.iniciarTurnoIA) {
        window.iniciarTurnoIA();
      }
      
      // CONFIGURAR TIMEOUT DE SEGURIDAD (30 segundos máximo)
      // Previene que la IA se quede atascada en un loop infinito
      timeoutSeguridad = setTimeout(() => {
        if (turnoIaEnProgreso) {
          console.error('⚠️ TIMEOUT DE SEGURIDAD: La IA llevaba demasiado tiempo ejecutándose');
          this.terminarTurno();
          this.resetIA(); // Reinicio de emergencia
        }
      }, 30000);
      
      // PEQUEÑA PAUSA PARA QUE EL USUARIO VEA EL CAMBIO (800ms)
      // Mejora la experiencia visual dando tiempo al jugador
      setTimeout(() => {
        this.ejecutarTurnoCompleto();
      }, 800);
    },
    
    // ================================================
    // EJECUTAR TURNO COMPLETO - COORDINA TODAS LAS ACCIONES
    // ================================================
    ejecutarTurnoCompleto: function() {
      console.log('🤖 IA: Ejecutando turno completo...');
      
      // VERIFICAR SI EL JUEGO YA TERMINÓ ANTES DE ACTUAR
      if (this.juegoTerminado()) {
        console.log('🤖 IA: Juego terminado, deteniendo acciones');
        this.terminarTurno();
        return;
      }
      
      // OBTENER TODAS LAS PIEZAS NEGRAS SIN ACTUAR
      const piezasNegras = this.obtenerPiezasNegrasSinActuar();
      
      // VERIFICAR SI HAY PIEZAS DISPONIBLES
      if (piezasNegras.length === 0) {
        console.log('🤖 IA: No hay piezas negras para actuar');
        this.terminarTurno();
        return;
      }
      
      // EJECUTAR ACCIONES PARA CADA PIEZA (RECURSIVO)
      this.ejecutarAccionesPorPieza(piezasNegras, 0);
    },
    
    // ================================================
    // PROCESAR PIEZAS RECURSIVAMENTE - UNA POR UNA
    // ================================================
    ejecutarAccionesPorPieza: function(piezas, indice) {
      // CASO BASE: TODAS LAS PIEZAS PROCESADAS
      if (indice >= piezas.length) {
        console.log('🤖 IA: Todas las piezas han actuado');
        this.terminarTurno();
        return;
      }
      
      // OBTENER PIEZA ACTUAL
      const pieza = piezas[indice];
      console.log(`🤖 IA: Procesando pieza ${indice + 1}/${piezas.length}: ${pieza.tipo}`);
      
      // PAUSA ENTRE ACCIONES DE DIFERENTES PIEZAS (1200ms)
      // Permite que el jugador siga visualmente las acciones
      setTimeout(() => {
        this.ejecutarMejorAccionParaPieza(pieza, () => {
          // CALLBACK: Continuar con la siguiente pieza
          this.ejecutarAccionesPorPieza(piezas, indice + 1);
        });
      }, 1200);
    },
    
    // ================================================
    // ANÁLISIS DE MEJOR ACCIÓN PARA UNA PIEZA
    // ================================================
    // Prioridades: Ataque > Curación > Movimiento ofensivo > Movimiento defensivo
    ejecutarMejorAccionParaPieza: function(pieza, callback) {
      console.log(`🤖 IA: Analizando acciones para ${pieza.tipo} en (${pieza.row}, ${pieza.col})`);
      
      // VERIFICAR SI EL JUEGO TERMINÓ DURANTE EL ANÁLISIS
      if (this.juegoTerminado()) {
        console.log('🤖 IA: Juego terminado durante análisis');
        this.terminarTurno();
        return;
      }
      
      // 1. PRIORIDAD ALTA: ATAQUE DESDE POSICIÓN ACTUAL
      // La acción más valiosa - eliminar enemigos sin moverse
      const ataquesActuales = this.obtenerAtaquesDesdePosicion(pieza);
      if (ataquesActuales.length > 0) {
        console.log(`🎯 IA: ${pieza.tipo} puede atacar desde su posición actual`);
        this.ejecutarAtaque(pieza, ataquesActuales[0], callback);
        return;
      }
      
      // 2. PRIORIDAD MEDIA-ALTA: CURACIÓN DESDE POSICIÓN ACTUAL (SOLO ALFILES)
      // Los alfiles tienen habilidad de curación - importante para mantener aliados
      if (pieza.baseTipo === 'bishop') {
        const curacionesActuales = this.obtenerCuracionesDesdePosicion(pieza);
        if (curacionesActuales.length > 0) {
          console.log(`💚 IA: ${pieza.tipo} puede curar desde su posición actual`);
          this.ejecutarCuracion(pieza, curacionesActuales[0], callback);
          return;
        }
      }
      
      // 3. PRIORIDAD MEDIA: MOVIMIENTO QUE PERMITA ATAQUE
      // Moverse estratégicamente para posicionarse para un ataque
      const movimientoConAtaque = this.buscarMovimientoConAtaque(pieza);
      if (movimientoConAtaque) {
        console.log(`♟️ IA: ${pieza.tipo} se moverá para atacar`);
        this.ejecutarMovimientoConAtaque(pieza, movimientoConAtaque, callback);
        return;
      }
      
      // 4. PRIORIDAD MEDIA-BAJA: MOVIMIENTO QUE PERMITA CURACIÓN (SOLO ALFILES)
      // Moverse para posicionarse para curar aliados
      if (pieza.baseTipo === 'bishop') {
        const movimientoConCuracion = this.buscarMovimientoConCuracion(pieza);
        if (movimientoConCuracion) {
          console.log(`♟️💚 IA: ${pieza.tipo} se moverá para curar`);
          this.ejecutarMovimientoConCuracion(pieza, movimientoConCuracion, callback);
          return;
        }
      }
      
      // 5. PRIORIDAD BAJA: MOVIMIENTO SIMPLE HACIA ENEMIGO O CENTRO
      // Cuando no hay acciones ofensivas disponibles
      const movimientoSimple = this.obtenerMejorMovimientoSimple(pieza);
      if (movimientoSimple) {
        console.log(`♟️ IA: ${pieza.tipo} se moverá a (${movimientoSimple.row}, ${movimientoSimple.col})`);
        this.ejecutarMovimientoSimple(pieza, movimientoSimple, callback);
        return;
      }
      
      // 6. ÚLTIMA OPCIÓN: PIEZA BLOQUEADA
      // Si no puede hacer nada, marcar como actuada y continuar
      console.log(`🚫 IA: ${pieza.tipo} no puede realizar ninguna acción (bloqueada)`);
      this.marcarPiezaComoActuada(pieza);
      callback(); // Continuar con la siguiente pieza
    },
    
    // ================================================
    // FUNCIONES DE BÚSQUEDA Y ANÁLISIS
    // ================================================
    
    // OBTENER PIEZAS NEGRAS SIN ACTUAR
    // Escanea todo el tablero buscando piezas negras que aún pueden actuar
    obtenerPiezasNegrasSinActuar: function() {
      const piezas = [];
      
      try {
        // OBTENER TODAS LAS CASILLAS DEL TABLERO
        const casillas = document.querySelectorAll('.square');
        
        // RECORRER CADA CASILLA
        for (const casilla of casillas) {
          // BUSCAR PIEZA EN LA CASILLA (excluir obstáculos)
          const pieza = casilla.querySelector('.piece:not(.obstacle)');
          if (!pieza) continue;
          
          // OBTENER TIPO DE PIEZA
          const tipo = window.getPieceType ? window.getPieceType(pieza) : 
                      (pieza.querySelector('img') ? pieza.querySelector('img').alt : null);
          
          // FILTRAR SOLO PIEZAS NEGRAS
          if (!tipo || !tipo.startsWith('b')) continue;
          
          // VERIFICAR SI YA ACTUÓ EN ESTE TURNO
          // Usa múltiples indicadores para mayor precisión
          const yaActuo = pieza.classList.contains('unit-acted') ||
                         pieza.style.opacity === '0.6' ||
                         pieza.dataset.moved === '1' ||
                         (window.actedUnits && pieza.dataset.uid && 
                          window.actedUnits.has(pieza.dataset.uid));
          
          if (yaActuo) continue;
          
          // OBTENER COORDENADAS Y TIPO BASE
          const row = parseInt(casilla.dataset.row, 10);
          const col = parseInt(casilla.dataset.col, 10);
          const baseTipo = tipo.split('-')[1] || '';
          
          // AÑADIR A LA LISTA CON TODA LA INFORMACIÓN NECESARIA
          piezas.push({
            elemento: pieza,   // Elemento DOM para interacción
            tipo: tipo,        // Tipo completo (ej: 'b-pawn')
            baseTipo: baseTipo, // Tipo base (ej: 'pawn')
            row: row,          // Fila (0-11)
            col: col,          // Columna (0-11)
            casilla: casilla   // Casilla DOM para cálculos
          });
        }
      } catch (error) {
        console.error('❌ Error obteniendo piezas negras:', error);
      }
      
      // ORDENAR POR IMPORTANCIA ANTES DE DEVOLVER
      return this.ordenarPiezasPorImportancia(piezas);
    },
    
    // ORDENAR PIEZAS POR IMPORTANCIA
    // Las piezas más valiosas actúan primero (Rey > Reina > Torre > Alfil > Caballo > Peón)
    ordenarPiezasPorImportancia: function(piezas) {
      const prioridad = {
        'king': 100,   // Rey: máxima prioridad (objetivo principal)
        'queen': 9,    // Reina: alta prioridad (poder ofensivo máximo)
        'rook': 5,     // Torre: prioridad media-alta (defensa fuerte)
        'bishop': 4,   // Alfil: prioridad media (curación y ataque)
        'knight': 3,   // Caballo: prioridad media-baja (movilidad)
        'pawn': 1      // Peón: baja prioridad (infantería básica)
      };
      
      // ORDENAR DESCENDENTE POR PRIORIDAD
      return piezas.sort((a, b) => {
        return (prioridad[b.baseTipo] || 0) - (prioridad[a.baseTipo] || 0);
      });
    },
    
    // OBTENER ATAQUES DESDE POSICIÓN ACTUAL
    // Usa las funciones del juego para calcular rangos de ataque
    obtenerAtaquesDesdePosicion: function(pieza) {
      const ataques = [];
      
      try {
        // USAR FUNCIÓN DEL JUEGO PARA OBTENER RANGO DE ATAQUE
        if (window.getAttackRangeForAI) {
          const attackRange = window.getAttackRangeForAI(pieza.casilla, pieza.tipo);
          
          // VERIFICAR CADA POSICIÓN EN EL RANGO
          for (const pos of attackRange) {
            // BUSCAR PIEZA EN ESA POSICIÓN
            const objetivo = window.pieceAt ? window.pieceAt(pos.r, pos.c) : null;
            
            // VERIFICAR SI ES UN ENEMIGO (PIEZA BLANCA)
            if (objetivo && window.isEnemy && window.isEnemy(objetivo, 'b')) {
              // EVALUAR CALIDAD DEL OBJETIVO
              const valorObjetivo = this.evaluarPieza(objetivo);
              ataques.push({
                objetivo: objetivo,   // Elemento DOM del objetivo
                row: pos.r,           // Fila del objetivo
                col: pos.c,           // Columna del objetivo
                valor: valorObjetivo  // Valor para priorización
              });
            }
          }
        }
      } catch (error) {
        console.error('❌ Error obteniendo ataques:', error);
      }
      
      // ORDENAR ATAQUES POR VALOR DEL OBJETIVO (más valioso primero)
      return ataques.sort((a, b) => b.valor - a.valor);
    },
    
    // OBTENER CURACIONES DESDE POSICIÓN ACTUAL (SOLO ALFILES)
    // Los alfiles pueden curar aliados en su rango adyacente
    obtenerCuracionesDesdePosicion: function(pieza) {
      const curaciones = [];
      
      try {
        // SOLO ALFILES PUEDEN CURAR
        if (pieza.baseTipo === 'bishop' && window.getHealRangeForAI) {
          const healRange = window.getHealRangeForAI(pieza.casilla, pieza.tipo);
          
          // VERIFICAR CADA POSICIÓN EN EL RANGO DE CURACIÓN
          for (const pos of healRange) {
            const objetivo = window.pieceAt ? window.pieceAt(pos.r, pos.c) : null;
            
            // VERIFICAR QUE SEA ALIADO Y NO SEA LA PIEZA MISMA
            if (objetivo && window.isOwnPiece && window.isOwnPiece(objetivo, 'b') && 
                objetivo !== pieza.elemento) {
              
              // VERIFICAR SI NECESITA CURACIÓN (vida < vida máxima)
              const stats = window.getStats ? window.getStats(objetivo) : null;
              if (stats && stats.hp < stats.maxHP) {
                const porcentajeVida = stats.hp / stats.maxHP;
                curaciones.push({
                  objetivo: objetivo,
                  row: pos.r,
                  col: pos.c,
                  necesidad: 1 - porcentajeVida // Más dañado = más prioritario
                });
              }
            }
          }
        }
      } catch (error) {
        console.error('❌ Error obteniendo curaciones:', error);
      }
      
      // ORDENAR POR NECESIDAD (más dañado primero)
      return curaciones.sort((a, b) => b.necesidad - a.necesidad);
    },
    
    // BUSCAR MOVIMIENTO QUE PERMITA ATAQUE
    // Evalúa movimientos posibles y su potencial ofensivo
    buscarMovimientoConAtaque: function(pieza) {
      try {
        // OBTENER MOVIMIENTOS POSIBLES
        if (window.getMovementMovesForAI) {
          const movimientos = window.getMovementMovesForAI(pieza.casilla, pieza.tipo);
          
          // EVALUAR CADA MOVIMIENTO POSIBLE
          let mejorMovimiento = null;
          let mejorValor = -Infinity;
          
          for (const mov of movimientos) {
            // EVALUAR POTENCIAL OFENSIVO DE ESTA POSICIÓN
            const valor = this.evaluarPosicionParaAtaque(pieza, mov);
            
            if (valor > mejorValor) {
              mejorValor = valor;
              mejorMovimiento = {
                row: mov.r,
                col: mov.c,
                valor: valor
              };
            }
          }
          
          // RETORNAR SOLO SI EL VALOR ES POSITIVO
          return mejorMovimiento && mejorValor > 0 ? mejorMovimiento : null;
        }
      } catch (error) {
        console.error('❌ Error buscando movimiento con ataque:', error);
      }
      
      return null;
    },
    
    // EVALUAR POSICIÓN PARA ATAQUE
    // Simula estar en nueva posición y calcula su valor ofensivo
    evaluarPosicionParaAtaque: function(pieza, nuevaPosicion) {
      let valor = 0;
      
      // GUARDAR POSICIÓN ORIGINAL
      const rowOriginal = pieza.row;
      const colOriginal = pieza.col;
      
      // SIMULAR NUEVA POSICIÓN TEMPORALMENTE
      pieza.row = nuevaPosicion.r;
      pieza.col = nuevaPosicion.c;
      
      try {
        // BUSCAR CASILLA DOM PARA NUEVA POSICIÓN
        const nuevaCasilla = document.querySelector(
          `.square[data-row="${nuevaPosicion.r}"][data-col="${nuevaPosicion.c}"]`
        );
        
        if (nuevaCasilla) {
          // VERIFICAR ATAQUES DESDE NUEVA POSICIÓN
          const attackRange = window.getAttackRangeForAI(nuevaCasilla, pieza.tipo);
          
          // SUMAR VALOR DE OBJETIVOS ALCANZABLES
          for (const pos of attackRange) {
            const objetivo = window.pieceAt ? window.pieceAt(pos.r, pos.c) : null;
            if (objetivo && window.isEnemy && window.isEnemy(objetivo, 'b')) {
              const valorObjetivo = this.evaluarPieza(objetivo);
              valor += valorObjetivo * 1.5; // Bonificación por poder atacar
            }
          }
        }
      } catch (error) {
        console.error('❌ Error evaluando posición:', error);
      }
      
      // RESTAURAR POSICIÓN ORIGINAL
      pieza.row = rowOriginal;
      pieza.col = colOriginal;
      
      // PENALIZAR DISTANCIA DESDE EL CENTRO
      // El centro del tablero es estratégicamente importante
      const distanciaAlCentro = Math.abs(nuevaPosicion.r - 5.5) + Math.abs(nuevaPosicion.c - 5.5);
      valor -= distanciaAlCentro * 0.1;
      
      return valor;
    },
    
    // BUSCAR MOVIMIENTO QUE PERMITA CURACIÓN (SOLO ALFILES)
    buscarMovimientoConCuracion: function(pieza) {
      try {
        // SOLO PARA ALFILES
        if (pieza.baseTipo === 'bishop' && window.getMovementMovesForAI) {
          const movimientos = window.getMovementMovesForAI(pieza.casilla, pieza.tipo);
          
          let mejorMovimiento = null;
          let mejorNecesidad = 0;
          
          // EVALUAR CADA MOVIMIENTO POSIBLE
          for (const mov of movimientos) {
            const necesidad = this.evaluarPosicionParaCuracion(pieza, mov);
            
            if (necesidad > mejorNecesidad) {
              mejorNecesidad = necesidad;
              mejorMovimiento = {
                row: mov.r,
                col: mov.c,
                necesidad: necesidad
              };
            }
          }
          
          return mejorMovimiento && mejorNecesidad > 0 ? mejorMovimiento : null;
        }
      } catch (error) {
        console.error('❌ Error buscando movimiento con curación:', error);
      }
      
      return null;
    },
    
    // EVALUAR POSICIÓN PARA CURACIÓN
    evaluarPosicionParaCuracion: function(pieza, nuevaPosicion) {
      let necesidadTotal = 0;
      
      // GUARDAR POSICIÓN ORIGINAL
      const rowOriginal = pieza.row;
      const colOriginal = pieza.col;
      
      // SIMULAR NUEVA POSICIÓN
      pieza.row = nuevaPosicion.r;
      pieza.col = nuevaPosicion.c;
      
      try {
        if (window.getHealRangeForAI) {
          const nuevaCasilla = document.querySelector(
            `.square[data-row="${nuevaPosicion.r}"][data-col="${nuevaPosicion.c}"]`
          );
          
          if (nuevaCasilla) {
            const healRange = window.getHealRangeForAI(nuevaCasilla, pieza.tipo);
            
            // CALCULAR NECESIDAD TOTAL DE CURACIÓN
            for (const pos of healRange) {
              const objetivo = window.pieceAt ? window.pieceAt(pos.r, pos.c) : null;
              
              // VERIFICAR SI ES ALIADO QUE NECESITA CURACIÓN
              if (objetivo && window.isOwnPiece && window.isOwnPiece(objetivo, 'b') && 
                  objetivo !== pieza.elemento) {
                const stats = window.getStats ? window.getStats(objetivo) : null;
                if (stats && stats.hp < stats.maxHP) {
                  const necesidad = 1 - (stats.hp / stats.maxHP);
                  necesidadTotal += necesidad * stats.maxHP * 0.01;
                }
              }
            }
          }
        }
      } catch (error) {
        console.error('❌ Error evaluando posición para curación:', error);
      }
      
      // RESTAURAR POSICIÓN ORIGINAL
      pieza.row = rowOriginal;
      pieza.col = colOriginal;
      
      return necesidadTotal;
    },
    
    // OBTENER MEJOR MOVIMIENTO SIMPLE
    // Estrategia de último recurso cuando no hay acciones ofensivas
    obtenerMejorMovimientoSimple: function(pieza) {
      try {
        if (window.getMovementMovesForAI) {
          const movimientos = window.getMovementMovesForAI(pieza.casilla, pieza.tipo);
          
          if (movimientos.length === 0) return null;
          
          // ENCONTRAR ENEMIGOS CERCANOS PARA SABER HACIA DÓNDE MOVERSE
          const enemigos = this.obtenerEnemigosCercanos(pieza.row, pieza.col);
          
          let mejorMovimiento = null;
          let mejorDistancia = Infinity;
          
          // EVALUAR CADA MOVIMIENTO POSIBLE
          for (const mov of movimientos) {
            // CALCULAR DISTANCIA AL ENEMIGO MÁS CERCANO
            let distanciaMinima = Infinity;
            
            for (const enemigo of enemigos) {
              const distancia = Math.abs(mov.r - enemigo.row) + Math.abs(mov.c - enemigo.col);
              if (distancia < distanciaMinima) {
                distanciaMinima = distancia;
              }
            }
            
            // SI NO HAY ENEMIGOS, MOVER HACIA EL CENTRO
            if (enemigos.length === 0) {
              const distanciaAlCentro = Math.abs(mov.r - 5.5) + Math.abs(mov.c - 5.5);
              if (distanciaAlCentro < mejorDistancia) {
                mejorDistancia = distanciaAlCentro;
                mejorMovimiento = { row: mov.r, col: mov.c };
              }
            } 
            // SI HAY ENEMIGOS, ACERCARSE AL MÁS CERCANO
            else if (distanciaMinima < mejorDistancia) {
              mejorDistancia = distanciaMinima;
              mejorMovimiento = { row: mov.r, col: mov.c };
            }
          }
          
          return mejorMovimiento;
        }
      } catch (error) {
        console.error('❌ Error obteniendo movimiento simple:', error);
      }
      
      return null;
    },
    
    // OBTENER ENEMIGOS CERCANOS
    // Usado para movimientos estratégicos hacia el enemigo
    obtenerEnemigosCercanos: function(row, col) {
      const enemigos = [];
      
      try {
        const todasLasPiezas = document.querySelectorAll('.piece:not(.obstacle)');
        
        for (const pieza of todasLasPiezas) {
          const tipo = window.getPieceType ? window.getPieceType(pieza) : 
                      (pieza.querySelector('img') ? pieza.querySelector('img').alt : null);
          
          // FILTRAR SOLO PIEZAS BLANCAS (ENEMIGAS)
          if (tipo && tipo.startsWith('w')) {
            const casilla = pieza.parentElement;
            const enemigoRow = parseInt(casilla.dataset.row, 10);
            const enemigoCol = parseInt(casilla.dataset.col, 10);
            
            // CALCULAR DISTANCIA MANHATTAN
            const distancia = Math.abs(enemigoRow - row) + Math.abs(enemigoCol - col);
            
            enemigos.push({
              elemento: pieza,
              tipo: tipo,
              row: enemigoRow,
              col: enemigoCol,
              distancia: distancia
            });
          }
        }
      } catch (error) {
        console.error('❌ Error obteniendo enemigos cercanos:', error);
      }
      
      // ORDENAR POR DISTANCIA (más cercano primero)
      return enemigos.sort((a, b) => a.distancia - b.distancia);
    },
    
    // EVALUAR VALOR DE UNA PIEZA
    // Usa la tabla de valores predefinida
    evaluarPieza: function(elementoPieza) {
      const tipo = window.getPieceType ? window.getPieceType(elementoPieza) : 
                  (elementoPieza.querySelector('img') ? elementoPieza.querySelector('img').alt : null);
      
      if (!tipo) return 0;
      
      const baseTipo = tipo.split('-')[1] || '';
      return valoresPieza[baseTipo] || 0;
    },
    
    // ================================================
    // FUNCIONES DE EJECUCIÓN (INTERACTÚAN CON EL JUEGO)
    // ================================================
    
    // EJECUTAR ATAQUE
    ejecutarAtaque: function(pieza, ataque, callback) {
      console.log(`🎯 IA: ${pieza.tipo} ataca a ${window.getPieceType ? window.getPieceType(ataque.objetivo) : 'enemigo'}`);
      
      // 1. SELECCIONAR PIEZA ATACANTE
      this.seleccionarPieza(pieza.elemento, () => {
        // 2. DISPARAR EVENTO DE ATAQUE
        setTimeout(() => {
          const eventoAtaque = new CustomEvent('unit-command', {
            detail: { 
              command: 'attack',
              source: 'ai-system'
            }
          });
          document.dispatchEvent(eventoAtaque);
          
          // 3. HACER CLIC EN CASILLA OBJETIVO
          setTimeout(() => {
            const casillaObjetivo = document.querySelector(
              `.square[data-row="${ataque.row}"][data-col="${ataque.col}"]`
            );
            
            if (casillaObjetivo) {
              this.simularClic(casillaObjetivo);
              
              // 4. ESPERAR A QUE SE COMPLETE EL ATAQUE
              setTimeout(() => {
                this.completarAccionPieza(pieza, callback);
              }, 1000);
            } else {
              // FALLBACK: COMPLETAR ACCIÓN SI NO SE ENCUENTRA CASILLA
              console.warn('⚠️ No se encontró casilla objetivo, completando acción');
              this.completarAccionPieza(pieza, callback);
            }
          }, 300);
        }, 300);
      });
    },
    
    // EJECUTAR CURACIÓN
    ejecutarCuracion: function(pieza, curacion, callback) {
      console.log(`💚 IA: ${pieza.tipo} cura aliado`);
      
      this.seleccionarPieza(pieza.elemento, () => {
        setTimeout(() => {
          // DISPARAR EVENTO DE CURACIÓN
          const eventoHeal = new CustomEvent('unit-command', {
            detail: { 
              command: 'heal',
              source: 'ai-system'
            }
          });
          document.dispatchEvent(eventoHeal);
          
          setTimeout(() => {
            const casillaObjetivo = document.querySelector(
              `.square[data-row="${curacion.row}"][data-col="${curacion.col}"]`
            );
            
            if (casillaObjetivo) {
              this.simularClic(casillaObjetivo);
              
              setTimeout(() => {
                this.completarAccionPieza(pieza, callback);
              }, 1000);
            } else {
              this.completarAccionPieza(pieza, callback);
            }
          }, 300);
        }, 300);
      });
    },
    
    // EJECUTAR MOVIMIENTO CON ATAQUE
    ejecutarMovimientoConAtaque: function(pieza, movimiento, callback) {
      console.log(`♟️🎯 IA: ${pieza.tipo} se mueve para atacar`);
      
      this.seleccionarPieza(pieza.elemento, () => {
        setTimeout(() => {
          // DISPARAR EVENTO DE MOVIMIENTO
          const eventoMove = new CustomEvent('unit-command', {
            detail: { 
              command: 'move',
              source: 'ai-system'
            }
          });
          document.dispatchEvent(eventoMove);
          
          setTimeout(() => {
            const casillaDestino = document.querySelector(
              `.square[data-row="${movimiento.row}"][data-col="${movimiento.col}"]`
            );
            
            if (casillaDestino) {
              this.simularClic(casillaDestino);
              
              // DESPUÉS DE MOVERSE, VERIFICAR SI PUEDE ATACAR
              setTimeout(() => {
                // ACTUALIZAR POSICIÓN INTERNA
                pieza.row = movimiento.row;
                pieza.col = movimiento.col;
                
                // VERIFICAR ATAQUES DESDE NUEVA POSICIÓN
                const nuevosAtaques = this.obtenerAtaquesDesdePosicion(pieza);
                
                // SI PUEDE ATACAR, HACERLO
                if (nuevosAtaques.length > 0 && !iaBloqueada) {
                  console.log(`🎯 IA: ${pieza.tipo} ahora puede atacar desde nueva posición`);
                  this.ejecutarAtaque(pieza, nuevosAtaques[0], callback);
                } else {
                  // SI NO PUEDE ATACAR, COMPLETAR ACCIÓN
                  this.completarAccionPieza(pieza, callback);
                }
              }, 1200);
            } else {
              this.completarAccionPieza(pieza, callback);
            }
          }, 300);
        }, 300);
      });
    },
    
    // EJECUTAR MOVIMIENTO CON CURACIÓN
    ejecutarMovimientoConCuracion: function(pieza, movimiento, callback) {
      console.log(`♟️💚 IA: ${pieza.tipo} se mueve para curar`);
      
      this.seleccionarPieza(pieza.elemento, () => {
        setTimeout(() => {
          const eventoMove = new CustomEvent('unit-command', {
            detail: { 
              command: 'move',
              source: 'ai-system'
            }
          });
          document.dispatchEvent(eventoMove);
          
          setTimeout(() => {
            const casillaDestino = document.querySelector(
              `.square[data-row="${movimiento.row}"][data-col="${movimiento.col}"]`
            );
            
            if (casillaDestino) {
              this.simularClic(casillaDestino);
              
              setTimeout(() => {
                // ACTUALIZAR POSICIÓN INTERNA
                pieza.row = movimiento.row;
                pieza.col = movimiento.col;
                
                // VERIFICAR CURACIONES DESDE NUEVA POSICIÓN
                const nuevasCuraciones = this.obtenerCuracionesDesdePosicion(pieza);
                
                // SI PUEDE CURAR, HACERLO
                if (nuevasCuraciones.length > 0 && !iaBloqueada) {
                  console.log(`💚 IA: ${pieza.tipo} ahora puede curar desde nueva posición`);
                  this.ejecutarCuracion(pieza, nuevasCuraciones[0], callback);
                } else {
                  this.completarAccionPieza(pieza, callback);
                }
              }, 1200);
            } else {
              this.completarAccionPieza(pieza, callback);
            }
          }, 300);
        }, 300);
      });
    },
    
    // EJECUTAR MOVIMIENTO SIMPLE
    ejecutarMovimientoSimple: function(pieza, movimiento, callback) {
      console.log(`♟️ IA: ${pieza.tipo} se mueve`);
      
      this.seleccionarPieza(pieza.elemento, () => {
        setTimeout(() => {
          const eventoMove = new CustomEvent('unit-command', {
            detail: { 
              command: 'move',
              source: 'ai-system'
            }
          });
          document.dispatchEvent(eventoMove);
          
          setTimeout(() => {
            const casillaDestino = document.querySelector(
              `.square[data-row="${movimiento.row}"][data-col="${movimiento.col}"]`
            );
            
            if (casillaDestino) {
              this.simularClic(casillaDestino);
              
              setTimeout(() => {
                this.completarAccionPieza(pieza, callback);
              }, 1000);
            } else {
              this.completarAccionPieza(pieza, callback);
            }
          }, 300);
        }, 300);
      });
    },
    
    // SELECCIONAR PIEZA
    seleccionarPieza: function(elementoPieza, callback) {
      console.log(`🤖 IA: Seleccionando pieza`);
      
      // LIMPIAR SELECCIONES ANTERIORES
      if (window.clearMarks) {
        window.clearMarks();
      }
      
      // HACER CLIC EN LA PIEZA
      this.simularClic(elementoPieza);
      
      // ESPERAR A QUE SE PROCESE LA SELECCIÓN
      setTimeout(callback, 500);
    },
    
    // COMPLETAR ACCIÓN DE PIEZA
    completarAccionPieza: function(pieza, callback) {
      // MARCAR PIEZA COMO ACTUADA
      this.marcarPiezaComoActuada(pieza);
      
      // LIMPIAR SELECCIÓN VISUAL
      if (pieza.elemento) {
        pieza.elemento.style.outline = '';
      }
      
      // LIMPIAR MARCAS DEL TABLERO
      if (window.clearMarks) {
        window.clearMarks();
      }
      
      // ACTUALIZAR ESTADO VISUAL
      if (window.updatePieceVisualStates) {
        window.updatePieceVisualStates();
      }
      
      // CONTINUAR CON SIGUIENTE PIEZA
      setTimeout(callback, 800);
    },
    
    // MARCAR PIEZA COMO ACTUADA
    marcarPiezaComoActuada: function(pieza) {
      if (!pieza || !pieza.elemento) return;
      
      // MARCAR VISUALMENTE
      pieza.elemento.classList.add('unit-acted');
      pieza.elemento.style.opacity = '0.6';
      pieza.elemento.dataset.moved = '1';
      
      // SINCRONIZAR CON SISTEMA DEL JUEGO
      if (window.actedUnits && pieza.elemento.dataset.uid) {
        window.actedUnits.add(pieza.elemento.dataset.uid);
      }
    },
    
    // VERIFICAR SI EL JUEGO TERMINÓ
    // Nueva función crítica para evitar acciones innecesarias
    juegoTerminado: function() {
      const wKing = document.querySelector("img[alt='w-king']");
      const bKing = document.querySelector("img[alt='b-king']");
      
      return !wKing || !bKing;
    },
    
    // ================================================
    // TERMINAR TURNO DE LA IA
    // ================================================
    terminarTurno: function() {
      console.log('🤖 IA: Terminando turno...');
      
      // LIMPIAR TIMEOUT DE SEGURIDAD
      if (timeoutSeguridad) {
        clearTimeout(timeoutSeguridad);
        timeoutSeguridad = null;
      }
      
      // DESACTIVAR ESTADOS DE LA IA
      iaActiva = false;
      turnoIaEnProgreso = false;
      iaBloqueada = false;
      
      // NOTIFICAR FIN DEL TURNO IA
      if (window.finalizarTurnoIA) {
        window.finalizarTurnoIA();
      }
      
      // ESPERAR UN MOMENTO Y CAMBIAR TURNO
      setTimeout(() => {
        if (window.endTurnSwitch) {
          window.endTurnSwitch();
        }
      }, 1000);
    },
    
    // ================================================
    // REINICIAR IA (EMERGENCIA)
    // ================================================
    resetIA: function() {
      console.log('🔄 IA: Reiniciando estado de emergencia...');
      
      // LIMPIAR TIMEOUT
      if (timeoutSeguridad) {
        clearTimeout(timeoutSeguridad);
        timeoutSeguridad = null;
      }
      
      // RESTABLECER ESTADOS
      iaActiva = false;
      turnoIaEnProgreso = false;
      iaBloqueada = false;
      
      // LIMPIAR SELECCIONES VISUALES
      if (window.clearMarks) {
        window.clearMarks();
      }
      
      // REMOVER MARCAS DE PIEZAS ACTUADAS
      const piezasActuadas = document.querySelectorAll('.unit-acted');
      piezasActuadas.forEach(pieza => {
        pieza.classList.remove('unit-acted');
        pieza.style.opacity = '1';
        delete pieza.dataset.moved;
      });
      
      console.log('✅ IA reiniciada correctamente');
    },
    
    // ================================================
    // SIMULAR CLIC (INTERACCIÓN CON EL DOM)
    // ================================================
    simularClic: function(elemento) {
      if (!elemento) return;
      
      try {
        // CREAR EVENTO DE CLIC DEL MOUSE (más realista)
        const clickEvent = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window,
          clientX: elemento.getBoundingClientRect().left + 10,
          clientY: elemento.getBoundingClientRect().top + 10
        });
        
        // CREAR EVENTO TÁCTIL (compatibilidad móvil)
        const touchEvent = new TouchEvent('touchstart', {
          bubbles: true,
          cancelable: true,
          touches: [new Touch({
            identifier: Date.now(),
            target: elemento,
            clientX: elemento.getBoundingClientRect().left + 10,
            clientY: elemento.getBoundingClientRect().top + 10
          })]
        });
        
        // DISPARAR AMBOS EVENTOS
        elemento.dispatchEvent(touchEvent);
        elemento.dispatchEvent(clickEvent);
        
      } catch (error) {
        console.error('❌ Error simulando clic:', error);
        
        // FALLBACK SIMPLE
        try {
          elemento.click();
        } catch (e) {
          console.error('❌ Fallback click también falló:', e);
        }
      }
    }
  };
  
  console.log('✅ IA cargada correctamente - Sistema anti-bucle activado');
  
  // ================================================
  // FUNCIONES DE DEBUG Y DESARROLLO
  // ================================================
  
  // DEBUG IA: Muestra información del estado actual
  window.debugIA = function() {
    console.log('=== DEBUG IA ===');
    console.log('IA cargada:', !!window.ia);
    console.log('Turno actual:', window.turn);
    console.log('Turno IA en progreso:', turnoIaEnProgreso);
    console.log('IA bloqueada (anti-bucle):', iaBloqueada);
    
    // Verificar funciones del juego disponibles
    console.log('Funciones disponibles:');
    console.log('  - getMovementMovesForAI:', !!window.getMovementMovesForAI);
    console.log('  - getAttackRangeForAI:', !!window.getAttackRangeForAI);
    console.log('  - pieceAt:', !!window.pieceAt);
    console.log('  - isEnemy:', !!window.isEnemy);
    
    // Obtener y mostrar piezas negras
    const piezasNegras = window.ia.obtenerPiezasNegrasSinActuar();
    console.log('Piezas negras sin actuar:', piezasNegras.length);
    
    piezasNegras.forEach((p, i) => {
      console.log(`  ${i + 1}. ${p.tipo} en (${p.row}, ${p.col}) - ${p.baseTipo}`);
    });
  };
  
  // DESBLOQUEAR IA: Para desatascar manualmente desde consola
  window.desbloquearIA = function() {
    console.log('🔓 Forzando desbloqueo de IA...');
    if (window.ia && window.ia.resetIA) {
      window.ia.resetIA();
      console.log('✅ IA desbloqueada manualmente');
    } else {
      console.error('❌ No se pudo desbloquear la IA');
    }
  };
  
})(); // FIN DE LA IIFE