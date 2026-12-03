'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Regatta } from '../types';

export const DEMO_USERS: User[] = [
  {
    id: 'user-nrv',
    name: 'Max Mustermann',
    email: 'wettfahrtleiter@nrv.de',
    role: 'race_officer',
    club: 'Norddeutscher Regatta Verein',
    clubShort: 'NRV',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'user-kyc',
    name: 'Sarah Becker',
    email: 'regatta@kieler-yacht-club.de',
    role: 'race_officer',
    club: 'Kieler Yacht-Club',
    clubShort: 'KYC',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'user-byc',
    name: 'Michael Lindner',
    email: 'sportwart@byc.de',
    role: 'club_admin',
    club: 'Bayerischer Yacht-Club',
    clubShort: 'BYC',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  },
];

interface AuthContextType {
  user: User | null;
  isLoggedIn: boolean;
  login: (userId: string) => void;
  loginAsCustom: (name: string, email: string, club: string) => void;
  logout: () => void;
  canManageRegatta: (regatta: Regatta | null | undefined) => boolean;
  verifyRegattaPin: (regattaId: string, pin: string, regatta: Regatta | null) => boolean;
  isPinVerified: (regattaId: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'zail_auth_user';
const VERIFIED_PINS_KEY = 'zail_verified_pins';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [verifiedPins, setVerifiedPins] = useState<string[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(AUTH_STORAGE_KEY);
        if (stored) {
          setUser(JSON.parse(stored));
        }
        const storedPins = localStorage.getItem(VERIFIED_PINS_KEY);
        if (storedPins) {
          setVerifiedPins(JSON.parse(storedPins));
        }
      } catch (err) {
        console.warn('Error reading auth from storage:', err);
      } finally {
        setIsInitialized(true);
      }
    }
  }, []);

  const login = (userId: string) => {
    const found = DEMO_USERS.find((u) => u.id === userId);
    if (found) {
      setUser(found);
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(found));
      }
    }
  };

  const loginAsCustom = (name: string, email: string, club: string) => {
    const customUser: User = {
      id: 'user-' + Math.random().toString(36).substring(2, 9),
      name: name || 'Wettfahrtleiter',
      email: email || 'admin@segelclub.de',
      role: 'race_officer',
      club: club || 'Deutscher Segler-Verband',
      clubShort: club ? club.split(' ').map(w => w[0]).join('').toUpperCase() : 'DSV',
    };
    setUser(customUser);
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(customUser));
    }
  };

  const logout = () => {
    setUser(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const isPinVerified = (regattaId: string) => {
    return verifiedPins.includes(regattaId);
  };

  const verifyRegattaPin = (regattaId: string, pin: string, regatta: Regatta | null) => {
    if (!regatta || !regatta.accessPin) return false;
    if (pin.trim() === regatta.accessPin.trim()) {
      const nextPins = [...verifiedPins, regattaId];
      setVerifiedPins(nextPins);
      if (typeof window !== 'undefined') {
        localStorage.setItem(VERIFIED_PINS_KEY, JSON.stringify(nextPins));
      }
      return true;
    }
    return false;
  };

  const canManageRegatta = (regatta: Regatta | null | undefined): boolean => {
    if (!regatta) return false;
    // 1. If user is the organizer / creator
    if (user && user.id === regatta.organizerId) {
      return true;
    }
    // 2. If user is from the same organizer club
    if (user && user.club && regatta.organizerClub && user.club.toLowerCase() === regatta.organizerClub.toLowerCase()) {
      return true;
    }
    // 3. If committee PIN was verified for this session
    if (isPinVerified(regatta.id)) {
      return true;
    }
    return false;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: !!user,
        login,
        loginAsCustom,
        logout,
        canManageRegatta,
        verifyRegattaPin,
        isPinVerified,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
