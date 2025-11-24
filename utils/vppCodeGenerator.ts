/**
 * VPP Code Generator
 * Generates random verification codes in format: Q-XXX
 */

import { VPPCode } from '../types/product.types';

const ALPHANUMERIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Generate a random VPP verification code
 * @returns VPP code in format Q-XXX (e.g., Q-A7F)
 */
export function generateVPPCode(): VPPCode {
    let code = '';

    for (let i = 0; i < 3; i++) {
        const randomIndex = Math.floor(Math.random() * ALPHANUMERIC.length);
        code += ALPHANUMERIC[randomIndex];
    }

    return `Q-${code}` as VPPCode;
}

/**
 * Format price in Bolivianos
 * @param price - Price amount
 * @returns Formatted string (e.g., "Bs. 1,250.00")
 */
export function formatPrice(price: number): string {
    return `Bs. ${price.toLocaleString('es-BO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}
