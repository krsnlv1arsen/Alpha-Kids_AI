import { useState } from 'react';
import TeacherNav from './TeacherNav';
import TeacherDashboardHome from './TeacherDashboardHome';
import TeacherGroups from './TeacherGroups';
import TeacherAssignments from './TeacherAssignments';
import TeacherSettings from './TeacherSettings';

type PageType = 'dashboard' | 'groups' | 'assignments' | 'settings';

export default function TeacherDashboard() {
  const [currentPage, setCurrentPage] = useState<PageType>('dashboard');

  return (
    <div className="min-h-screen bg-gray-50">
      <TeacherNav currentPage={currentPage} onPageChange={setCurrentPage} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentPage === 'dashboard' && <TeacherDashboardHome />}
        {currentPage === 'groups' && <TeacherGroups />}
        {currentPage === 'assignments' && <TeacherAssignments />}
        {currentPage === 'settings' && <TeacherSettings />}
      </main>
    </div>
  );
}
