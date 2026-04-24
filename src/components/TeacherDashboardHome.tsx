import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Users, BookOpen, CheckCircle, Clock, TrendingUp, Award, AlertCircle } from 'lucide-react';

export default function TeacherDashboardHome() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({
    totalGroups: 0,
    totalStudents: 0,
    totalAssignments: 0,
    submittedAssignments: 0,
    toCheckAssignments: 0,
    notSubmittedAssignments: 0,
    gradedAssignments: 0,
    recentActivity: [] as any[],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      // Get groups
      const { data: groupsData } = await supabase
        .from('groups')
        .select('id')
        .eq('teacher_id', profile?.id);

      const groupIds = groupsData?.map(g => g.id) || [];

      // Get students
      const { data: studentsData } = await supabase
        .from('children')
        .select('id')
        .in('group_id', groupIds);

      // Get assignments
      const { data: assignmentsData } = await supabase
        .from('assignments')
        .select('id, title, created_at, due_date')
        .eq('teacher_id', profile?.id)
        .order('created_at', { ascending: false });

      const assignmentIds = assignmentsData?.map(a => a.id) || [];

      // Get submissions
      const { data: submissionsData } = await supabase
        .from('assignment_submissions')
        .select('id, assignment_id, child_id')
        .in('assignment_id', assignmentIds);

      // Get feedback
      const { data: feedbackData } = await supabase
        .from('assignment_feedback')
        .select('id, assignment_id, child_id')
        .in('assignment_id', assignmentIds);

      // Calculate stats
      const totalAssignments = assignmentsData?.length || 0;
      const totalStudents = studentsData?.length || 0;
      const submittedCount = submissionsData?.length || 0;
      const gradedCount = feedbackData?.length || 0;
      const toCheckCount = submittedCount - gradedCount; // Submitted but not graded
      const notSubmittedCount = (totalAssignments * totalStudents) - submittedCount;

      setStats({
        totalGroups: groupsData?.length || 0,
        totalStudents,
        totalAssignments,
        submittedAssignments: submittedCount,
        toCheckAssignments: toCheckCount > 0 ? toCheckCount : 0,
        notSubmittedAssignments: notSubmittedCount > 0 ? notSubmittedCount : 0,
        gradedAssignments: gradedCount,
        recentActivity: assignmentsData?.slice(0, 5) || [],
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-600">Загрузка...</div>;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-xl shadow-lg p-4 sm:p-6 md:p-8 text-white">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-2">Добро пожаловать, {profile?.full_name}!</h1>
        <p className="text-sm sm:text-base text-green-100">Вот что происходит с вашими классами сегодня</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
        {/* Total Groups */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 sm:p-4 md:p-6">
          <div className="flex items-center justify-between mb-2 sm:mb-4">
            <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-blue-600" />
            </div>
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
          </div>
          <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{stats.totalGroups}</h3>
          <p className="text-xs sm:text-sm text-gray-600">Всего групп</p>
        </div>

        {/* Total Students */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 sm:p-4 md:p-6">
          <div className="flex items-center justify-between mb-2 sm:mb-4">
            <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <Users className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-green-600" />
            </div>
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
          </div>
          <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{stats.totalStudents}</h3>
          <p className="text-xs sm:text-sm text-gray-600">Всего учеников</p>
        </div>

        {/* Total Assignments */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 sm:p-4 md:p-6">
          <div className="flex items-center justify-between mb-2 sm:mb-4">
            <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-purple-600" />
            </div>
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
          </div>
          <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{stats.totalAssignments}</h3>
          <p className="text-xs sm:text-sm text-gray-600">Всего заданий</p>
        </div>

        {/* Graded */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 sm:p-4 md:p-6">
          <div className="flex items-center justify-between mb-2 sm:mb-4">
            <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <Award className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-green-600" />
            </div>
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
          </div>
          <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{stats.gradedAssignments}</h3>
          <p className="text-xs sm:text-sm text-gray-600">Оценённые работы</p>
        </div>
      </div>

      {/* Submission Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
        <div className="bg-white rounded-xl shadow-sm border-2 border-orange-300 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <h4 className="text-2xl font-bold text-orange-600">{stats.toCheckAssignments}</h4>
              <p className="text-sm font-semibold text-gray-700">К проверке ✓</p>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-orange-600 h-3 rounded-full"
              style={{
                width: `${stats.submittedAssignments > 0 ? (stats.toCheckAssignments / stats.submittedAssignments) * 100 : 0}%`
              }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">Работы, ожидающие вашей проверки</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h4 className="text-lg font-semibold text-gray-900">{stats.gradedAssignments}</h4>
              <p className="text-sm text-gray-600">Оценено</p>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full"
              style={{
                width: `${stats.submittedAssignments > 0 ? (stats.gradedAssignments / stats.submittedAssignments) * 100 : 0}%`
              }}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h4 className="text-lg font-semibold text-gray-900">{stats.notSubmittedAssignments}</h4>
              <p className="text-sm text-gray-600">Не отправлено</p>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-amber-600 h-2 rounded-full"
              style={{
                width: `${stats.totalAssignments > 0 ? (stats.notSubmittedAssignments / (stats.totalAssignments * stats.totalStudents)) * 100 : 0}%`
              }}
            />
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Недавние задания</h3>
        {stats.recentActivity.length === 0 ? (
          <div className="text-center py-8">
            <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">Пока нет заданий</p>
            <p className="text-sm text-gray-500 mt-1">Создайте своё первое задание, чтобы начать</p>
          </div>
        ) : (
          <div className="space-y-3">
            {stats.recentActivity.map((assignment) => (
              <div
                key={assignment.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">{assignment.title}</h4>
                    <p className="text-sm text-gray-500">
                      Created {new Date(assignment.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {assignment.due_date && (
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-700">Срок сдачи</p>
                    <p className="text-sm text-gray-500">
                      {new Date(assignment.due_date).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-xl border border-blue-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Быстрые подсказки</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-gray-900">Проверить работы</h4>
              <p className="text-sm text-gray-600">Нажмите на иконку глаза в заданиях, чтобы просмотреть и оценить работы учеников</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-green-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-gray-900">Управление группами</h4>
              <p className="text-sm text-gray-600">Добавляйте или удаляйте учеников из ваших групп в любое время</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

