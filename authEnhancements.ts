// Enhanced Authentication System with Rate Limiting
// Add these to server/customAuth.ts or create new file: server/authEnhancements.ts

import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import { randomBytes, createHash } from 'crypto';

// Rate limiting storage (use Redis in production)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

// Configuration
const AUTH_CONFIG = {
  maxLoginAttempts: 5,
  loginAttemptWindow: 15 * 60 * 1000, // 15 minutes
  lockoutDuration: 30 * 60 * 1000, // 30 minutes
  sessionTimeout: 24 * 60 * 60 * 1000, // 24 hours
  passwordMinLength: 8,
  requireStrongPassword: true,
  maxPasswordAge: 90 * 24 * 60 * 60 * 1000, // 90 days
  
  // Rate limiting
  apiRateLimitWindow: 60 * 1000, // 1 minute
  apiRateLimitMax: 100, // 100 requests per minute
};

// Rate limiting middleware
export function rateLimit(maxRequests: number = 100, windowMs: number = 60000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const identifier = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    
    let userLimit = rateLimitStore.get(identifier);
    
    if (!userLimit || now > userLimit.resetAt) {
      userLimit = {
        count: 1,
        resetAt: now + windowMs,
      };
      rateLimitStore.set(identifier, userLimit);
      return next();
    }
    
    if (userLimit.count >= maxRequests) {
      const retryAfter = Math.ceil((userLimit.resetAt - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        message: 'Too many requests. Please try again later.',
        retryAfter,
      });
    }
    
    userLimit.count++;
    next();
  };
}

// Login rate limiting
export function loginRateLimit(req: Request, res: Response, next: NextFunction) {
  const identifier = req.body.username || req.ip;
  const now = Date.now();
  
  let attempts = loginAttempts.get(identifier);
  
  if (!attempts || now > attempts.resetAt) {
    attempts = {
      count: 1,
      resetAt: now + AUTH_CONFIG.loginAttemptWindow,
    };
    loginAttempts.set(identifier, attempts);
    return next();
  }
  
  if (attempts.count >= AUTH_CONFIG.maxLoginAttempts) {
    const lockoutEnd = attempts.resetAt + AUTH_CONFIG.lockoutDuration;
    
    if (now < lockoutEnd) {
      const minutesLeft = Math.ceil((lockoutEnd - now) / 60000);
      return res.status(429).json({
        message: `Too many login attempts. Account locked for ${minutesLeft} minutes.`,
        lockedUntil: new Date(lockoutEnd).toISOString(),
      });
    } else {
      // Reset after lockout period
      attempts.count = 1;
      attempts.resetAt = now + AUTH_CONFIG.loginAttemptWindow;
    }
  } else {
    attempts.count++;
  }
  
  next();
}

// Password strength validator
export function validatePasswordStrength(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (password.length < AUTH_CONFIG.passwordMinLength) {
    errors.push(`Password must be at least ${AUTH_CONFIG.passwordMinLength} characters long`);
  }
  
  if (AUTH_CONFIG.requireStrongPassword) {
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }
  }
  
  // Check for common passwords
  const commonPasswords = [
    'password', 'password123', '12345678', 'qwerty', 'abc123',
    'password1', '123456789', '111111', '1234567890', '123123',
  ];
  
  if (commonPasswords.includes(password.toLowerCase())) {
    errors.push('This password is too common. Please choose a stronger password');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

// Hash password with proper salt rounds
export async function secureHashPassword(password: string): Promise<string> {
  const saltRounds = 12; // Increased from default 10 for better security
  return bcrypt.hash(password, saltRounds);
}

// Generate secure random password
export function generateSecurePassword(length: number = 16): string {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const special = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  
  const allChars = lowercase + uppercase + numbers + special;
  
  let password = '';
  // Ensure at least one of each type
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += special[Math.floor(Math.random() * special.length)];
  
  // Fill the rest randomly
  for (let i = password.length; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }
  
  // Shuffle the password
  return password.split('').sort(() => Math.random() - 0.5).join('');
}

// Session security enhancements
export function enhanceSessionSecurity(req: any, res: Response, next: NextFunction) {
  if (req.session && req.user) {
    const now = Date.now();
    
    // Check session age
    if (!req.session.createdAt) {
      req.session.createdAt = now;
    }
    
    const sessionAge = now - req.session.createdAt;
    if (sessionAge > AUTH_CONFIG.sessionTimeout) {
      req.session.destroy((err: any) => {
        if (err) console.error('Session destruction error:', err);
      });
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }
    
    // Regenerate session ID periodically (every hour)
    if (!req.session.lastRegenerated || now - req.session.lastRegenerated > 3600000) {
      req.session.regenerate((err: any) => {
        if (!err) {
          req.session.lastRegenerated = now;
          req.session.userId = req.user.id;
        }
        next();
      });
      return;
    }
    
    // Check for suspicious activity (IP change, user agent change)
    if (!req.session.userAgent) {
      req.session.userAgent = req.get('User-Agent');
      req.session.ipAddress = req.ip;
    } else {
      const currentUA = req.get('User-Agent');
      const currentIP = req.ip;
      
      if (currentUA !== req.session.userAgent || currentIP !== req.session.ipAddress) {
        console.warn('Suspicious session activity detected:', {
          userId: req.user.id,
          oldUA: req.session.userAgent,
          newUA: currentUA,
          oldIP: req.session.ipAddress,
          newIP: currentIP,
        });
        
        // In production, you might want to force re-authentication here
        // For now, just log and update
        req.session.userAgent = currentUA;
        req.session.ipAddress = currentIP;
      }
    }
  }
  
  next();
}

// Input sanitization
export function sanitizeInput(input: string): string {
  if (!input) return '';
  
  // Remove any potential XSS or SQL injection attempts
  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/['"]/g, '') // Remove quotes
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
}

// CSRF token generation and validation
const csrfTokens = new Map<string, { token: string; expiresAt: number }>();

export function generateCSRFToken(sessionId: string): string {
  const token = randomBytes(32).toString('hex');
  const expiresAt = Date.now() + 3600000; // 1 hour
  
  csrfTokens.set(sessionId, { token, expiresAt });
  
  return token;
}

export function validateCSRFToken(sessionId: string, token: string): boolean {
  const stored = csrfTokens.get(sessionId);
  
  if (!stored) return false;
  if (Date.now() > stored.expiresAt) {
    csrfTokens.delete(sessionId);
    return false;
  }
  
  return stored.token === token;
}

// Middleware to require CSRF token on state-changing operations
export function requireCSRF(req: any, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  
  const token = req.get('X-CSRF-Token') || req.body._csrf;
  const sessionId = req.session?.id;
  
  if (!token || !sessionId || !validateCSRFToken(sessionId, token)) {
    return res.status(403).json({ message: 'Invalid CSRF token' });
  }
  
  next();
}

// Password history (prevent password reuse)
const passwordHistory = new Map<string, string[]>();

export async function checkPasswordHistory(
  userId: string, 
  newPassword: string, 
  historyCount: number = 5
): Promise<boolean> {
  const history = passwordHistory.get(userId) || [];
  
  for (const oldHash of history) {
    if (await bcrypt.compare(newPassword, oldHash)) {
      return false; // Password was used recently
    }
  }
  
  return true;
}

export async function updatePasswordHistory(userId: string, passwordHash: string) {
  const history = passwordHistory.get(userId) || [];
  history.unshift(passwordHash);
  
  // Keep only last 5 passwords
  if (history.length > 5) {
    history.pop();
  }
  
  passwordHistory.set(userId, history);
}

// Clear rate limit for a specific identifier (e.g., after successful login)
export function clearRateLimit(identifier: string) {
  loginAttempts.delete(identifier);
  rateLimitStore.delete(identifier);
}

// Audit logging for security events
export async function logSecurityEvent(
  type: 'login_success' | 'login_failure' | 'password_change' | 'account_locked' | 'suspicious_activity',
  userId: string | null,
  details: any,
  req: Request
) {
  const event = {
    type,
    userId,
    timestamp: new Date().toISOString(),
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    details,
  };
  
  console.log('[SECURITY]', JSON.stringify(event));
  
  // In production, save to database or security logging service
}
