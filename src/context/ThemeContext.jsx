import { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem('theme');
    return stored || 'light';
  });

  const [rtl, setRtl] = useState(() => {
    const stored = localStorage.getItem('rtl');
    return stored === 'true';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    localStorage.setItem('rtl', rtl.toString());
  }, [rtl]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const toggleRtl = () => {
    setRtl((prev) => !prev);
  };

  return (
    <ThemeContext.Provider value={{ theme, rtl, toggleTheme, toggleRtl }}>
      {children}
    </ThemeContext.Provider>
  );
};
