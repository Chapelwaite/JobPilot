import { useEffect, useState } from 'react';
import { User, Lock, Target, AlertTriangle, Trash2 } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';
import * as authApi from '../api/authApi.js';
import { REMOTE_OPTIONS, CURRENCY_OPTIONS } from '../utils/constants.js';

// Remote preference allows an explicit "None" (no preference) choice.
const REMOTE_PREF_OPTIONS = [
  { value: '', label: 'None' },
  ...REMOTE_OPTIONS,
];

function SectionCard({ icon: Icon, title, description, accent = 'indigo', children }) {
  const accentMap = {
    indigo: 'bg-indigo-500/15 text-indigo-400',
    red: 'bg-red-500/15 text-red-400',
  };
  return (
    <section className="card p-6">
      <div className="mb-5 flex items-start gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            accentMap[accent] || accentMap.indigo
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-white">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-sm text-slate-400">{description}</p>
          ) : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function readError(err, fallback) {
  return err?.response?.data?.message || fallback;
}

function Settings() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  // (1) Profile
  const [profile, setProfile] = useState({ fullName: '', email: '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  // (2) Password
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  // (3) Job search preferences
  const [prefs, setPrefs] = useState({
    targetRole: '',
    targetLocation: '',
    preferredRemoteType: '',
    defaultCurrency: 'USD',
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  // (4) Danger zone
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Prefill every form from the authenticated user.
  useEffect(() => {
    if (!user) return;
    setProfile({
      fullName: user.fullName || '',
      email: user.email || '',
    });
    setPrefs({
      targetRole: user.targetRole || '',
      targetLocation: user.targetLocation || '',
      preferredRemoteType: user.preferredRemoteType || '',
      defaultCurrency: user.defaultCurrency || 'USD',
    });
  }, [user]);

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // ---- (1) Profile ----
  function handleProfileChange(e) {
    const { name, value } = e.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
    setProfileErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function validateProfile() {
    const next = {};
    if (!profile.fullName.trim()) {
      next.fullName = 'Full name is required';
    }
    if (!profile.email.trim()) {
      next.email = 'Email is required';
    } else if (!EMAIL_REGEX.test(profile.email.trim())) {
      next.email = 'Enter a valid email address';
    }
    setProfileErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    if (!validateProfile()) return;
    setSavingProfile(true);
    try {
      const updated = await authApi.updateProfile({
        fullName: profile.fullName.trim(),
        email: profile.email.trim(),
      });
      updateUser(updated);
      showToast('success', 'Profile updated.');
    } catch (err) {
      showToast('error', readError(err, 'Unable to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  }

  // ---- (2) Password ----
  function handlePasswordChange(e) {
    const { name, value } = e.target;
    setPassword((prev) => ({ ...prev, [name]: value }));
    setPasswordErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function validatePassword() {
    const next = {};
    if (!password.currentPassword) {
      next.currentPassword = 'Current password is required';
    }
    if (!password.newPassword) {
      next.newPassword = 'New password is required';
    } else if (password.newPassword.length < 8) {
      next.newPassword = 'Must be at least 8 characters';
    }
    if (!password.confirmNewPassword) {
      next.confirmNewPassword = 'Please confirm your new password';
    } else if (password.newPassword !== password.confirmNewPassword) {
      next.confirmNewPassword = 'Passwords do not match';
    }
    setPasswordErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    if (!validatePassword()) return;
    setSavingPassword(true);
    try {
      await authApi.updatePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      });
      showToast('success', 'Password changed.');
      setPassword({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      setPasswordErrors({});
    } catch (err) {
      showToast('error', readError(err, 'Unable to change password.'));
    } finally {
      setSavingPassword(false);
    }
  }

  // ---- (3) Preferences ----
  function handlePrefsChange(e) {
    const { name, value } = e.target;
    setPrefs((prev) => ({ ...prev, [name]: value }));
  }

  async function handlePrefsSubmit(e) {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const updated = await authApi.updateProfile({
        targetRole: prefs.targetRole.trim() || null,
        targetLocation: prefs.targetLocation.trim() || null,
        preferredRemoteType: prefs.preferredRemoteType || null,
        defaultCurrency: prefs.defaultCurrency,
      });
      updateUser(updated);
      showToast('success', 'Preferences saved.');
    } catch (err) {
      showToast('error', readError(err, 'Unable to save preferences.'));
    } finally {
      setSavingPrefs(false);
    }
  }

  // ---- (4) Danger zone ----
  function handleDeleteAccount() {
    setConfirmDelete(false);
    showToast('info', 'Account deletion is not available in the demo.');
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your profile, security, and job search preferences.
        </p>
      </div>

      {/* (1) Profile */}
      <SectionCard
        icon={User}
        title="Profile"
        description="Your name and email used across JobPilot."
      >
        <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
          <Input
            label="Full name"
            name="fullName"
            autoComplete="name"
            placeholder="Jane Doe"
            value={profile.fullName}
            onChange={handleProfileChange}
            error={profileErrors.fullName}
          />
          <Input
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={profile.email}
            onChange={handleProfileChange}
            error={profileErrors.email}
          />
          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={savingProfile}>
              Save changes
            </Button>
          </div>
        </form>
      </SectionCard>

      {/* (2) Change password */}
      <SectionCard
        icon={Lock}
        title="Change password"
        description="Use at least 8 characters for a strong password."
      >
        <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
          <Input
            label="Current password"
            type="password"
            name="currentPassword"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password.currentPassword}
            onChange={handlePasswordChange}
            error={passwordErrors.currentPassword}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New password"
              type="password"
              name="newPassword"
              autoComplete="new-password"
              placeholder="••••••••"
              value={password.newPassword}
              onChange={handlePasswordChange}
              error={passwordErrors.newPassword}
            />
            <Input
              label="Confirm new password"
              type="password"
              name="confirmNewPassword"
              autoComplete="new-password"
              placeholder="••••••••"
              value={password.confirmNewPassword}
              onChange={handlePasswordChange}
              error={passwordErrors.confirmNewPassword}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={savingPassword}>
              Update password
            </Button>
          </div>
        </form>
      </SectionCard>

      {/* (3) Job search preferences */}
      <SectionCard
        icon={Target}
        title="Job search preferences"
        description="Defaults used when creating new applications."
      >
        <form onSubmit={handlePrefsSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Target role"
              name="targetRole"
              placeholder="Senior Frontend Engineer"
              value={prefs.targetRole}
              onChange={handlePrefsChange}
            />
            <Input
              label="Target location"
              name="targetLocation"
              placeholder="Berlin, Germany"
              value={prefs.targetLocation}
              onChange={handlePrefsChange}
            />
            <Select
              label="Preferred remote type"
              name="preferredRemoteType"
              options={REMOTE_PREF_OPTIONS}
              value={prefs.preferredRemoteType}
              onChange={handlePrefsChange}
            />
            <Select
              label="Default currency"
              name="defaultCurrency"
              options={CURRENCY_OPTIONS}
              value={prefs.defaultCurrency}
              onChange={handlePrefsChange}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={savingPrefs}>
              Save preferences
            </Button>
          </div>
        </form>
      </SectionCard>

      {/* (4) Danger zone */}
      <section className="card border-red-500/30 bg-red-500/5 p-6">
        <div className="mb-5 flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/15 text-red-400">
            <AlertTriangle className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">Danger zone</h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Permanently delete your account and all associated data.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-400">
            This action cannot be undone. All applications, interviews, and notes
            will be removed.
          </p>
          <Button
            variant="danger"
            onClick={() => setConfirmDelete(true)}
            className="shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Delete account
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete account?"
        message="This will permanently delete your account and all of your data. This cannot be undone."
        confirmLabel="Delete account"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

export default Settings;
