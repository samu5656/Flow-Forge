import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  User,
  Upload,
  Shield,
  CheckCircle2,
  Building2,
  Lock,
  Bell,
} from 'lucide-react';

export const Profile = () => {
  const { user, updateAvatar } = useAuth();
  const { organizations, currentOrg } = useWorkspace();

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setUploadStatus(null);
    }
  };

  const handleAvatarUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    setUploadStatus(null);

    const formData = new FormData();
    formData.append('avatar', selectedFile);

    try {
      await updateAvatar(formData);
      setUploadStatus({
        type: 'success',
        text: 'Profile photo updated successfully.',
      });
      setSelectedFile(null);
    } catch (err) {
      console.error('Avatar upload failed:', err);
      setUploadStatus({
        type: 'error',
        text: err.response?.data?.message || 'Unable to update profile photo. Please try again.',
      });
    } finally {
      setUploading(false);
    }
  };

  const userAvatar = previewUrl || user?.avatarUrl || null;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Account Settings
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Manage your profile details, workspace memberships, and account security.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Avatar & Basic Info */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 text-center">
            <div className="relative mx-auto w-28 h-28 rounded-full border-2 border-brand-500/50 p-1 mb-4 shadow-xl glow-brand-sm">
              <div className="w-full h-full rounded-full bg-slate-900 overflow-hidden flex items-center justify-center">
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt={user?.name || 'User'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-12 h-12 text-slate-500" />
                )}
              </div>
            </div>

            <h2 className="text-base font-bold text-white">{user?.name || 'Team Member'}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>

            <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-center space-x-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[11px] font-medium text-slate-300">
                Verified Organization Account
              </span>
            </div>
          </div>

          {/* Avatar Upload Form */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800">
            <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center space-x-2">
              <Upload className="w-4 h-4 text-brand-400" />
              <span>Profile Photo</span>
            </h3>

            {uploadStatus && (
              <div
                className={`p-3 rounded-xl mb-4 text-xs ${
                  uploadStatus.type === 'success'
                    ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border border-rose-500/30 text-rose-300'
                }`}
              >
                {uploadStatus.text}
              </div>
            )}

            <form onSubmit={handleAvatarUpload} className="space-y-4">
              <div className="border border-dashed border-slate-700 hover:border-brand-500/60 rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-950/40">
                <input
                  type="file"
                  id="avatarInput"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label htmlFor="avatarInput" className="cursor-pointer block">
                  <Upload className="w-6 h-6 mx-auto text-slate-500 mb-2" />
                  <span className="text-xs text-slate-300 block font-medium">
                    {selectedFile ? selectedFile.name : 'Choose an image file'}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-1">
                    PNG, JPG, or WebP up to 5MB
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={!selectedFile || uploading}
                className="w-full py-2 px-4 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-semibold shadow-md transition-all flex items-center justify-center space-x-2"
              >
                {uploading ? (
                  <span>Updating photo...</span>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Save Photo</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Account Details & Security */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-sm font-semibold text-slate-200 flex items-center space-x-2">
              <User className="w-4 h-4 text-brand-400" />
              <span>Personal &amp; Account Information</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">
                  Full Name
                </span>
                <span className="text-slate-200 font-medium">{user?.name || 'Not set'}</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">
                  Work Email
                </span>
                <span className="text-slate-200 font-medium">{user?.email || 'Not available'}</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">
                  Member Since
                </span>
                <span className="text-slate-200 font-medium">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'Active Member'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">
                  Active Workspace
                </span>
                <span className="text-slate-200 font-medium">
                  {currentOrg?.name || 'None selected'}
                </span>
              </div>
            </div>
          </div>

          {/* Workspace Memberships */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-200 flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-brand-400" />
                <span>Organization Memberships</span>
              </h3>
              <span className="text-xs text-slate-400">
                {organizations.length} {organizations.length === 1 ? 'Workspace' : 'Workspaces'}
              </span>
            </div>

            {organizations.length === 0 ? (
              <p className="text-xs text-slate-400">
                You are not part of any organization workspaces yet. Create or join one from the sidebar.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {organizations.map((org) => (
                  <div
                    key={org.id}
                    className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
                      currentOrg?.id === org.id
                        ? 'bg-brand-500/10 border-brand-500/30 text-white'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="truncate">
                      <p className="font-semibold truncate">{org.name}</p>
                      {org.description && (
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">{org.description}</p>
                      )}
                    </div>
                    {currentOrg?.id === org.id && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30 shrink-0 ml-2">
                        Current
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Security & Privacy Overview */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold text-slate-200 flex items-center space-x-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              <span>Security &amp; Session Protection</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-start space-x-3">
                <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-200">Encrypted Session</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Your workspace session is secured with automatic renewal and protected cookies.
                  </p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-start space-x-3">
                <Bell className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-200">Instant Notifications</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Task updates, team mentions, and project changes are delivered automatically.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
