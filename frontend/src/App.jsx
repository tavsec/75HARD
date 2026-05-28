import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import LoginScreen from './screens/LoginScreen.jsx';
import RegisterScreen from './screens/RegisterScreen.jsx';
import TodayScreen from './screens/TodayScreen.jsx';
import GridScreen from './screens/GridScreen.jsx';
import LogScreen from './screens/LogScreen.jsx';
import PhotosScreen from './screens/PhotosScreen.jsx';
import StatsScreen from './screens/StatsScreen.jsx';
import OfflineBanner from './components/OfflineBanner.jsx';
import UpdateBanner from './components/UpdateBanner.jsx';

export default function App() {
  return (
    <AuthProvider>
      <OfflineBanner />
      <UpdateBanner />
      <Routes>
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/register" element={<RegisterScreen />} />
        <Route path="/" element={<RequireAuth />}>
          <Route index element={<Navigate to="/today" replace />} />
          <Route path="today" element={<TodayScreen />} />
          <Route path="grid" element={<GridScreen />} />
          <Route path="log" element={<LogScreen />} />
          <Route path="photos" element={<PhotosScreen />} />
          <Route path="stats" element={<StatsScreen />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
