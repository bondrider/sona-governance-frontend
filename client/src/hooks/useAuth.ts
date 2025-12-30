import { useState, useEffect } from 'react';

// Mock User Type
export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'gatekeeper' | 'builder';
}

// Mock Auth Hook
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate fetching user from session/local storage
    // For demo purposes, we default to 'admin' to show all features.
    // Change this to 'builder' or 'gatekeeper' to test RBAC.
    const mockUser: User = {
      id: 1,
      name: 'Demo Admin',
      email: 'admin@sona.com',
      role: 'admin' // CHANGE THIS TO TEST ROLES
    };

    setTimeout(() => {
      setUser(mockUser);
      setIsLoading(false);
    }, 500);
  }, []);

  const hasRole = (roles: User['role'][]) => {
    return user && roles.includes(user.role);
  };

  return { user, isLoading, hasRole };
}
