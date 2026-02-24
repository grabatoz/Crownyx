import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Toaster } from 'react-hot-toast';
import { SidebarSearchProvider } from '../../context/SidebarSearchContext';

export const Layout = ({ children }) => {
  return (
    <SidebarSearchProvider>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Sidebar />
        <div className="lg:ml-64">
          <Header />
          <main className="p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
        <Toaster position="top-right" />
      </div>
    </SidebarSearchProvider>
  );
};
