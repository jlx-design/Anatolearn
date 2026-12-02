import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from './components/ProtectedRoute';
import { Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { BASE_PATH } from '@/api/supabaseClient';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AppLayout from './components/layout/AppLayout';
import AdminGate from './components/layout/AdminGate';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import Landing from './pages/Landing';
import Appearance from './pages/Appearance';
import Home from './pages/Home';
import Library from './pages/Library';
import ImageStudy from './pages/ImageStudy';
import Lab from './pages/Lab';
import Steeplechase from './pages/Steeplechase';
import Exams from './pages/Exams';
import ExamRunner from './pages/ExamRunner';
import AttemptReview from './pages/AttemptReview';
import AiTutor from './pages/AiTutor';
import Progress from './pages/Progress';
import Profile from './pages/Profile';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminVerify from './pages/AdminVerify';
import AdminNotes from './pages/admin/AdminNotes';
import AdminImages from './pages/admin/AdminImages';
import AdminImports from './pages/admin/AdminImports';
import AdminPinGenerator from './pages/admin/AdminPinGenerator';
import AdminQuestions from './pages/admin/AdminQuestions';
import AdminStations from './pages/admin/AdminStations';
import AdminExams from './pages/admin/AdminExams';
import AdminStudents from './pages/admin/AdminStudents';
import AdminSettings from './pages/admin/AdminSettings';


const APP_NAME = 'JLn Anatolearn';
const PAGE_TITLES = [
  ['/library', 'Specimen Library'], ['/steeplechase', 'Steeplechase'], ['/exams', 'Exams'],
  ['/exam/', 'Exam'], ['/practice/', 'Practice'], ['/attempt/', 'Results'], ['/tutor', 'AI Tutor'],
  ['/progress', 'Progress'], ['/profile', 'Profile'], ['/appearance', 'Appearance'], ['/admin', 'Admin'],
  ['/login', 'Sign in'], ['/register', 'Create account'], ['/forgot-password', 'Reset password'],
  ['/reset-password', 'Reset password'], ['/lab', 'Lab'],
];

function TabTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const hit = PAGE_TITLES.find(([prefix]) => pathname.startsWith(prefix));
    const set = () => { document.title = hit ? `${hit[1]} · ${APP_NAME}` : APP_NAME; };
    set();
    const t = setTimeout(set, 800);
    return () => clearTimeout(t);
  }, [pathname]);
  return null;
}

const AuthenticatedApp = () => {
  const { isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/admin/verify" element={<AdminVerify />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/welcome" element={<Landing />} />

      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/welcome" replace />} />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:imageId" element={<ImageStudy />} />
          <Route path="/lab" element={<Lab />} />
          <Route path="/steeplechase" element={<Steeplechase />} />
          <Route path="/exams" element={<Exams />} />
          <Route path="/exam/:examId" element={<ExamRunner />} />
          <Route path="/practice/:imageId" element={<ExamRunner />} />
          <Route path="/attempt/:attemptId" element={<AttemptReview />} />
          <Route path="/tutor" element={<AiTutor />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/appearance" element={<Appearance />} />
          <Route path="/admin" element={<AdminGate><AdminDashboard /></AdminGate>} />
          <Route path="/admin/notes" element={<AdminGate><AdminNotes /></AdminGate>} />
          <Route path="/admin/images" element={<AdminGate><AdminImages /></AdminGate>} />
          <Route path="/admin/imports" element={<AdminGate><AdminImports /></AdminGate>} />
          <Route path="/admin/pins" element={<AdminGate><AdminPinGenerator /></AdminGate>} />
          <Route path="/admin/questions" element={<AdminGate><AdminQuestions /></AdminGate>} />
          <Route path="/admin/stations" element={<AdminGate><AdminStations /></AdminGate>} />
          <Route path="/admin/exams" element={<AdminGate><AdminExams /></AdminGate>} />
          <Route path="/admin/analytics" element={<AdminGate><AdminAnalytics /></AdminGate>} />
          <Route path="/admin/students" element={<AdminGate><AdminStudents /></AdminGate>} />
          <Route path="/admin/settings" element={<AdminGate><AdminSettings /></AdminGate>} />
        </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router basename={BASE_PATH || '/'}>
          <ThemeProvider>
            <ScrollToTop />
            <TabTitle />
            <AuthenticatedApp />
          </ThemeProvider>
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
