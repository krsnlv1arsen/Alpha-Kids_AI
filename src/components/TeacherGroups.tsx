import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Group, Child } from '../lib/supabase';
import { Plus, Copy, Check, Users, Edit, Trash2, X, UserMinus } from 'lucide-react';

interface GroupWithStudents extends Group {
  students: Child[];
}

export default function TeacherGroups() {
  const { profile } = useAuth();
  const [groups, setGroups] = useState<GroupWithStudents[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [managingGroup, setManagingGroup] = useState<GroupWithStudents | null>(null);
  const [editingGroupName, setEditingGroupName] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);

  useEffect(() => {
    loadGroups();
  }, []);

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

        const groupsWithStudents = groupsData.map(g => ({
          ...g,
          students: childrenData?.filter(c => c.group_id === g.id) || [],
        }));

        setGroups(groupsWithStudents);
      }
    } catch (error) {
      console.error('Error loading groups:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateJoinCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const createGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);

    try {
      const joinCode = generateJoinCode();
      const { error } = await supabase
        .from('groups')
        .insert({
          name: newGroupName,
          teacher_id: profile?.id,
          join_code: joinCode,
        });

      if (error) throw error;

      setNewGroupName('');
      setShowCreateModal(false);
      loadGroups();
    } catch (error: any) {
      console.error('Error creating group:', error);
      alert('Не удалось создать группу: ' + error.message);
    } finally {
      setCreating(false);
    }
  };

  const copyJoinCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const openManageModal = (group: GroupWithStudents) => {
    setManagingGroup(group);
    setEditingGroupName(group.name);
    setIsEditingName(false);
  };

  const closeManageModal = () => {
    setManagingGroup(null);
    setEditingGroupName('');
    setIsEditingName(false);
  };

  const updateGroupName = async () => {
    if (!managingGroup || !editingGroupName.trim()) return;

    try {
      const { error } = await supabase
        .from('groups')
        .update({ name: editingGroupName })
        .eq('id', managingGroup.id);

      if (error) throw error;

      setIsEditingName(false);
      loadGroups();
      setManagingGroup({ ...managingGroup, name: editingGroupName });
    } catch (error: any) {
      console.error('Error updating group name:', error);
      alert('Не удалось обновить название группы: ' + error.message);
    }
  };

  const removeStudentFromGroup = async (studentId: string) => {
    if (!confirm('Вы уверены, что хотите удалить этого ребенка из группы?')) return;

    try {
      const { error } = await supabase
        .from('children')
        .update({ group_id: null })
        .eq('id', studentId);

      if (error) throw error;

      loadGroups();
      if (managingGroup) {
        const updatedStudents = managingGroup.students.filter(s => s.id !== studentId);
        setManagingGroup({ ...managingGroup, students: updatedStudents });
      }
    } catch (error: any) {
      console.error('Error removing student:', error);
      alert('Не удалось удалить ребенка: ' + error.message);
    }
  };

  const deleteGroup = async (groupId: string) => {
    if (!confirm('Вы уверены, что хотите удалить эту группу? Дети будут удалены из группы, но не удалены из системы.')) return;

    try {
      // First, remove all students from the group
      const { error: updateError } = await supabase
        .from('children')
        .update({ group_id: null })
        .eq('group_id', groupId);

      if (updateError) throw updateError;

      // Then delete the group
      const { error: deleteError } = await supabase
        .from('groups')
        .delete()
        .eq('id', groupId);

      if (deleteError) throw deleteError;

      closeManageModal();
      loadGroups();
    } catch (error: any) {
      console.error('Error deleting group:', error);
      alert('Не удалось удалить группу: ' + error.message);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-600">Загрузка...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Мои группы</h2>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Создать группу
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Пока нет групп</h3>
          <p className="text-gray-600 mb-6">Создайте свою первую группу, чтобы начать управлять учениками</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Создать группу
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map((group) => (
            <div
              key={group.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">{group.name}</h3>
                  <p className="text-sm text-gray-500">
                    {group.students.length} {group.students.length === 1 ? 'ребенок' : group.students.length < 5 ? 'ребенка' : 'детей'}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-green-600" />
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Код группы</p>
                    <p className="text-2xl font-bold text-gray-900 tracking-wider">{group.join_code}</p>
                  </div>
                  <button
                    onClick={() => copyJoinCode(group.join_code)}
                    className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                    title="Copy code"
                  >
                    {copiedCode === group.join_code ? (
                      <Check className="w-5 h-5 text-green-600" />
                    ) : (
                      <Copy className="w-5 h-5 text-gray-600" />
                    )}
                  </button>
                </div>
              </div>

              {group.students.length > 0 && (
                <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2 font-medium">Дети:</p>
                  <ul className="space-y-1">
                    {group.students.slice(0, 3).map(student => (
                      <li key={student.id} className="text-xs text-gray-700">
                        {student.first_name} {student.last_name}
                      </li>
                    ))}
                    {group.students.length > 3 && (
                      <li className="text-xs text-gray-500">+{group.students.length - 3} ещё</li>
                    )}
                  </ul>
                </div>
              )}

              <button
                onClick={() => openManageModal(group)}
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Управление группой
              </button>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Создать новую группу</h3>
            <form onSubmit={createGroup}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Название группы
                </label>
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="например, Утренний класс А"
                  autoFocus
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setNewGroupName('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {creating ? 'Создание...' : 'Создать'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {managingGroup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
              <div className="flex-1">
                {isEditingName ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editingGroupName}
                      onChange={(e) => setEditingGroupName(e.target.value)}
                      className="text-2xl font-bold text-gray-900 border-b-2 border-blue-500 focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={updateGroupName}
                      className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      <Check className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => {
                        setIsEditingName(false);
                        setEditingGroupName(managingGroup.name);
                      }}
                      className="p-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <h3 className="text-2xl font-bold text-gray-900">{managingGroup.name}</h3>
                    <button
                      onClick={() => setIsEditingName(true)}
                      className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      title="Rename group"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                  </div>
                )}
                <p className="text-sm text-gray-500 mt-1">
                  {managingGroup.students.length} {managingGroup.students.length === 1 ? 'ребенок' : managingGroup.students.length < 5 ? 'ребенка' : 'детей'}
                </p>
              </div>
              <button
                onClick={closeManageModal}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Join Code */}
              <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4">
                <p className="text-sm font-semibold text-gray-700 mb-2">Код группы</p>
                <div className="flex items-center justify-between">
                  <p className="text-3xl font-bold text-gray-900 tracking-wider">{managingGroup.join_code}</p>
                  <button
                    onClick={() => copyJoinCode(managingGroup.join_code)}
                    className="p-3 bg-white hover:bg-gray-100 rounded-lg transition-colors shadow-sm"
                    title="Copy code"
                  >
                    {copiedCode === managingGroup.join_code ? (
                      <Check className="w-5 h-5 text-green-600" />
                    ) : (
                      <Copy className="w-5 h-5 text-gray-600" />
                    )}
                  </button>
                </div>
              </div>

              {/* Students List */}
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Дети в этой группе</h4>
                {managingGroup.students.length === 0 ? (
                  <div className="bg-gray-50 rounded-lg p-8 text-center">
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-600">В этой группе пока нет детей</p>
                    <p className="text-sm text-gray-500 mt-1">Поделитесь кодом группы с родителями, чтобы добавить детей</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {managingGroup.students.map((student) => (
                      <div
                        key={student.id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <Users className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">
                              {student.first_name} {student.last_name}
                            </p>
                            {(student as any).birth_year && (
                              <p className="text-sm text-gray-500">
                                Возраст: {new Date().getFullYear() - (student as any).birth_year}
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => removeStudentFromGroup(student.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Remove from group"
                        >
                          <UserMinus className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Danger Zone */}
              <div className="border-t border-gray-200 pt-6">
                <h4 className="text-lg font-semibold text-red-600 mb-3">Опасная зона</h4>
                <button
                  onClick={() => deleteGroup(managingGroup.id)}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                  Удалить группу
                </button>
                <p className="text-sm text-gray-500 mt-2">
                  Это удалит всех детей из группы и удалит её навсегда.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
