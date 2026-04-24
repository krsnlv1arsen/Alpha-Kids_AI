import { useAuth } from './contexts/AuthContext';
import Auth from './components/Auth';
import TeacherDashboard from './components/TeacherDashboard';
import ParentDashboard from './components/ParentDashboard';

function App() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!user || !profile) {
    return <Auth />;
  }

  if (profile.role === 'teacher') {
    return <TeacherDashboard />;
  }

  if (profile.role === 'parent') {
    return <ParentDashboard />;
  }

  return null;
}

export default App;
