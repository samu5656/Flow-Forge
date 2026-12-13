import React, { useState } from 'react';
import {
  Bell,
  ChevronRight,
  Building2,
  Settings,
} from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { NotificationDropdown } from './NotificationDropdown';
import { Link } from 'react-router-dom';

export const Navbar = () => {
  const { unreadCount } = useSocket();
  const { currentOrg, currentProject } = useWorkspace();
  const { user } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="h-16 border-b border-slate-800/80 bg-[#0a0f1d]/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-40">
      {/* Left: Breadcrumbs */}
      <div className="flex items-center space-x-2 text-xs">
        <span className="text-slate-400 flex items-center space-x-1.5 font-medium">
          <Building2 className="w-3.5 h-3.5 text-slate-500" />
          <span>Workspace</span>
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
        <span className="font-medium text-slate-200">
          {currentOrg ? currentOrg.name : 'FlowForge Hub'}
        </span>
        {currentProject && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="font-semibold text-brand-300 bg-brand-500/10 px-2.5 py-0.5 rounded-md border border-brand-500/20">
              {currentProject.name}
            </span>
          </>
        )}
      </div>

      {/* Right: Notifications & Account */}
      <div className="flex items-center space-x-3">
        {/* Notifications Icon with Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="Notifications"
            className="relative p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-500 glow-brand-sm" />
            )}
          </button>

          <NotificationDropdown
            isOpen={showNotifications}
            onClose={() => setShowNotifications(false)}
          />
        </div>

        {/* User Quick Settings Link */}
        <Link
          to="/profile"
          className="flex items-center space-x-2 text-xs text-slate-300 hover:text-white transition-colors font-medium border-l border-slate-800 pl-4 py-1"
        >
          <Settings className="w-3.5 h-3.5 text-slate-400" />
          <span>{user?.name?.split(' ')[0] || 'Settings'}</span>
        </Link>
      </div>
    </header>
  );
};
