import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  MessageSquare,
  LogOut,
  Menu,
  X,
  LayoutList,
  BookOpen,
  List,
  Users,
  Settings,
  Store,
} from '../../icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSidebarSearch } from '../../context/SidebarSearchContext';
import { cn } from '../../utils/cn';
import { useState } from 'react';
import crownExcelLogo from '../../assets/crown_excel_logo.png';
import landscapeLogo from '../../assets/original color landscape.png';

const menuItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard', adminOnly: true },
  { path: '/carousel', icon: LayoutList, label: 'Carousel' },
  { path: '/catalogue', icon: BookOpen, label: 'Catalogue' },
  { path: '/sub-catalogue', icon: List, label: 'Sub Catalogue', adminOrEditorOnly: true },
  { path: '/products', icon: Package, label: 'Products' },
  { path: '/reviews', icon: MessageSquare, label: 'Reviews' },
  { path: '/retail-partners', icon: Store, label: 'Available At' },
  { path: '/branding', icon: Settings, label: 'Site Settings' },
  { path: '/users', icon: Users, label: 'Users', adminOnly: true },
];

export const Sidebar = () => {
  const { logout, isAdminRole, isAdmin } = useAuth();
  const { theme } = useTheme();
  const { search } = useSidebarSearch();
  const logoSrc = theme === 'light' ? landscapeLogo : crownExcelLogo;
  const [mobileOpen, setMobileOpen] = useState(false);

  const searchLower = (search || '').trim().toLowerCase();
  const visibleMenuItems = menuItems
    .filter((item) => !item.adminOnly || isAdminRole)
    .filter((item) => !item.adminOrEditorOnly || isAdmin)
    .filter((item) => !searchLower || item.label.toLowerCase().includes(searchLower));

  return (
    <>
      {/* Mobile menu button */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-md"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-40 h-screen w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-transform lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <img src={logoSrc} alt="Crown Excel" className="h-10 object-contain" />
          </div>

          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {visibleMenuItems.length === 0 ? (
              <p className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">No menu items match your search.</p>
            ) : (
              visibleMenuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                        isActive
                          ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                      )
                    }
                  >
                    {item.customIcon ? (
                      <img src={item.customIcon} alt="" className="w-5 h-5 object-contain" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                    <span>{item.label}</span>
                  </NavLink>
                );
              })
            )}
          </nav>

          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={logout}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
    </>
  );
};
