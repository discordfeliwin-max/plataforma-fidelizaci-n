// ============================================================================
// ARCHIVO: frontend/js/domain/loyalty-rules.js
// DESCRIPCIÓN: Lógica pura de cálculo de sellos, progreso y estado de premios
// ============================================================================

/**
 * Calcula todas las métricas visuales y reglas de negocio de una tarjeta
 */
export function calculateLoyaltyState(currentStamps = 0, stampsRequired = 8) {
  const safeCurrent = Math.max(0, Number(currentStamps) || 0);
  const safeRequired = Math.max(2, Number(stampsRequired) || 8);

  const canRedeem = safeCurrent >= safeRequired;
  const missingStamps = Math.max(0, safeRequired - safeCurrent);
  const clampedForProgress = Math.min(safeCurrent, safeRequired);
  const progressPercent = Math.round((clampedForProgress / safeRequired) * 100);

  // Construye el arreglo de casillas para dibujar en la tarjeta
  const slots = Array.from({ length: safeRequired }, (_, index) => {
    const slotNumber = index + 1;
    const isFilled = slotNumber <= safeCurrent;
    const isRewardSlot = slotNumber === safeRequired;

    return {
      number: slotNumber,
      filled: isFilled,
      isRewardSlot
    };
  });

  // Mensaje de estado claro para cliente y cajero
  let statusMessage = '';
  if (canRedeem) {
    statusMessage = '¡Felicidades! Ya tienes tu premio listo para canjear en caja.';
  } else if (missingStamps === 1) {
    statusMessage = '¡Estás a solo 1 sello de desbloquear tu premio gratis!';
  } else {
    statusMessage = `Te faltan ${missingStamps} sellos para tu próximo premio.`;
  }

  return {
    currentStamps: safeCurrent,
    stampsRequired: safeRequired,
    canRedeem,
    missingStamps,
    progressPercent,
    slots,
    statusMessage
  };
}
