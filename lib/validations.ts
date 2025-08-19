/**
 * Client and server-side validation utilities
 */

/**
 * Interface for prompt validation data
 */
interface PromptValidationData {
    title?: string;
    description?: string;
    promptText?: string;
    category?: string;
    price?: number;
    targetModels?: string[];
}

/**
 * Validates email format
 * @param email - Email string to validate
 * @returns boolean
 */
export const validateEmail = (email: string): boolean => {
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    return emailRegex.test(email);
};

/**
 * Validates password strength
 * @param password - Password string to validate
 * @returns object with validation result and message
 */
export const validatePassword = (password: string): { isValid: boolean; message: string } => {
    if (password.length < 6) {
        return { isValid: false, message: 'Password must be at least 6 characters long' };
    }
    return { isValid: true, message: 'Password is valid' };
};

/**
 * Sanitizes user input to prevent XSS
 * @param input - Input string to sanitize
 * @returns Sanitized string
 */
export const sanitizeInput = (input: string): string => {
    if (!input) return '';
    return input
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
};

/**
 * Validates prompt form data
 * @param data - Prompt form data
 * @returns Validation result
 */
export const validatePromptData = (data: PromptValidationData): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];

    if (!data.title || data.title.trim().length === 0) {
        errors.push('Title is required');
    } else if (data.title.length > 100) {
        errors.push('Title cannot exceed 100 characters');
    }

    if (!data.description || data.description.trim().length === 0) {
        errors.push('Description is required');
    } else if (data.description.length > 500) {
        errors.push('Description cannot exceed 500 characters');
    }

    if (!data.promptText || data.promptText.trim().length === 0) {
        errors.push('Prompt text is required');
    }

    if (!data.category || data.category.trim().length === 0) {
        errors.push('Category is required');
    }

    if (data.price !== undefined && (data.price < 0 || data.price > 10)) {
        errors.push('Price must be between $0 and $10');
    }

    if (data.targetModels && data.targetModels.length === 0) {
        errors.push('At least one target AI model must be selected');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
};
