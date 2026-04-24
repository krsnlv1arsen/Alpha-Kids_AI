import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Users, BookOpen, Sparkles } from 'lucide-react';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<'teacher' | 'parent'>('parent');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { signIn, signUp } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signIn(email, password);
      } else {
        console.log('Starting signup process...');
        await signUp(email, password, fullName, role);
        console.log('Signup completed successfully');
      }
    } catch (err: any) {
      console.error('Signup error:', err);
      setError(err.message || 'Произошла ошибка');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    setLoading(true);

    try {
      await signIn(demoEmail, demoPassword);
    } catch (err: any) {
      console.error('Demo login error:', err);
      setError(err.message || 'Не удалось войти в демо-аккаунт');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-4 sm:p-6 md:p-8">
        <div className="text-center mb-6 sm:mb-8">
          <img
            src="/logo.jpg"
            alt="AlphaKids Logo"
            className="w-24 h-24 sm:w-32 sm:h-32 mx-auto mb-3 sm:mb-4 object-contain"
          />
          <h1 className="text-2xl sm:text-3xl font-logo font-bold text-gray-900 mb-2">AlphaKids</h1>
          <p className="text-sm sm:text-base text-gray-600">Связываем детские сады, учителей и родителей</p>
        </div>

        {!isLogin && (
          <div className="mb-4 sm:mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2 sm:mb-3">Я:</label>
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setRole('parent')}
                className={`flex flex-col items-center p-3 sm:p-4 rounded-lg border-2 transition-all ${
                  role === 'parent'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Users className={`w-5 h-5 sm:w-6 sm:h-6 mb-1 sm:mb-2 ${role === 'parent' ? 'text-blue-600' : 'text-gray-400'}`} />
                <span className={`text-xs sm:text-sm font-medium ${role === 'parent' ? 'text-blue-600' : 'text-gray-600'}`}>
                  Родитель
                </span>
              </button>
              <button
                type="button"
                onClick={() => setRole('teacher')}
                className={`flex flex-col items-center p-3 sm:p-4 rounded-lg border-2 transition-all ${
                  role === 'teacher'
                    ? 'border-green-600 bg-green-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <BookOpen className={`w-5 h-5 sm:w-6 sm:h-6 mb-1 sm:mb-2 ${role === 'teacher' ? 'text-green-600' : 'text-gray-400'}`} />
                <span className={`text-xs sm:text-sm font-medium ${role === 'teacher' ? 'text-green-600' : 'text-gray-600'}`}>
                  Учитель
                </span>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Полное имя</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Введите ваше полное имя"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Электронная почта</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Введите ваш email"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Введите ваш пароль"
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Пожалуйста, подождите...' : isLogin ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            {isLogin ? "Нет аккаунта? Зарегистрируйтесь" : 'Уже есть аккаунт? Войдите'}
          </button>
        </div>

        {/* Demo Accounts Section */}
        {isLogin && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-purple-600" />
              <h3 className="text-sm font-semibold text-gray-700">Попробуйте демо-аккаунты</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Teacher Demo */}
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border-2 border-green-200">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">Демо Учитель</p>
                    <p className="text-xs text-gray-600">Сара Джонсон</p>
                  </div>
                </div>
                <div className="bg-white bg-opacity-60 rounded-lg p-2 mb-3 text-xs">
                  <p className="text-gray-700 font-mono truncate">sarah.johnson@alphakids.demo</p>
                  <p className="text-gray-700 font-mono">Demo123!</p>
                </div>
                <button
                  onClick={() => handleDemoLogin('sarah.johnson@alphakids.demo', 'Demo123!')}
                  disabled={loading}
                  className="w-full bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Вход...' : 'Войти как Учитель'}
                </button>
              </div>

              {/* Parent Demo */}
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-4 border-2 border-blue-200">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">Демо Родитель</p>
                    <p className="text-xs text-gray-600">Майкл Чен</p>
                  </div>
                </div>
                <div className="bg-white bg-opacity-60 rounded-lg p-2 mb-3 text-xs">
                  <p className="text-gray-700 font-mono truncate">michael.chen@alphakids.demo</p>
                  <p className="text-gray-700 font-mono">Demo123!</p>
                </div>
                <button
                  onClick={() => handleDemoLogin('michael.chen@alphakids.demo', 'Demo123!')}
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Вход...' : 'Войти как Родитель'}
                </button>
              </div>
            </div>

            <p className="text-xs text-gray-500 text-center mt-3">
              Демо-аккаунты включают примеры данных: учеников, заданий и отзывов
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
