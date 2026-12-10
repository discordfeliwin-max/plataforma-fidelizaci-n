// ============================================================================
// ARCHIVO: backend/services/wallet.service.js
// DESCRIPCIÓN: Construcción de estructura oficial para Apple Wallet y Google Wallet
// ============================================================================

require('dotenv').config();
const { getPassBySerial } = require('./customer.service');

/**
 * Convierte un color HEX (#18181B) al formato RGB requerido por Apple Wallet: rgb(24, 24, 27)
 */
function hexToAppleRgb(hex) {
  const clean = (hex || '#18181B').replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 24;
  const g = parseInt(clean.substring(2, 4), 16) || 24;
  const b = parseInt(clean.substring(4, 6), 16) || 27;
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Genera el manifiesto pass.json oficial de Apple Wallet (StoreCard)
 */
async function buildAppleWalletPayload(serialNumber) {
  const passData = await getPassBySerial(serialNumber);
  const { business, customer } = passData;

  const isConfigured = Boolean(process.env.APPLE_PASS_TYPE_ID && process.env.APPLE_TEAM_ID);

  const passJson = {
    formatVersion: 1,
    passTypeIdentifier: process.env.APPLE_PASS_TYPE_ID || 'pass.com.ejemplo.fidelizacion',
    serialNumber: passData.serial_number,
    teamIdentifier: process.env.APPLE_TEAM_ID || 'TEAMID0000',
    organizationName: business.name,
    description: `Tarjeta de Fidelización - ${business.name}`,
    backgroundColor: hexToAppleRgb(business.primary_color),
    foregroundColor: hexToAppleRgb(business.text_color),
    labelColor: hexToAppleRgb(business.secondary_color),
    barcode: {
      message: passData.serial_number,
      format: 'PKBarcodeFormatQR',
      messageEncoding: 'iso-8859-1',
      altText: passData.serial_number
    },
    storeCard: {
      headerFields: [
        {
          key: 'stamps',
          label: 'SELLOS',
          value: `${passData.current_stamps} / ${business.stamps_required}`
        }
      ],
      primaryFields: [
        {
          key: 'reward',
          label: 'TU PREMIO',
          value: business.reward_title
        }
      ],
      secondaryFields: [
        {
          key: 'customer',
          label: 'CLIENTE',
          value: customer.full_name
        },
        {
          key: 'status',
          label: 'ESTADO',
          value: passData.can_redeem
            ? '¡Premio disponible!'
            : `Faltan ${passData.stamps_missing} sello(s)`
        }
      ]
    }
  };

  return {
    provider: 'apple',
    ready_for_production_signing: isConfigured,
    message: isConfigured
      ? 'Estructura Apple Wallet lista para firma criptográfica .pkpass'
      : 'Modo vista previa: agrega APPLE_PASS_TYPE_ID y APPLE_TEAM_ID en .env para firmar .pkpass',
    pass_json: passJson
  };
}

/**
 * Genera el objeto LoyaltyObject oficial para Google Wallet API
 */
async function buildGoogleWalletPayload(serialNumber) {
  const passData = await getPassBySerial(serialNumber);
  const { business, customer } = passData;

  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID;
  const isConfigured = Boolean(issuerId && issuerId !== 'TU_ISSUER_ID');
  const safeIssuer = isConfigured ? issuerId : '3388000000000000000';

  const loyaltyObject = {
    id: `${safeIssuer}.${passData.serial_number}`,
    classId: `${safeIssuer}.${business.slug}_loyalty_v1`,
    state: 'ACTIVE',
    accountId: customer.phone,
    accountName: customer.full_name,
    loyaltyPoints: {
      label: 'Sellos acumulados',
      balance: {
        string: `${passData.current_stamps} de ${business.stamps_required}`
      }
    },
    barcode: {
      type: 'QR_CODE',
      value: passData.serial_number,
      alternateText: passData.serial_number
    },
    textModulesData: [
      {
        header: 'Premio a desbloquear',
        body: business.reward_title
      }
    ]
  };

  return {
    provider: 'google',
    ready_for_production_signing: isConfigured,
    message: isConfigured
      ? 'Objeto Google Wallet listo para generar enlace JWT Save to Google Wallet'
      : 'Modo vista previa: agrega GOOGLE_WALLET_ISSUER_ID en .env para generar enlace JWT oficial',
    loyalty_object: loyaltyObject
  };
}

module.exports = {
  buildAppleWalletPayload,
  buildGoogleWalletPayload
};
