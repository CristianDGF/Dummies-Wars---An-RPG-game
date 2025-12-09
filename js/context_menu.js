// Espera a que el DOM esté completamente cargado antes de ejecutar el código
document.addEventListener("DOMContentLoaded", () => {

  // Obtiene referencias a los elementos del menú contextual
  const menu = document.getElementById("action-menu"); // Contenedor del menú
  const btnMove = document.getElementById("btn-move"); // Botón de mover
  const btnAttack = document.getElementById("btn-attack"); // Botón de atacar
  const btnHeal = document.getElementById("btn-heal"); // Botón de curar

  // Verifica que todos los elementos necesarios existan en el DOM
  if (!menu || !btnMove || !btnAttack || !btnHeal) {
    console.warn("context_menu: elementos faltantes en DOM (action-menu o botones).");
    return; // Sale de la función si falta algún elemento crítico
  }

  // EVENTO PERSONALIZADO: Mostrar menú de acciones
  // Se activa cuando otra parte del código necesita mostrar el menú contextual
  document.addEventListener("show-action-menu", (ev) => {
    // Obtiene los datos enviados en el evento o usa valores por defecto
    const detail = ev.detail || {};
    const x = detail.x || (window.innerWidth / 2); // Posición X, centrado por defecto
    const y = detail.y || (window.innerHeight / 2); // Posición Y, centrado por defecto
    const canAttack = !!detail.canAttack; // Booleano: si la pieza puede atacar
    const canHeal = !!detail.canHeal; // Booleano: si la pieza puede curar
    const moved = !!detail.moved; // Booleano: si la pieza ya se movió en este turno (viene de move.js)

    // LÓGICA PARA MOSTRAR/OCULTAR BOTÓN DE MOVER
    if (moved) {
      // Si la pieza YA se movió en este turno - OCULTAR el botón de mover
      btnMove.style.display = "none";
    } else {
      // Si la pieza NO se ha movido en este turno - MOSTRAR el botón de mover
      btnMove.style.display = "block";
    }

    // LÓGICA PARA BOTÓN DE ATAQUE
    // Mostrar/ocultar según si hay objetivos de ataque disponibles
    if (canAttack) {
      btnAttack.style.display = "block";
    } else {
      btnAttack.style.display = "none";
    }
    
    // LÓGICA PARA BOTÓN DE CURAR
    // Mostrar/ocultar según si hay objetivos para curar disponibles
    if (canHeal) {
      btnHeal.style.display = "block";
    } else {
      btnHeal.style.display = "none";
    }

    // VERIFICAR SI HAY ALGÚN BOTÓN VISIBLE
    // Si ningún botón está visible, no tiene sentido mostrar el menú
    const anyButtonVisible = 
      btnMove.style.display !== "none" || 
      btnAttack.style.display !== "none" || 
      btnHeal.style.display !== "none";

    // Si no hay botones visibles, ocultar el menú y terminar
    if (!anyButtonVisible) {
      menu.style.display = "none";
      return;
    }

    // POSICIONAMIENTO DEL MENÚ EN PANTALLA
    // Ajusta la posición para que el menú no se salga de los bordes de la ventana
    const menuWidth = 180; // Ancho fijo del menú en píxeles
    const menuHeight = 120; // Alto fijo del menú en píxeles
    
    // Posiciones iniciales (donde se hizo click)
    let left = x;
    let top = y;

    // Ajustar posición horizontal si el menú se sale por la derecha
    if (left + menuWidth > window.innerWidth) {
      left = window.innerWidth - menuWidth - 10; // 10px de margen del borde
    }
    
    // Ajustar posición vertical si el menú se sale por abajo
    if (top + menuHeight > window.innerHeight) {
      top = window.innerHeight - menuHeight - 10; // 10px de margen del borde
    }
    
    // Asegurar posición mínima (no menos de 10px de los bordes)
    if (left < 10) left = 10;
    if (top < 10) top = 10;

    // Aplicar posición calculada al menú
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    menu.style.display = "flex"; // Mostrar el menú (flex para alineación de botones)
  });

  // EVENTO PERSONALIZADO: Ocultar menú de acciones
  // Se activa cuando otra parte del código necesita ocultar el menú
  document.addEventListener("hide-action-menu", () => {
    menu.style.display = "none"; // Simplemente oculta el menú
  });

  // EVENTOS DE CLICK PARA LOS BOTONES DEL MENÚ
  // Cada botón dispara un evento personalizado con el comando correspondiente

  // Botón MOVER: envía comando "move" y oculta el menú
  btnMove.addEventListener("click", () => {
    // Crea y dispara evento personalizado con el comando
    document.dispatchEvent(new CustomEvent("unit-command", { 
      detail: { command: "move" } 
    }));
    menu.style.display = "none"; // Oculta el menú después de hacer click
  });

  // Botón ATACAR: envía comando "attack" y oculta el menú
  btnAttack.addEventListener("click", () => {
    document.dispatchEvent(new CustomEvent("unit-command", { 
      detail: { command: "attack" } 
    }));
    menu.style.display = "none"; // Oculta el menú después de hacer click
  });

  // Botón CURAR: envía comando "heal" y oculta el menú
  btnHeal.addEventListener("click", () => {
    document.dispatchEvent(new CustomEvent("unit-command", { 
      detail: { command: "heal" } 
    }));
    menu.style.display = "none"; // Oculta el menú después de hacer click
  });

  // CERRAR MENÚ AL HACER CLICK FUERA DE ÉL
  // Usa capture: true para detectar clicks antes que otros listeners
  document.addEventListener("click", (ev) => {
    const target = ev.target; // Elemento donde se hizo click
    
    // Si el click NO fue dentro del menú NI en una pieza (con clase .piece)
    if (!menu.contains(target) && !target.closest(".piece")) {
      menu.style.display = "none"; // Oculta el menú
    }
  }, true); // true = usa fase de captura (se ejecuta antes de la fase de burbujeo)

  // CERRAR MENÚ CON TECLA ESCAPE
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") { // Si se presiona la tecla Escape
      menu.style.display = "none"; // Oculta el menú
    }
  });
});