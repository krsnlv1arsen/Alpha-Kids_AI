import { useAuth } from '../contexts/AuthContext';
import { LogOut, Home, BookOpen, Settings, Users } from 'lucide-react';

interface TeacherNavProps {
  currentPage: 'dashboard' | 'groups' | 'assignments' | 'settings';
  onPageChange: (page: 'dashboard' | 'groups' | 'assignments' | 'settings') => void;
}

export default function TeacherNav({ currentPage, onPageChange }: TeacherNavProps) {
  const { profile, signOut } = useAuth();

  // Get user initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <nav className="bg-white border-b-2 border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-1 sm:px-4 lg:px-8">
        <div className="flex justify-between items-center h-16 sm:h-20">
          {/* Logo */}
          <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
            <img
              src="/logo.jpg"
              alt="AlphaKids Logo"
              className="w-8 h-8 sm:w-12 sm:h-12 object-contain"
            />
            <h1 className="text-base sm:text-2xl font-logo font-extrabold text-gray-800">
              AlphaKids
            </h1>
          </div>

          {/* Navigation Items */}
          <div className="flex gap-0.5 sm:gap-2 flex-1 justify-center">
            <button
              onClick={() => onPageChange('dashboard')}
              className={
                currentPage === 'dashboard'
                  ? 'nav-item-active-teacher'
                  : 'nav-item-inactive'
              }
              title="Панель"
            >
              <Home className="w-5 h-5" />
              <span className="hidden md:inline">Панель</span>
            </button>
            <button
              onClick={() => onPageChange('groups')}
              className={
                currentPage === 'groups'
                  ? 'nav-item-active-teacher'
                  : 'nav-item-inactive'
              }
              title="Группы"
            >
              <Users className="w-5 h-5" />
              <span className="hidden md:inline">Группы</span>
            </button>
            <button
              onClick={() => onPageChange('assignments')}
              className={
                currentPage === 'assignments'
                  ? 'nav-item-active-teacher'
                  : 'nav-item-inactive'
              }
              title="Задания"
            >
              <BookOpen className="w-5 h-5" />
              <span className="hidden md:inline">Задания</span>
            </button>
            <button
              onClick={() => onPageChange('settings')}
              className={
                currentPage === 'settings'
                  ? 'nav-item-active-teacher'
                  : 'nav-item-inactive'
              }
              title="Настройки"
            >
              <Settings className="w-5 h-5" />
              <span className="hidden md:inline">Настройки</span>
            </button>
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-0.5 sm:gap-3 flex-shrink-0">
            <div className="hidden lg:block text-right">
              <p className="text-sm font-bold text-gray-400">{profile?.full_name}</p>
              <p className="text-xs text-gray-300">Учитель</p>
            </div>
            <div className="w-8 h-8 sm:w-14 sm:h-14 rounded-full flex items-center justify-center font-bold text-xs sm:text-xl bg-success text-white shadow-md border-2 border-white">
              {profile?.full_name ? getInitials(profile.full_name) : 'T'}
            </div>
            <button
              onClick={signOut}
              className="p-1 sm:p-2 rounded-xl text-gray-300 hover:text-error hover:bg-red-50 transition-all duration-200"
              title="Выйти"
            >
              <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
