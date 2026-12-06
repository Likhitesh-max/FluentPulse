import type { CefrLevel } from '../types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  targetLevel?: CefrLevel;
  learningGoal?: string;
  createdAt: string;
}

const SESSION_KEY = 'fluentpulse_auth_user_v1';
const USERS_KEY = 'fluentpulse_users_template_v1';

interface StoredAccount extends AuthUser {
  password: string;
}

function loadAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

export function getCurrentUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function signUpUser(params: {
  name: string;
  email: string;
  password: string;
  targetLevel?: CefrLevel;
  learningGoal?: string;
}): AuthUser {
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim();
  if (!name || !email || params.password.length < 4) {
    throw new Error('Enter your name, a valid email, and a password (4+ characters).');
  }

  const accounts = loadAccounts();
  if (accounts.some((a) => a.email === email)) {
    throw new Error('An account with this email already exists. Please sign in.');
  }

  const newAccount: StoredAccount = {
    id: crypto.randomUUID(),
    name,
    email,
    password: params.password,
    targetLevel: params.targetLevel,
    learningGoal: params.learningGoal?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  localStorage.setItem(USERS_KEY, JSON.stringify([...accounts, newAccount]));
  return {
    id: newAccount.id,
    name: newAccount.name,
    email: newAccount.email,
    targetLevel: newAccount.targetLevel,
    learningGoal: newAccount.learningGoal,
    createdAt: newAccount.createdAt,
  };
}

export function loginUser(params: { email: string; password: string }): AuthUser {
  const email = params.email.trim().toLowerCase();
  const accounts = loadAccounts();
  const match = accounts.find((a) => a.email === email && a.password === params.password);
  if (!match) {
    throw new Error('Invalid email or password.');
  }

  const sessionUser: AuthUser = {
    id: match.id,
    name: match.name,
    email: match.email,
    targetLevel: match.targetLevel,
    learningGoal: match.learningGoal,
    createdAt: match.createdAt,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
  return sessionUser;
}

export function loginAsGuest(): AuthUser {
  const guest: AuthUser = {
    id: 'guest-demo',
    name: 'Guest Learner',
    email: 'guest@fluentpulse.local',
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(guest));
  return guest;
}

export function logoutUser(): void {
  localStorage.removeItem(SESSION_KEY);
}
