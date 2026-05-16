import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuthStore } from '../context/authStore';

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Profile() {
  const { user, updateProfile } = useAuthStore();
  const [bio, setBio] = useState(user?.bio || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [saving, setSaving] = useState(false);

  const phone = useMemo(() => user?.phone || '', [user]);

  const handlePickAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be <= 2MB');
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      setAvatar(dataUrl);
    } catch {
      toast.error('Failed to read image');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ bio, avatar });
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="w-full max-w-lg animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-white">Profile</h1>
            <p className="text-gray-500 text-sm mt-1">Update your info</p>
          </div>
          <Link to="/" className="btn-ghost text-sm px-3 py-2">
            Back
          </Link>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gray-800 overflow-hidden flex items-center justify-center">
                {avatar ? (
                  <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-gray-400 text-sm">No photo</span>
                )}
              </div>
              <div className="flex-1">
                <label className="block text-sm text-gray-400 mb-1.5">Avatar</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePickAvatar}
                  className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-gray-800 file:text-gray-200 hover:file:bg-gray-700"
                />
                <p className="text-xs text-gray-500 mt-1">PNG/JPG, up to 2MB</p>
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Username</label>
              <div className="input-field bg-gray-950/50 text-gray-300">{user?.username}</div>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Phone number</label>
              <div className="input-field bg-gray-950/50 text-gray-300">{phone}</div>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Bio</label>
              <textarea
                className="input-field min-h-[96px] resize-none"
                placeholder="Tell people about you..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={150}
              />
            </div>

            <button type="submit" className="btn-primary w-full" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

