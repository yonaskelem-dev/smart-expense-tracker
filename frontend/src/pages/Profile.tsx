
import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import authService from "../services/authService";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";

const Profile: React.FC = () => {
  const { user, updateUser, logout } = useAuth();

  // Profile form state
  const [name, setName] = useState(user?.name ?? "");
  const [email] = useState(user?.email ?? "");

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // UI state
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setName(user?.name ?? "");
  }, [user?.id, user?.name]);

  // Generate initials from the user's actual name
  const getInitials = (fullName: string) => {
    return fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  };

  // Reset editing fields
  const handleCancel = () => {
    setName(user?.name ?? "");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError(null);
    setSuccess(null);
    setIsEditing(false);
  };

  // Save profile changes
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!name.trim()) {
      setError("Full name is required.");
      return;
    }

    if (name.trim().length < 2) {
      setError("Name must be at least 2 characters long.");
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    if ((currentPassword && !newPassword) || (!currentPassword && newPassword)) {
      setError("Enter both your current and new password.");
      return;
    }

    const payload: {
      name?: string;
      current_password?: string;
      new_password?: string;
    } = {};

    if (name.trim() !== user?.name) {
      payload.name = name.trim();
    }

    if (currentPassword && newPassword) {
      payload.current_password = currentPassword;
      payload.new_password = newPassword;
    }

    if (Object.keys(payload).length === 0) {
      setError("No changes to save.");
      return;
    }

    try {
      setSaving(true);

      const updated = await authService.updateProfile(payload);

      updateUser(updated);

      setName(updated.name);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setSuccess("Profile updated successfully.");
      setIsEditing(false);
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const apiErr = err as {
          response?: { data?: { detail?: string } };
        };

        setError(
          apiErr.response?.data?.detail ??
          "Failed to update profile."
        );
      } else {
        setError("Network error. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loading message="Loading user..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Page heading */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your personal information and account settings.
          </p>
        </div>

        {error && <ErrorMessage message={error} />}

        {success && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Profile header card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">

            {/* Circular avatar */}
            <div className="flex-shrink-0">
              <div className="h-24 w-24 rounded-full bg-blue-100 border-4 border-blue-50 flex items-center justify-center">
                <span className="text-3xl font-bold text-blue-700">
                  {getInitials(user.name)}
                </span>
              </div>
            </div>

            {/* User information */}
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-bold text-slate-900">
                {user.name}
              </h2>

              <p className="mt-1 text-slate-500 break-all">
                {user.email}
              </p>

              <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                Personal Account
              </div>
            </div>

            {/* Edit button */}
            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setSuccess(null);
                  setIsEditing(true);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <span>✎</span>
                Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Profile details */}
        {!isEditing ? (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Personal Information
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Your account details.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

                <div>
                  <p className="text-sm text-slate-500 mb-1">
                    Full name
                  </p>
                  <p className="font-medium text-slate-900">
                    {user.name}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500 mb-1">
                    Email address
                  </p>
                  <p className="font-medium text-slate-900 break-all">
                    {user.email}
                  </p>
                </div>

              </div>
            </div>

            {/* Account actions */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Account Settings
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Sign out of your account.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={logout}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Log out
                </button>
              </div>
            </div>
          </>
        ) : (

          /* Edit profile form */
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6"
          >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <h3 className="text-lg font-semibold text-slate-900">
                Edit Personal Information
              </h3>

              <p className="text-sm text-slate-500 mt-1 mb-6">
                Update your profile information below.
              </p>

              <div className="space-y-5">

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Full name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Email address
                  </label>
                  <input
                    type="email"
                    value={email}
                    disabled
                    className="w-full rounded-lg border border-slate-200 bg-slate-100 px-4 py-3 text-slate-500 cursor-not-allowed"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Email address cannot be changed here.
                  </p>
                </div>

              </div>
            </div>

            {/* Password section */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <h3 className="text-lg font-semibold text-slate-900">
                Change Password
              </h3>

              <p className="text-sm text-slate-500 mt-1 mb-6">
                Leave these fields empty if you do not want to change your password.
              </p>

              <div className="space-y-5">

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Current password
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    New password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Confirm new password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

              </div>
            </div>

            {/* Form actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};

export default Profile;
