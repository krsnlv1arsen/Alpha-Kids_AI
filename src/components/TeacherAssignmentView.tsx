import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X, User, Calendar, FileText, Image as ImageIcon, Video, Star, CheckCircle, Clock, AlertCircle, Search, Eye } from 'lucide-react';

interface TeacherAssignmentViewProps {
  assignment: any;
  onClose: () => void;
  onUpdate: () => void;
}

export default function TeacherAssignmentView({ assignment, onClose, onUpdate }: TeacherAssignmentViewProps) {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [givingFeedback, setGivingFeedback] = useState<string | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [rating, setRating] = useState(5);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'tocheck' | 'notsubmitted' | 'graded'>('all');
  const [viewingMedia, setViewingMedia] = useState<{url: string, type: 'photo' | 'video'} | null>(null);

  useEffect(() => {
    loadSubmissions();
  }, [assignment.id]);

  const loadSubmissions = async () => {
    try {
      // Get all children in the group
      const { data: childrenData, error: childrenError } = await supabase
        .from('children')
        .select('*')
        .eq('group_id', assignment.group_id);

      if (childrenError) throw childrenError;

      // Get submissions for this assignment
      const { data: submissionsData, error: submissionsError } = await supabase
        .from('assignment_submissions')
        .select('*')
        .eq('assignment_id', assignment.id);

      if (submissionsError) throw submissionsError;

      // Get existing feedback
      const { data: feedbackData, error: feedbackError } = await supabase
        .from('assignment_feedback')
        .select('*')
        .eq('assignment_id', assignment.id);

      if (feedbackError) throw feedbackError;

      // Combine data
      const childrenWithSubmissions = childrenData?.map(child => ({
        ...child,
        submission: submissionsData?.find(s => s.child_id === child.id),
        feedback: feedbackData?.find(f => f.child_id === child.id),
      })) || [];

      setSubmissions(childrenWithSubmissions);
    } catch (error) {
      console.error('Error loading submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const submitFeedback = async (childId: string) => {
    try {
      const { error } = await supabase
        .from('assignment_feedback')
        .upsert({
          assignment_id: assignment.id,
          child_id: childId,
          teacher_id: assignment.teacher_id,
          feedback_text: feedbackText,
          rating: rating,
        });

      if (error) throw error;

      setGivingFeedback(null);
      setFeedbackText('');
      setRating(5);
      loadSubmissions();
      onUpdate();
      alert('Отзыв успешно отправлен!');
    } catch (error: any) {
      console.error('Error submitting feedback:', error);
      alert('Не удалось отправить отзыв: ' + error.message);
    }
  };

  const getSubmissionIcon = (type: string) => {
    switch (type) {
      case 'photo':
        return <ImageIcon className="w-5 h-5" />;
      case 'video':
        return <Video className="w-5 h-5" />;
      default:
        return <FileText className="w-5 h-5" />;
    }
  };

  const getStats = () => {
    const total = submissions.length;
    const submitted = submissions.filter(s => s.submission).length;
    const graded = submissions.filter(s => s.feedback).length;
    const toCheck = submissions.filter(s => s.submission && !s.feedback).length; // Submitted but not graded
    const notSubmitted = total - submitted;

    const now = new Date();
    const dueDate = assignment.due_date ? new Date(assignment.due_date) : null;
    const overdue = dueDate && now > dueDate ? notSubmitted : 0;

    return { total, submitted, graded, toCheck, notSubmitted, overdue };
  };

  const filteredSubmissions = submissions.filter(child => {
    // Search filter
    const matchesSearch = searchTerm === '' ||
      `${child.first_name} ${child.last_name}`.toLowerCase().includes(searchTerm.toLowerCase());

    // Status filter
    let matchesStatus = true;
    if (filterStatus === 'tocheck') {
      matchesStatus = !!child.submission && !child.feedback; // Submitted but not graded
    } else if (filterStatus === 'notsubmitted') {
      matchesStatus = !child.submission; // Not submitted yet
    } else if (filterStatus === 'graded') {
      matchesStatus = !!child.feedback; // Already graded
    }

    return matchesSearch && matchesStatus;
  });

  const stats = getStats();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 sm:p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-6xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-green-600 text-white p-3 sm:p-4 md:p-6">
          <div className="flex items-start justify-between mb-3 sm:mb-4">
            <div className="flex-1 pr-2">
              <h3 className="text-lg sm:text-xl md:text-2xl font-bold">{assignment.title}</h3>
              <p className="text-xs sm:text-sm text-blue-100 mt-1 line-clamp-2">{assignment.description}</p>
              {assignment.due_date && (
                <div className="flex items-center gap-2 mt-2 text-xs sm:text-sm">
                  <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span className="truncate">Срок: {new Date(assignment.due_date).toLocaleString('ru-RU')}</span>
                </div>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-1.5 sm:p-2 text-white hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors flex-shrink-0"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 sm:gap-3">
            <div className="bg-white bg-opacity-20 rounded-lg p-2 sm:p-3">
              <div className="text-lg sm:text-xl md:text-2xl font-bold">{stats.total}</div>
              <div className="text-xs sm:text-sm text-blue-100">Всего учеников</div>
            </div>
            <div className="bg-orange-500 bg-opacity-40 rounded-lg p-2 sm:p-3 border-2 border-orange-300">
              <div className="text-xl sm:text-2xl md:text-3xl font-bold">{stats.toCheck}</div>
              <div className="text-xs sm:text-sm font-semibold text-white">К проверке ✓</div>
            </div>
            <div className="bg-green-500 bg-opacity-30 rounded-lg p-2 sm:p-3">
              <div className="text-lg sm:text-xl md:text-2xl font-bold">{stats.graded}</div>
              <div className="text-xs sm:text-sm text-blue-100">Оценено</div>
            </div>
            <div className="bg-yellow-500 bg-opacity-30 rounded-lg p-2 sm:p-3">
              <div className="text-lg sm:text-xl md:text-2xl font-bold">{stats.notSubmitted}</div>
              <div className="text-xs sm:text-sm text-blue-100">Не отправлено</div>
            </div>
            {stats.overdue > 0 && (
              <div className="bg-red-500 bg-opacity-30 rounded-lg p-2 sm:p-3">
                <div className="text-lg sm:text-xl md:text-2xl font-bold">{stats.overdue}</div>
                <div className="text-xs sm:text-sm text-blue-100">Просрочено</div>
              </div>
            )}
          </div>
        </div>

        {/* Search and Filter */}
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Поиск учеников..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setFilterStatus('all')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filterStatus === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Все ({stats.total})
              </button>
              <button
                onClick={() => setFilterStatus('tocheck')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors border-2 ${
                  filterStatus === 'tocheck'
                    ? 'bg-orange-600 text-white border-orange-700'
                    : 'bg-white text-orange-700 border-orange-300 hover:bg-orange-50'
                }`}
              >
                ✓ К проверке ({stats.toCheck})
              </button>
              <button
                onClick={() => setFilterStatus('graded')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filterStatus === 'graded'
                    ? 'bg-green-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Оценено ({stats.graded})
              </button>
              <button
                onClick={() => setFilterStatus('notsubmitted')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filterStatus === 'notsubmitted'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Не отправлено ({stats.notSubmitted})
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6">
          {loading ? (
            <div className="text-center py-8 sm:py-12 text-gray-600 text-sm sm:text-base">Загрузка ответов...</div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="text-center py-8 sm:py-12">
              <User className="w-12 h-12 sm:w-16 sm:h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-sm sm:text-base text-gray-600">
                {searchTerm || filterStatus !== 'all'
                  ? 'Нет учеников, соответствующих вашим фильтрам'
                  : 'В этой группе пока нет учеников'}
              </p>
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {filteredSubmissions.map((child) => (
                <div
                  key={child.id}
                  className={`border rounded-lg p-3 sm:p-4 ${
                    child.feedback
                      ? 'bg-green-50 border-green-200'
                      : child.submission
                      ? 'bg-blue-50 border-blue-200'
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  {/* Student Info */}
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm sm:text-base text-gray-900 truncate">
                          {child.first_name} {child.last_name}
                        </h4>
                        {child.birth_year && (
                          <p className="text-xs sm:text-sm text-gray-500">
                            Возраст: {new Date().getFullYear() - child.birth_year}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {child.feedback ? (
                        <div className="flex items-center gap-1 sm:gap-2">
                          <span className="text-xs sm:text-sm font-semibold text-green-700 hidden sm:inline">Оценено</span>
                          <span className="px-1.5 py-0.5 sm:px-2 sm:py-1 bg-green-600 text-white rounded-md text-xs sm:text-sm font-bold">
                            {child.feedback.rating}/5
                          </span>
                        </div>
                      ) : child.submission ? (
                        <span className="text-xs sm:text-sm font-semibold text-blue-700">Отправлено</span>
                      ) : (
                        <span className="text-xs sm:text-sm font-semibold text-gray-500">Не отправлено</span>
                      )}
                    </div>
                  </div>

                  {/* Submission */}
                  {child.submission && (
                    <div className="bg-white rounded-lg p-4 mb-3">
                      <div className="flex items-center gap-2 mb-2">
                        {getSubmissionIcon(child.submission.submission_type)}
                        <span className="text-sm font-medium text-gray-700 capitalize">
                          {child.submission.submission_type === 'text' ? 'Текстовый ответ' : child.submission.submission_type === 'photo' ? 'Фото ответ' : 'Видео ответ'}
                        </span>
                        <span className="text-xs text-gray-500 ml-auto">
                          {new Date(child.submission.submitted_at).toLocaleString('ru-RU')}
                        </span>
                      </div>

                      {child.submission.submission_text && (
                        <p className="text-gray-900 mb-2">{child.submission.submission_text}</p>
                      )}

                      {child.submission.submission_url && (
                        <div className="mt-2">
                          {child.submission.submission_type === 'photo' ? (
                            <div
                              className="relative cursor-pointer group"
                              onClick={() => setViewingMedia({url: child.submission.submission_url, type: 'photo'})}
                            >
                              <img
                                src={child.submission.submission_url}
                                alt="Ответ"
                                className="w-full max-h-96 object-contain rounded-lg border-2 border-gray-200 hover:border-primary-blue transition-all"
                              />
                              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 rounded-lg transition-all flex items-center justify-center">
                                <Eye className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            </div>
                          ) : child.submission.submission_type === 'video' ? (
                            <div
                              className="relative cursor-pointer group"
                              onClick={() => setViewingMedia({url: child.submission.submission_url, type: 'video'})}
                            >
                              <video
                                src={child.submission.submission_url}
                                className="w-full max-h-96 object-contain rounded-lg border-2 border-gray-200 hover:border-primary-blue transition-all"
                              />
                              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 rounded-lg transition-all flex items-center justify-center">
                                <Eye className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            </div>
                          ) : (
                            <a
                              href={child.submission.submission_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-primary-blue hover:underline font-medium"
                            >
                              <Eye className="w-4 h-4" />
                              Просмотреть файл
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Feedback Section */}
                  {child.feedback ? (
                    <div className="bg-green-100 rounded-lg p-3">
                      <p className="text-sm font-medium text-gray-700 mb-1">Ваш отзыв:</p>
                      <p className="text-gray-900">{child.feedback.feedback_text}</p>
                      <p className="text-xs text-gray-600 mt-2">
                        Дано {new Date(child.feedback.created_at).toLocaleDateString('ru-RU')}
                      </p>
                    </div>
                  ) : child.submission ? (
                    givingFeedback === child.id ? (
                      <div className="bg-white rounded-lg p-4 space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Рейтинг
                          </label>
                          <div className="flex gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                className={`p-2 rounded-lg transition-colors ${
                                  star <= rating ? 'text-yellow-500' : 'text-gray-300'
                                }`}
                              >
                                <Star className="w-6 h-6 fill-current" />
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Отзыв
                          </label>
                          <textarea
                            value={feedbackText}
                            onChange={(e) => setFeedbackText(e.target.value)}
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="Напишите ваш отзыв..."
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setGivingFeedback(null)}
                            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                          >
                            Отмена
                          </button>
                          <button
                            onClick={() => submitFeedback(child.id)}
                            className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                          >
                            Отправить отзыв
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setGivingFeedback(child.id)}
                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Дать отзыв
                      </button>
                    )
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Full-screen Media Viewer */}
      {viewingMedia && (
        <div
          className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
          onClick={() => setViewingMedia(null)}
        >
          <button
            onClick={() => setViewingMedia(null)}
            className="absolute top-4 right-4 p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white transition-all"
          >
            <X className="w-8 h-8" />
          </button>
          <div className="max-w-7xl max-h-full" onClick={(e) => e.stopPropagation()}>
            {viewingMedia.type === 'photo' ? (
              <img
                src={viewingMedia.url}
                alt="Полноразмерный ответ"
                className="max-w-full max-h-[90vh] object-contain rounded-lg"
              />
            ) : (
              <video
                src={viewingMedia.url}
                controls
                autoPlay
                className="max-w-full max-h-[90vh] object-contain rounded-lg"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

