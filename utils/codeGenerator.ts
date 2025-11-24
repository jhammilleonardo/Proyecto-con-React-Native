/**
 * VPP Code Generator
 * 
 * Generates unique verification codes for the Verification of Possession system.
 * Codes are time-based and include random components to ensure uniqueness.
 */

// ============================================================================
// Code Generation
// ============================================================================

/**
 * Generate a unique VPP verification code
 * 
 * Format: VPP-{timestamp}-{random}
 * Example: VPP-L8X9KM2-A7F3
 * 
 * @returns A unique verification code string
 */
export const generateVerificationCode = (): string => {
    // Convert timestamp to base-36 (shorter representation)
    const timestamp = Date.now().toString(36).toUpperCase();

    // Generate random alphanumeric string
    const random = Math.random()
        .toString(36)
        .substring(2, 6)
        .toUpperCase();

    return `VPP-${timestamp}-${random}`;
};

/**
 * Calculate expiration time for verification code
 * Codes expire 24 hours after generation
 * 
 * @returns ISO timestamp string for expiration
 */
export const getCodeExpirationTime = (): string => {
    const expirationDate = new Date();
    expirationDate.setHours(expirationDate.getHours() + 24); // 24 hours from now
    return expirationDate.toISOString();
};

/**
 * Check if a verification code has expired
 * 
 * @param expiresAt - ISO timestamp string
 * @returns true if code is expired
 */
export const isCodeExpired = (expiresAt: string): boolean => {
    return new Date(expiresAt) < new Date();
};

/**
 * Validate verification code format
 * 
 * @param code - Code to validate
 * @returns true if code matches expected format
 */
export const isValidCodeFormat = (code: string): boolean => {
    // Format: VPP-{alphanumeric}-{alphanumeric}
    const codeRegex = /^VPP-[A-Z0-9]+-[A-Z0-9]+$/;
    return codeRegex.test(code);
};

// ============================================================================
// Code Display Helpers
// ============================================================================

/**
 * Format code for display with visual separation
 * 
 * @param code - VPP code
 * @returns Formatted code with spacing
 */
export const formatCodeForDisplay = (code: string): string => {
    // Add spacing between parts for better readability
    // VPP-L8X9KM2-A7F3 -> VPP - L8X9KM2 - A7F3
    return code.replace(/-/g, ' - ');
};

/**
 * Generate instructions text for user
 * 
 * @param code - VPP code
 * @returns Instruction text
 */
export const getVerificationInstructions = (code: string): string => {
    return `
Para verificar que posees este producto:

1. Escribe el siguiente código en un papel:
   ${formatCodeForDisplay(code)}

2. Coloca el papel junto a tu producto

3. Toma una foto o video donde se vean claramente:
   - El producto completo
   - El papel con el código

4. El código expira en 24 horas

Esto nos ayuda a prevenir fraudes y garantizar que el producto existe físicamente.
  `.trim();
};

// ============================================================================
// Export all utilities
// ============================================================================

export default {
    generateVerificationCode,
    getCodeExpirationTime,
    isCodeExpired,
    isValidCodeFormat,
    formatCodeForDisplay,
    getVerificationInstructions,
};
