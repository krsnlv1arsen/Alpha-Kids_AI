import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Group, Child, Assignment, AssignmentRecipient } from '../lib/supabase';
import { Plus, Trash2, MessageSquare, X, Eye, Search, Filter } from 'lucide-react';
import TeacherAssignmentView from './TeacherAssignmentView';

interface AssignmentWithDetails extends Assignment {
  recipients?: AssignmentRecipient[];
  feedback_count?: number;
  submissions_count?: number;
  needs_feedback_count?: number;
}

interface GroupWithChildren extends Group {
  children: Child[];
}

export default function TeacherAssignments() {
  const { profile } = useAuth();
  const [groups, setGroups] = useState<GroupWithChildren[]>([]);
  const [assignments, setAssignments] = useState<AssignmentWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<AssignmentWithDetails | null>(null);
  const [feedbackChildId, setFeedbackChildId] = useState<string>('');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [viewingAssignment, setViewingAssignment] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGroup, setFilterGroup] = useState<string>('all');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assignment_type: 'text' as 'text' | 'video' | 'activity',
    content_url: '',
    due_date: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      await Promise.all([loadGroups(), loadAssignments()]);
    } finally {
      setLoading(false);
    }
  };

  const loadGroups = async () => {
    try {
      const { data: groupsData, error: groupsError } = await supabase
        .from('groups')
        .select('*')
        .eq('teacher_id', profile?.id)
        .order('created_at', { ascending: false });

      if (groupsError) throw groupsError;

      if (groupsData && groupsData.length > 0) {
        const { data: childrenData, error: childrenError } = await supabase
          .from('children')
          .select('*')
          .in(
            'group_id',
            groupsData.map(g => g.id)
          );

        if (childrenError) throw childrenError;

        const groupsWithChildren = groupsData.map(g => ({
          ...g,
          children: childrenData?.filter(c => c.group_id === g.id) || [],
        }));

        setGroups(groupsWithChildren);
      }
    } catch (error) {
      console.error('Error loading groups:', error);
    }
  };

  const loadAssignments = async () => {
    try {
      const { data: assignmentsData, error: assignmentsError } = await supabase
        .from('assignments')
        .select('*')
        .eq('teacher_id', profile?.id)
        .order('created_at', { ascending: false });

      if (assignmentsError) throw assignmentsError;

      if (assignmentsData && assignmentsData.length > 0) {
        const { data: recipientsData } = await supabase
          .from('assignment_recipients')
          .select('*')
          .in(
            'assignment_id',
            assignmentsData.map(a => a.id)
          );

        const { data: feedbackData } = await supabase
          .from('assignment_feedback')
          .select('*')
          .in(
            'assignment_id',
            assignmentsData.map(a => a.id)
          );

        const { data: submissionsData } = await supabase
          .from('assignment_submissions')
          .select('*')
          .in(
            'assignment_id',
            assignmentsData.map(a => a.id)
          );

        const assignmentsWithDetails = assignmentsData.map(a => {
          const submissions = submissionsData?.filter(s => s.assignment_id === a.id) || [];
          const feedbacks = feedbackData?.filter(f => f.assignment_id === a.id) || [];

          // Calculate submissions that need feedback (submitted but no feedback yet)
          const needsFeedback = submissions.filter(sub =>
            !feedbacks.some(fb => fb.child_id === sub.child_id)
          );

          return {
            ...a,
            recipients: recipientsData?.filter(r => r.assignment_id === a.id) || [],
            feedback_count: feedbacks.length,
            submissions_count: submissions.length,
            needs_feedback_count: needsFeedback.length,
          };
        });

        setAssignments(assignmentsWithDetails);
      }
    } catch (error) {
      console.error('Error loading assignments:', error);
    }
  };

  const createAssignment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedGroup || selectedStudents.length === 0) {
      alert('Пожалуйста, выберите группу и хотя бы одного ученика');
      return;
    }

    try {
      const { data: assignmentData, error: assignmentError } = await supabase
        .from('assignments')
        .insert({
          teacher_id: profile?.id,
          group_id: selectedGroup,
          title: formData.title,
          description: formData.description,
          assignment_type: formData.assignment_type,
          content_url: formData.content_url || null,
          due_date: formData.due_date || null,
        })
        .select()
        .single();

      if (assignmentError) throw assignmentError;

      const recipients = selectedStudents.map(childId => ({
        assignment_id: assignmentData.id,
        child_id: childId,
      }));

      const { error: recipientsError } = await supabase
        .from('assignment_recipients')
        .insert(recipients);

      if (recipientsError) throw recipientsError;

      resetForm();
      setShowCreateModal(false);
      loadAssignments();
    } catch (error: any) {
      console.error('Error creating assignment:', error);
      alert('Failed to create assignment: ' + error.message);
    }
  };

  const deleteAssignment = async (assignmentId: string) => {
    if (!confirm('Вы уверены, что хотите удалить это задание?')) return;

    try {
      const { error } = await supabase
        .from('assignments')
        .delete()
        .eq('id', assignmentId);

      if (error) throw error;
      loadAssignments();
    } catch (error: any) {
      console.error('Error deleting assignment:', error);
      alert('Failed to delete assignment: ' + error.message);
    }
  };

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment || !feedbackChildId) return;

    setFeedbackLoading(true);

    try {
      const { error } = await supabase
        .from('assignment_feedback')
        .insert({
          assignment_id: selectedAssignment.id,
          child_id: feedbackChildId,
          teacher_id: profile?.id,
          feedback_text: feedbackText,
          rating: feedbackRating,
        });

      if (error) throw error;

      setFeedbackText('');
      setFeedbackRating(5);
      setFeedbackChildId('');
      setShowFeedbackModal(false);
      loadAssignments();
    } catch (error: any) {
      console.error('Error submitting feedback:', error);
      alert('Failed to submit feedback: ' + error.message);
    } finally {
      setFeedbackLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      assignment_type: 'text',
      content_url: '',
      due_date: '',
    });
    setSelectedGroup('');
    setSelectedStudents([]);
  };

  const toggleStudent = (childId: string) => {
    if (selectedStudents.includes(childId)) {
      setSelectedStudents(selectedStudents.filter(id => id !== childId));
    } else {
      setSelectedStudents([...selectedStudents, childId]);
    }
  };

  const getGroupName = (groupId: string) => {
    return groups.find(g => g.id === groupId)?.name || 'Unknown';
  };

  const getChildName = (childId: string) => {
    for (const group of groups) {
      const child = group.children.find(c => c.id === childId);
      if (child) return `${child.first_name} ${child.last_name}`;
    }
    return 'Unknown';
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-600">Загрузка...</div>;
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-4 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Задания</h2>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-green-600 text-white px-3 py-2 sm:px-4 sm:py-2 rounded-lg hover:bg-green-700 transition-colors text-sm sm:text-base min-h-[44px] w-full sm:w-auto justify-center"
        >
          <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
          Создать задание
        </button>
      </div>

      {/* Search and Filter */}
      {assignments.length > 0 && (
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row gap-2 sm:gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Поиск заданий..."
              className="w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-2.5 sm:py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base min-h-[44px]"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
            <select
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              className="flex-1 sm:flex-none px-3 sm:px-4 py-2.5 sm:py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base min-h-[44px]"
            >
              <option value="all">Все группы</option>
              {groups.map(group => (
                <option key={group.id} value={group.id}>{group.name}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {assignments.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <p className="text-gray-600 mb-6">Пока нет созданных заданий</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Создать задание
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {assignments
            .filter(assignment => {
              const matchesSearch = searchTerm === '' ||
                assignment.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                assignment.description.toLowerCase().includes(searchTerm.toLowerCase());

              const matchesGroup = filterGroup === 'all' || assignment.group_id === filterGroup;

              return matchesSearch && matchesGroup;
            })
            .map((assignment) => (
            <div
              key={assignment.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5 md:p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
                <div className="flex-1 w-full sm:w-auto min-w-0">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">{assignment.title}</h3>
                  <p className="text-sm sm:text-base text-gray-600 mb-3 line-clamp-2">{assignment.description}</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-0.5 sm:px-3 sm:py-1 bg-blue-100 text-blue-600 rounded-full text-xs sm:text-sm">
                      {assignment.assignment_type}
                    </span>
                    <span className="px-2 py-0.5 sm:px-3 sm:py-1 bg-gray-100 text-gray-600 rounded-full text-xs sm:text-sm truncate max-w-[150px]">
                      {getGroupName(assignment.group_id)}
                    </span>
                    {assignment.due_date && (
                      <span className="px-2 py-0.5 sm:px-3 sm:py-1 bg-orange-100 text-orange-600 rounded-full text-xs sm:text-sm">
                        Срок: {new Date(assignment.due_date).toLocaleDateString('ru-RU')}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 sm:mt-3 text-xs sm:text-sm text-gray-500">
                    {assignment.recipients?.length} {assignment.recipients?.length === 1 ? 'ученик' : assignment.recipients?.length < 5 ? 'ученика' : 'учеников'} • {assignment.feedback_count} отзывов
                  </div>
                </div>
                <div className="flex gap-2 w-full sm:w-auto sm:ml-4 justify-end">
                  <button
                    onClick={() => setViewingAssignment(assignment)}
                    className="relative p-2 sm:p-2.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Просмотр ответов"
                  >
                    <Eye className="w-5 h-5" />
                    {assignment.needs_feedback_count && assignment.needs_feedback_count > 0 && (
                      <span className="absolute -top-1 -right-1 bg-error text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5 shadow-md">
                        {assignment.needs_feedback_count > 99 ? '99+' : assignment.needs_feedback_count}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setSelectedAssignment(assignment);
                      setShowFeedbackModal(true);
                    }}
                    className="p-2 sm:p-2.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Добавить отзыв"
                  >
                    <MessageSquare className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => deleteAssignment(assignment.id)}
                    className="p-2 sm:p-2.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Удалить"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 sm:p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-4 sm:p-6 max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg sm:text-xl font-bold text-gray-900">Создать задание</h3>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600 p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={createAssignment} className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Группа</label>
                <select
                  value={selectedGroup}
                  onChange={(e) => {
                    setSelectedGroup(e.target.value);
                    setSelectedStudents([]);
                  }}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="">Выберите группу</option>
                  {groups.map(g => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedGroup && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ученики</label>
                  <div className="border border-gray-300 rounded-lg p-4 max-h-48 overflow-y-auto space-y-2">
                    {groups
                      .find(g => g.id === selectedGroup)
                      ?.children.map(child => (
                        <label key={child.id} className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedStudents.includes(child.id)}
                            onChange={() => toggleStudent(child.id)}
                            className="rounded border-gray-300"
                          />
                          <span className="text-gray-700">
                            {child.first_name} {child.last_name}
                          </span>
                        </label>
                      ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Название</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Название задания"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Описание</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Опишите задание..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Тип</label>
                <select
                  value={formData.assignment_type}
                  onChange={(e) => setFormData({ ...formData, assignment_type: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="text">Текст</option>
                  <option value="video">Видео</option>
                  <option value="activity">Активность</option>
                </select>
              </div>

              {(formData.assignment_type === 'video' || formData.assignment_type === 'activity') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ссылка на контент</label>
                  <input
                    type="url"
                    value={formData.content_url}
                    onChange={(e) => setFormData({ ...formData, content_url: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="https://..."
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Срок сдачи</label>
                <input
                  type="datetime-local"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div className="flex gap-2 sm:gap-3 pt-3 sm:pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  className="flex-1 px-3 py-2.5 sm:px-4 sm:py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm sm:text-base min-h-[44px]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-2.5 sm:px-4 sm:py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm sm:text-base min-h-[44px]"
                >
                  Создать
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showFeedbackModal && selectedAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Добавить отзыв</h3>
              <button
                onClick={() => {
                  setShowFeedbackModal(false);
                  setFeedbackText('');
                  setFeedbackRating(5);
                  setFeedbackChildId('');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submitFeedback} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Ученик</label>
                <select
                  value={feedbackChildId}
                  onChange={(e) => setFeedbackChildId(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="">Выберите ученика</option>
                  {selectedAssignment.recipients?.map(recipient => (
                    <option key={recipient.child_id} value={recipient.child_id}>
                      {getChildName(recipient.child_id)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Отзыв</label>
                <textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  required
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Напишите ваш отзыв..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Рейтинг</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map(rate => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setFeedbackRating(rate)}
                      className={`flex-1 py-2 rounded-lg text-xl font-bold transition-colors ${
                        feedbackRating === rate
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {rate}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowFeedbackModal(false);
                    setFeedbackText('');
                    setFeedbackRating(5);
                    setFeedbackChildId('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={feedbackLoading}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {feedbackLoading ? 'Сохранение...' : 'Отправить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingAssignment && (
        <TeacherAssignmentView
          assignment={viewingAssignment}
          onClose={() => setViewingAssignment(null)}
          onUpdate={loadAssignments}
        />
      )}
    </div>
  );
}
