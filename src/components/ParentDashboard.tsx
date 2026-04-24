import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Child, Group, Assignment, AssignmentFeedback, AssignmentSubmission } from '../lib/supabase';
import { Baby, Plus, Users, BookOpen, Clock, AlertCircle, CheckCircle, User, Mail, Calendar, Upload, FileText, Image, Video } from 'lucide-react';
import ParentNav from './ParentNav';
import ParentChildren from './ParentChildren';
import ParentGroups from './ParentGroups';
import ParentSettings from './ParentSettings';

interface ChildWithGroup extends Child {
  group?: Group;
}

interface AssignmentWithFeedback {
  id: string;
  title: string;
  description: string;
  assignment_type: string;
  due_date: string;
  group_id: string;
  feedback?: AssignmentFeedback[];
  teacher?: any;
}

type PageType = 'dashboard' | 'children' | 'groups' | 'settings';

const getTimeRemaining = (dueDate: string | null | undefined) => {
  if (!dueDate) return null;

  const now = new Date();
  const due = new Date(dueDate);
  const diff = due.getTime() - now.getTime();

  if (diff < 0) return { text: 'Просрочено', color: 'text-red-600', bgColor: 'bg-red-50', isOverdue: true };

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  if (days > 7) {
    return { text: `Осталось ${days} дней`, color: 'text-green-600', bgColor: 'bg-green-50', isOverdue: false };
  } else if (days > 2) {
    return { text: `Осталось ${days} дней`, color: 'text-blue-600', bgColor: 'bg-blue-50', isOverdue: false };
  } else if (days > 0) {
    return { text: `Осталось ${days} ${days === 1 ? 'день' : 'дня'}`, color: 'text-amber-600', bgColor: 'bg-amber-50', isOverdue: false };
  } else if (hours > 0) {
    return { text: `Осталось ${hours} ${hours === 1 ? 'час' : 'часов'}`, color: 'text-red-600', bgColor: 'bg-red-50', isOverdue: false };
  } else {
    return { text: 'Скоро срок', color: 'text-red-600', bgColor: 'bg-red-50', isOverdue: false };
  }
};

const getAssignmentTypeIcon = (type: string) => {
  switch (type) {
    case 'video':
      return '🎥';
    case 'activity':
      return '🎨';
    case 'text':
    default:
      return '📝';
  }
};

export default function ParentDashboard() {
  const { profile } = useAuth();
  const [currentPage, setCurrentPage] = useState<PageType>('dashboard');
  const [children, setChildren] = useState<ChildWithGroup[]>([]);
  const [assignments, setAssignments] = useState<AssignmentWithFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [selectedChildId, setSelectedChildId] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submittingAssignment, setSubmittingAssignment] = useState<any>(null);
  const [submittingChild, setSubmittingChild] = useState<any>(null);
  const [submissionType, setSubmissionType] = useState<'text' | 'photo' | 'video'>('text');
  const [submissionText, setSubmissionText] = useState('');
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (currentPage === 'dashboard') {
      console.log('Dashboard page active, reloading data...');
      loadChildren();
      loadAssignments();
    }
  }, [currentPage]);

  const loadData = async () => {
    try {
      await Promise.all([loadChildren(), loadAssignments()]);
    } finally {
      setLoading(false);
    }
  };

  const loadChildren = async () => {
    try {
      const { data: childrenData, error: childrenError } = await supabase
        .from('children')
        .select('*')
        .order('created_at', { ascending: false });

      if (childrenError) throw childrenError;

      console.log('Loaded children count:', childrenData?.length || 0);

      if (childrenData && childrenData.length > 0) {
        const groupIds = [...new Set(childrenData.map((c: any) => c.group_id).filter(id => id !== null && id !== 'default'))];

        if (groupIds.length > 0) {
          const { data: groupsData, error: groupsError } = await supabase
            .from('groups')
            .select('*')
            .in('id', groupIds);

          if (groupsError) throw groupsError;

          const childrenWithGroups = childrenData.map((child: any) => ({
            ...child,
            group: groupsData?.find((g: any) => g.id === child.group_id),
          }));

          setChildren(childrenWithGroups);
        } else {
          setChildren(childrenData);
        }
      } else {
        setChildren([]);
      }
    } catch (error) {
      console.error('Error loading children:', error);
      setChildren([]);
    }
  };

  const loadAssignments = async () => {
    try {
      const { data: childrenData } = await supabase
        .from('children')
        .select('id, group_id, first_name, last_name');

      if (!childrenData || childrenData.length === 0) {
        setAssignments([]);
        return;
      }

      const childIds = childrenData.map(c => c.id);
      const groupIds = [...new Set(childrenData.map(c => c.group_id).filter(id => id !== null && id !== 'default'))];

      if (groupIds.length === 0) {
        setAssignments([]);
        return;
      }

      const { data: assignmentsData, error: assignmentsError } = await supabase
        .from('assignments')
        .select('*, groups(name), profiles!assignments_teacher_id_fkey(full_name, email)')
        .in('group_id', groupIds)
        .order('created_at', { ascending: false });

      if (assignmentsError) throw assignmentsError;

      if (assignmentsData && assignmentsData.length > 0) {
        const assignmentIds = assignmentsData.map(a => a.id);

        const { data: feedbackData } = await supabase
          .from('assignment_feedback')
          .select('*')
          .in('assignment_id', assignmentIds)
          .in('child_id', childIds);

        const { data: submissionsData } = await supabase
          .from('assignment_submissions')
          .select('*')
          .in('assignment_id', assignmentIds)
          .in('child_id', childIds);

        const assignmentsWithFeedback = assignmentsData.map((a: any) => {
          const assignedChildren = childrenData.filter(c => c.group_id === a.group_id);
          const childrenWithFeedback = assignedChildren.map(child => ({
            ...child,
            feedback: feedbackData?.find(f => f.assignment_id === a.id && f.child_id === child.id),
            submission: submissionsData?.find(s => s.assignment_id === a.id && s.child_id === child.id),
          }));

          return {
            ...a,
            teacher: a.profiles,
            group: a.groups,
            children: childrenWithFeedback,
            feedback: feedbackData?.filter(f => f.assignment_id === a.id && childIds.includes(f.child_id)) || [],
          };
        });

        setAssignments(assignmentsWithFeedback);
      } else {
        setAssignments([]);
      }
    } catch (error) {
      console.error('Error loading assignments:', error);
    }
  };

  const joinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setJoining(true);

    try {
      if (!selectedChildId) {
        setError('Пожалуйста, выберите ребёнка');
        setJoining(false);
        return;
      }

      const { data: group, error: groupError } = await supabase
        .from('groups')
        .select('*')
        .eq('join_code', joinCode.toUpperCase())
        .maybeSingle();

      if (groupError) throw groupError;

      if (!group) {
        setError('Неверный код. Пожалуйста, проверьте и попробуйте снова.');
        setJoining(false);
        return;
      }

      const { error: updateError } = await supabase
        .from('children')
        .update({ group_id: group.id })
        .eq('id', selectedChildId);

      if (updateError) throw updateError;

      setJoinCode('');
      setSelectedChildId('');
      setShowJoinModal(false);
      loadData();
    } catch (error: any) {
      console.error('Error joining group:', error);
      setError(error.message || 'Не удалось присоединиться к группе');
    } finally {
      setJoining(false);
    }
  };

  const openSubmitModal = (assignment: any, child: any) => {
    setSubmittingAssignment(assignment);
    setSubmittingChild(child);
    setSubmissionType(assignment.assignment_type === 'video' ? 'video' : assignment.assignment_type === 'activity' ? 'photo' : 'text');
    setSubmissionText('');
    setSubmissionFile(null);
    setShowSubmitModal(true);
  };

  const closeSubmitModal = () => {
    setShowSubmitModal(false);
    setSubmittingAssignment(null);
    setSubmittingChild(null);
    setSubmissionText('');
    setSubmissionFile(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSubmissionFile(file);
    }
  };

  const submitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      let submissionUrl = null;

      // Convert file to base64 if present
      if (submissionFile) {
        const reader = new FileReader();
        submissionUrl = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(submissionFile);
        });
      }

      // Insert or update submission
      const { error: submissionError } = await supabase
        .from('assignment_submissions')
        .upsert({
          assignment_id: submittingAssignment.id,
          child_id: submittingChild.id,
          submission_type: submissionType,
          submission_text: submissionText || null,
          submission_url: submissionUrl,
        });

      if (submissionError) throw submissionError;

      closeSubmitModal();
      loadAssignments();
      alert('Задание успешно отправлено!');
    } catch (error: any) {
      console.error('Error submitting assignment:', error);
      alert('Не удалось отправить задание: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <ParentNav currentPage={currentPage} onPageChange={setCurrentPage} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentPage === 'dashboard' && (
          <div>
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900">Панель управления</h2>
              {children.length > 0 && children.some(child => !child.group_id || child.group_id === 'default') && (
                <button
                  onClick={() => setShowJoinModal(true)}
                  className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Присоединиться к группе
                </button>
              )}
            </div>

            {loading ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
                <p className="text-gray-600">Загрузка...</p>
              </div>
            ) : children.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
                <Baby className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Добро пожаловать в Alpha Kids!</h3>
                <p className="text-gray-600 mb-6">
                  Сначала добавьте профиль вашего ребёнка. Затем вы сможете присоединиться к группе, используя код от учителя.
                </p>
                <button
                  onClick={() => setCurrentPage('children')}
                  className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Добавить ребёнка
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Мои дети</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {children.map((child) => (
                      <div
                        key={child.id}
                        className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center gap-4 mb-4">
                          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                            {(child as any).photo_url ? (
                              <img src={(child as any).photo_url} alt={child.first_name} className="w-full h-full object-cover" />
                            ) : (
                              <Baby className="w-8 h-8 text-gray-400" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-semibold text-gray-900 mb-1">
                              {child.first_name} {child.last_name}
                            </h3>
                            {child.group ? (
                              <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 px-2 py-1 rounded-md w-fit">
                                <Users className="w-4 h-4" />
                                <span className="font-medium">{child.group.name}</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 px-2 py-1 rounded-md w-fit">
                                <span className="font-medium">Не в группе</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {assignments.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Задания и домашняя работа</h3>
                    <div className="space-y-4">
                      {assignments.map((assignment) => {
                        const timeRemaining = getTimeRemaining(assignment.due_date);

                        return (
                          <div
                            key={assignment.id}
                            className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                          >
                            {/* Assignment Header */}
                            <div className="p-6 pb-4">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex-1">
                                  <div className="flex items-center gap-3 mb-2">
                                    <span className="text-2xl">{getAssignmentTypeIcon(assignment.assignment_type)}</span>
                                    <div>
                                      <h4 className="text-xl font-bold text-gray-900">{assignment.title}</h4>
                                      <p className="text-sm text-gray-500">{assignment.group?.name || 'Группа'}</p>
                                    </div>
                                  </div>
                                </div>
                                {timeRemaining && (
                                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${timeRemaining.bgColor}`}>
                                    <Clock className={`w-4 h-4 ${timeRemaining.color}`} />
                                    <span className={`text-sm font-semibold ${timeRemaining.color}`}>
                                      {timeRemaining.text}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Description */}
                              <p className="text-gray-700 mb-4">{assignment.description}</p>

                              {/* Assignment Details */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                                <div className="flex items-center gap-2 text-sm">
                                  <span className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg font-medium capitalize">
                                    {assignment.assignment_type}
                                  </span>
                                </div>
                                {assignment.due_date && (
                                  <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <Calendar className="w-4 h-4" />
                                    <span>Срок: {new Date(assignment.due_date).toLocaleDateString('ru-RU', {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}</span>
                                  </div>
                                )}
                              </div>

                              {/* Teacher Info */}
                              {assignment.teacher && (
                                <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-4 mb-4">
                                  <p className="text-xs font-semibold text-gray-600 mb-2">НАЗНАЧИЛ</p>
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                                      <User className="w-5 h-5 text-white" />
                                    </div>
                                    <div>
                                      <p className="font-semibold text-gray-900">{assignment.teacher.full_name}</p>
                                      <div className="flex items-center gap-1 text-sm text-gray-600">
                                        <Mail className="w-3 h-3" />
                                        <span>{assignment.teacher.email}</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Children Status */}
                              {assignment.children && assignment.children.length > 0 && (
                                <div className="space-y-2">
                                  <p className="text-sm font-semibold text-gray-700">Мои дети:</p>
                                  {assignment.children.map((child: any) => (
                                    <div
                                      key={child.id}
                                      className={`p-3 rounded-lg border ${
                                        child.feedback
                                          ? 'bg-green-50 border-green-200'
                                          : child.submission
                                          ? 'bg-blue-50 border-blue-200'
                                          : 'bg-amber-50 border-amber-200'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                          <Baby className={`w-4 h-4 ${
                                            child.feedback ? 'text-green-600' : child.submission ? 'text-blue-600' : 'text-amber-600'
                                          }`} />
                                          <span className="font-medium text-gray-900">
                                            {child.first_name} {child.last_name}
                                          </span>
                                        </div>
                                        {child.feedback ? (
                                          <div className="flex items-center gap-2">
                                            <CheckCircle className="w-5 h-5 text-green-600" />
                                            <span className="text-sm font-semibold text-green-700">Оценено</span>
                                            {child.feedback.rating && (
                                              <span className="ml-2 px-2 py-1 bg-green-600 text-white rounded-md text-sm font-bold">
                                                {child.feedback.rating}/5
                                              </span>
                                            )}
                                          </div>
                                        ) : child.submission ? (
                                          <div className="flex items-center gap-2">
                                            <CheckCircle className="w-5 h-5 text-blue-600" />
                                            <span className="text-sm font-semibold text-blue-700">Отправлено</span>
                                          </div>
                                        ) : (
                                          <button
                                            onClick={() => openSubmitModal(assignment, child)}
                                            className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                                          >
                                            <Upload className="w-4 h-4" />
                                            Отправить
                                          </button>
                                        )}
                                      </div>
                                      {child.submission && !child.feedback && (
                                        <div className="text-xs text-blue-600 mt-1">
                                          Отправлено {new Date(child.submission.submitted_at).toLocaleDateString('ru-RU')} - Ожидание отзыва учителя
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Feedback Section */}
                            {assignment.feedback && assignment.feedback.length > 0 && (
                              <div className="bg-gray-50 p-4 border-t border-gray-200">
                                <p className="text-sm font-semibold text-gray-700 mb-3">Отзыв учителя</p>
                                <div className="space-y-2">
                                  {assignment.feedback.map((fb: any) => (
                                    <div key={fb.id} className="bg-white rounded-lg p-3 border border-gray-200">
                                      <div className="flex items-start justify-between mb-2">
                                        <p className="text-sm text-gray-900">{fb.feedback_text}</p>
                                        {fb.rating && (
                                          <span className="ml-2 px-2 py-1 bg-green-600 text-white rounded-md text-sm font-bold">
                                            {fb.rating}/5
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs text-gray-500">
                                        {new Date(fb.created_at).toLocaleDateString('ru-RU')}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {currentPage === 'children' && <ParentChildren />}

        {currentPage === 'groups' && <ParentGroups />}

        {currentPage === 'settings' && <ParentSettings />}
      </main>

      {showJoinModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Присоединиться к группе</h3>
            <p className="text-gray-600 mb-6">
              Введите код, предоставленный учителем вашего ребёнка
            </p>
            <form onSubmit={joinGroup} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Код группы
                </label>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  required
                  maxLength={6}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-2xl font-bold tracking-wider uppercase"
                  placeholder="ABC123"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Выберите ребёнка
                </label>
                <select
                  value={selectedChildId}
                  onChange={(e) => setSelectedChildId(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Выберите ребёнка</option>
                  {children.filter(child => !child.group_id).map((child) => (
                    <option key={child.id} value={child.id}>
                      {child.first_name} {child.last_name}
                    </option>
                  ))}
                </select>
                {children.filter(child => !child.group_id).length === 0 && (
                  <p className="text-sm text-amber-600 mt-2">
                    Все ваши дети уже в группах
                  </p>
                )}
              </div>

              {error && (
                <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowJoinModal(false);
                    setJoinCode('');
                    setSelectedChildId('');
                    setError('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={joining}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {joining ? 'Присоединение...' : 'Присоединиться'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSubmitModal && submittingAssignment && submittingChild && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Отправить задание</h3>
            <p className="text-gray-600 mb-1">{submittingAssignment.title}</p>
            <p className="text-sm text-gray-500 mb-6">
              Для: {submittingChild.first_name} {submittingChild.last_name}
            </p>

            <form onSubmit={submitAssignment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Тип ответа
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSubmissionType('text')}
                    className={`p-3 rounded-lg border-2 transition-colors ${
                      submissionType === 'text'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <FileText className={`w-6 h-6 mx-auto mb-1 ${
                      submissionType === 'text' ? 'text-blue-600' : 'text-gray-600'
                    }`} />
                    <span className="text-xs font-medium">Текст</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmissionType('photo')}
                    className={`p-3 rounded-lg border-2 transition-colors ${
                      submissionType === 'photo'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Image className={`w-6 h-6 mx-auto mb-1 ${
                      submissionType === 'photo' ? 'text-blue-600' : 'text-gray-600'
                    }`} />
                    <span className="text-xs font-medium">Фото</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmissionType('video')}
                    className={`p-3 rounded-lg border-2 transition-colors ${
                      submissionType === 'video'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Video className={`w-6 h-6 mx-auto mb-1 ${
                      submissionType === 'video' ? 'text-blue-600' : 'text-gray-600'
                    }`} />
                    <span className="text-xs font-medium">Видео</span>
                  </button>
                </div>
              </div>

              {submissionType === 'text' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Ваш ответ
                  </label>
                  <textarea
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    required
                    rows={6}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Введите ваш ответ здесь..."
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Загрузить {submissionType === 'photo' ? 'фото' : 'видео'}
                  </label>
                  <input
                    type="file"
                    accept={submissionType === 'photo' ? 'image/*' : 'video/*'}
                    onChange={handleFileChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {submissionFile && (
                    <p className="text-sm text-gray-600 mt-2">
                      Выбрано: {submissionFile.name}
                    </p>
                  )}
                  <div className="mt-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Добавить заметку (необязательно)
                    </label>
                    <textarea
                      value={submissionText}
                      onChange={(e) => setSubmissionText(e.target.value)}
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Добавьте дополнительные заметки..."
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeSubmitModal}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Отправка...' : 'Отправить задание'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
