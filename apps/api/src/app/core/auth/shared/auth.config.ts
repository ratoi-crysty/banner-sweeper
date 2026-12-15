export type RegisterType = 'open' | 'invitation';

export const AUTH_HAS_EMAIL_VERIFICATION_KEY = Symbol('auth.has-email-verification');
export const AUTH_ADMIN_DETAILS = Symbol('auth.admin-details');
export const AUTH_REGISTER_TYPE = Symbol('auth.register-type');
