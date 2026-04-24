import { useAuth } from '../contexts/AuthContext';
import { LogOut, Home, User, Settings, Users, Sparkles } from 'lucide-react';
import { useState } from 'react';
import AIChat from './AIChat';

interface ParentNavProps {
  currentPage: 'dashboard' | 'children' | 'groups' | 'settings';
  onPageChange: (page: 'dashboard' | 'children' | 'groups' | 'settings') => void;
}

export default function ParentNav({ currentPage, onPageChange }: ParentNavProps) {
  const { profile, signOut } = useAuth();
  const [showAIChat, setShowAIChat] = useState(false);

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
                  ? 'nav-item-active-parent'
                  : 'nav-item-inactive'
              }
              title="Обучение"
            >
              <Home className="w-5 h-5" />
              <span className="hidden md:inline">Обучение</span>
            </button>
            <button
              onClick={() => onPageChange('children')}
              className={
                currentPage === 'children'
                  ? 'nav-item-active-parent'
                  : 'nav-item-inactive'
              }
              title="Дети"
            >
              <User className="w-5 h-5" />
              <span className="hidden md:inline">Дети</span>
            </button>
            <button
              onClick={() => onPageChange('groups')}
              className={
                currentPage === 'groups'
                  ? 'nav-item-active-parent'
                  : 'nav-item-inactive'
              }
              title="Группы"
            >
              <Users className="w-5 h-5" />
              <span className="hidden md:inline">Группы</span>
            </button>
            <button
              onClick={() => onPageChange('settings')}
              className={
                currentPage === 'settings'
                  ? 'nav-item-active-parent'
                  : 'nav-item-inactive'
              }
              title="Настройки"
            >
              <Settings className="w-5 h-5" />
              <span className="hidden md:inline">Настройки</span>
            </button>
            {/* AI Chat Button */}
            <button
              onClick={() => setShowAIChat(true)}
              className="nav-item-inactive relative flex items-center gap-1"
              title="AI Ассистент"
            >
              <Sparkles className="w-5 h-5 text-purple-500" />
              <span className="hidden md:inline text-purple-600 font-semibold">AI Помощник</span>
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-purple-500 rounded-full animate-pulse" />
            </button>
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-0.5 sm:gap-3 flex-shrink-0">
            <div className="hidden lg:block text-right">
              <p className="text-sm font-bold text-gray-400">{profile?.full_name}</p>
              <p className="text-xs text-gray-300">Родитель</p>
            </div>
            <div className="w-8 h-8 sm:w-14 sm:h-14 rounded-full flex items-center justify-center font-bold text-xs sm:text-xl bg-primary-blue text-white shadow-md border-2 border-white">
              {profile?.full_name ? getInitials(profile.full_name) : 'P'}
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
      {showAIChat && <AIChat onClose={() => setShowAIChat(false)} />}
    </nav>
  );
}
