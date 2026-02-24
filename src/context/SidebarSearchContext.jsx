import { createContext, useContext, useState } from 'react';

const SidebarSearchContext = createContext(null);

export const useSidebarSearch = () => {
  const context = useContext(SidebarSearchContext);
  return context ?? { search: '', setSearch: () => {} };
};

export const SidebarSearchProvider = ({ children }) => {
  const [search, setSearch] = useState('');
  return (
    <SidebarSearchContext.Provider value={{ search, setSearch }}>
      {children}
    </SidebarSearchContext.Provider>
  );
};
