import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../services/firebase';
import {
  DEMO_USER,
  isDemoMode,
  enableDemoMode,
  disableDemoMode
} from '../services/demoDataService';

const AuthContext = createContext();
export { AuthContext };

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => (isDemoMode() ? DEMO_USER : null));
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [isDemo, setIsDemo] = useState(() => isDemoMode());
  const [loading, setLoading] = useState(() => !isDemoMode() && isFirebaseConfigured);

  useEffect(() => {
    if (isDemoMode()) {
      setUser(DEMO_USER);
      setIsDemo(true);
      setLoading(false);
      return;
    }

    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (isDemoMode()) {
        setUser(DEMO_USER);
        setIsDemo(true);
        setLoading(false);
        return;
      }

      setFirebaseUser(currentUser);

      if (currentUser) {
        try {
          const userDocRef = doc(db, 'usuarios', currentUser.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            if (userData.ativo !== false) {
              setUser({
                id: currentUser.uid,
                uid: currentUser.uid,
                email: currentUser.email,
                ...userData
              });
            } else {
              await signOut(auth);
              setUser(null);
            }
          } else {
            setUser({
              id: currentUser.uid,
              uid: currentUser.uid,
              email: currentUser.email,
              nome: currentUser.displayName || currentUser.email.split('@')[0],
              tipo: 'admin_geral',
              ativo: true
            });
          }
        } catch (error) {
          console.error('Erro ao buscar dados do perfil do usuário:', error);
          setUser({
            id: currentUser.uid,
            uid: currentUser.uid,
            email: currentUser.email,
            nome: currentUser.displayName || currentUser.email,
            tipo: 'admin_geral',
            ativo: true
          });
        }
      } else {
        setUser(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Login de Administradores e Técnicos via Firebase Auth
  const login = async (email, senha) => {
    if (!isFirebaseConfigured || !auth) {
      return {
        success: false,
        error: 'Firebase não configurado neste ambiente. Use o botão "Entrar em Modo Demo" abaixo.'
      };
    }

    try {
      disableDemoMode();
      setIsDemo(false);

      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), senha);
      const currentUser = userCredential.user;

      const userDocRef = doc(db, 'usuarios', currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        if (userData.ativo === false) {
          await signOut(auth);
          return {
            success: false,
            error: 'Usuário desativado pelo administrador.'
          };
        }
        setUser({
          id: currentUser.uid,
          uid: currentUser.uid,
          email: currentUser.email,
          ...userData
        });
      } else {
        setUser({
          id: currentUser.uid,
          uid: currentUser.uid,
          email: currentUser.email,
          nome: currentUser.displayName || currentUser.email.split('@')[0],
          tipo: 'admin_geral',
          ativo: true
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Erro ao realizar login:', error);
      let errorMsg = 'Erro ao realizar login. Verifique suas credenciais.';

      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        errorMsg = 'E-mail ou senha incorretos.';
      } else if (error.code === 'auth/invalid-email') {
        errorMsg = 'Formato de e-mail inválido.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMsg = 'Muitas tentativas sem sucesso. Tente novamente mais tarde.';
      }

      return {
        success: false,
        error: errorMsg
      };
    }
  };

  // Entrada instantânea no Modo Demo (Portfólio)
  const loginDemo = () => {
    enableDemoMode();
    setIsDemo(true);
    setUser(DEMO_USER);
    setLoading(false);
    return { success: true };
  };

  // Logout
  const logout = async () => {
    try {
      disableDemoMode();
      setIsDemo(false);
      if (auth && auth.currentUser) {
        await signOut(auth);
      }
      setUser(null);
      setFirebaseUser(null);
    } catch (error) {
      console.error('Erro ao deslogar:', error);
    }
  };

  const refreshToken = async () => {
    if (isDemo) return true;
    if (auth && auth.currentUser) {
      await auth.currentUser.getIdToken(true);
      return true;
    }
    return false;
  };

  const isAuthenticated = () => {
    if (isDemo && !!user) return true;
    return !!user && !!auth?.currentUser;
  };

  const hasRole = (role) => {
    return user?.tipo === role;
  };

  const isAdmin = () => {
    return user?.tipo === 'admin_geral';
  };

  const isTecnico = () => {
    return user?.tipo === 'tecnico_apoio' || user?.tipo === 'admin_geral';
  };

  const value = {
    user,
    firebaseUser,
    isDemo,
    loading,
    login,
    loginDemo,
    logout,
    refreshToken,
    isAuthenticated,
    hasRole,
    isAdmin,
    isTecnico
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
