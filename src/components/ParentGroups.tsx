import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Group, Child } from '../lib/supabase';
import { Users, Baby, Calendar, User, BookOpen, LogOut, Plus, X } from 'lucide-react';

interface GroupWithChildren extends Group {
  children: Child[];
  teacher?: {
    full_name: string;
    email: string;
  };
  childrenCount?: number;
}

export default function ParentGroups() {
  const { profile } = useAuth();
  const [groups, setGroups] = useState<GroupWithChildren[]>([]);
  const [loading, setLoading] = useState(true);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [selectedChildId, setSelectedChildId] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const [allChildren, setAllChildren] = useState<Child[]>([]);

  useEffect(() => {
    loadGroups();
  }, []);

  const loadGroups = async () => {
    try {
      // Get all children of this parent
      const { data: allChildrenData, error: allChildrenError } = await supabase
        .from('children')
        .select('*')
        .eq('parent_id', profile?.id);

      if (allChildrenError) throw allChildrenError;

      setAllChildren(allChildrenData || []);

      // Filter children with groups
      const childrenData = allChildrenData?.filter((c: any) => c.group_id && c.group_id !== 'default') || [];

      if (!childrenData || childrenData.length === 0) {
        setGroups([]);
        setLoading(false);
        return;
      }

      // Get unique group IDs
      const groupIds = [...new Set(childrenData.map((c: any) => c.group_id))];

      // Get groups data
      const { data: groupsData, error: groupsError } = await supabase
        .from('groups')
        .select('*, profiles!groups_teacher_id_fkey(full_name, email)')
        .in('id', groupIds);

      if (groupsError) throw groupsError;

      // Get all children in these groups (to show total count)
      const { data: allGroupChildren, error: allGroupChildrenError } = await supabase
        .from('children')
        .select('*')
        .in('group_id', groupIds);

      if (allGroupChildrenError) throw allGroupChildrenError;

      // Combine data
      const groupsWithDetails = groupsData?.map((group: any) => ({
        ...group,
        teacher: group.profiles,
        children: childrenData.filter((c: any) => c.group_id === group.id),
        childrenCount: allGroupChildren?.filter((c: any) => c.group_id === group.id).length || 0,
      })) || [];

      setGroups(groupsWithDetails);
    } catch (error) {
      console.error('Error loading groups:', error);
    } finally {
      setLoading(false);
    }
  };

  const leaveGroup = async (childId: string, groupName: string) => {
    if (!confirm(`Вы уверены, что хотите удалить вашего ребенка из группы ${groupName}?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('children')
        .update({ group_id: null })
        .eq('id', childId);

      if (error) throw error;

      await loadGroups();
    } catch (error) {
      console.error('Error leaving group:', error);
      alert('Не удалось покинуть группу. Пожалуйста, попробуйте снова.');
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
        setError('Неверный код группы. Пожалуйста, проверьте и попробуйте снова.');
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
      await loadGroups();
    } catch (error: any) {
      console.error('Error joining group:', error);
      setError(error.message || 'Не удалось присоединиться к группе');
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-600">Загрузка...</div>;
  }

  const childrenWithoutGroup = allChildren.filter(c => !c.group_id || c.group_id === 'default');

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Мои группы</h2>
          <p className="text-gray-600 mt-1">Группы, в которых зарегистрированы ваши дети</p>
        </div>
        {childrenWithoutGroup.length > 0 && (
          <button
            onClick={() => setShowJoinModal(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors min-h-[44px]"
          >
            <Plus className="w-5 h-5" />
            Присоединиться к группе
          </button>
        )}
      </div>

      {groups.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Пока нет групп</h3>
          <p className="text-gray-600 mb-6">
            Ваши дети ещё не присоединились ни к одной группе. Используйте код от учителя вашего ребёнка, чтобы присоединиться к группе.
          </p>
          {childrenWithoutGroup.length > 0 && (
            <button
              onClick={() => setShowJoinModal(true)}
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Присоединиться к группе
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {groups.map((group) => (
            <div
              key={group.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
            >
              {/* Group Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-1">{group.name}</h3>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Calendar className="w-4 h-4" />
                    <span>Присоединились {new Date(group.created_at).toLocaleDateString('ru-RU')}</span>
                  </div>
                </div>
                <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Users className="w-7 h-7 text-blue-600" />
                </div>
              </div>

              {/* Join Code */}
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Код группы</p>
                    <p className="text-xl font-bold text-gray-900 tracking-wider">{group.join_code}</p>
                  </div>
                </div>
              </div>

              {/* Teacher Info */}
              {group.teacher && (
                <div className="mb-4 p-3 bg-green-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-1 font-medium">Учитель</p>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-green-600" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{group.teacher.full_name}</p>
                      <p className="text-xs text-gray-600">{group.teacher.email}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* My Children in this Group */}
              <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-gray-600 mb-2 font-medium">Мои дети в этой группе</p>
                <div className="space-y-2">
                  {group.children.map((child) => (
                    <div key={child.id} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Baby className="w-4 h-4 text-blue-600" />
                        <span className="text-sm text-gray-900">
                          {child.first_name} {child.last_name}
                        </span>
                      </div>
                      <button
                        onClick={() => leaveGroup(child.id, group.name)}
                        className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                        title="Покинуть группу"
                      >
                        <LogOut className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Group Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Users className="w-4 h-4 text-gray-600" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{group.childrenCount}</p>
                  <p className="text-xs text-gray-600">Всего учеников</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Baby className="w-4 h-4 text-gray-600" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{group.children.length}</p>
                  <p className="text-xs text-gray-600">Мои дети</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Join Group Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Присоединиться к группе</h3>
              <button
                onClick={() => {
                  setShowJoinModal(false);
                  setJoinCode('');
                  setSelectedChildId('');
                  setError('');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-600 mb-6">
              Введите код, предоставленный учителем вашего ребёнка
            </p>
            <form onSubmit={joinGroup} className="space-y-4">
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
                  {childrenWithoutGroup.map((child) => (
                    <option key={child.id} value={child.id}>
                      {child.first_name} {child.last_name}
                    </option>
                  ))}
                </select>
              </div>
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
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent uppercase text-center text-2xl tracking-widest font-bold"
                  placeholder="ABC123"
                />
              </div>
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}
              <div className="flex gap-3">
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
    </div>
  );
}

