import { useState } from 'react';
import toast from 'react-hot-toast';
import { useChatStore } from '../../context/chatStore';

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function CreateRoomModal({ onClose }) {
  const [form, setForm] = useState({ name: '', description: '', type: 'public', avatar: '' });
  const [loading, setLoading] = useState(false);
  const { createRoom, setActiveRoom } = useChatStore();

  const handlePickAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be <= 2MB');
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      setForm((f) => ({ ...f, avatar: dataUrl }));
    } catch {
      toast.error('Failed to read image');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Room name is required');
      return;
    }
    setLoading(true);
    try {
      const room = await createRoom(form);
      toast.success(`#${room.name} created!`);
      setActiveRoom(room);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-sm animate-slide-up">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-semibold text-white">Create a room</h3>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg text-gray-400">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Room name</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. design-feedback"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              maxLength={50}
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Description (optional)</label>
            <input
              type="text"
              className="input-field"
              placeholder="What's this room about?"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              maxLength={200}
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Room image (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handlePickAvatar}
              className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-gray-800 file:text-gray-200 hover:file:bg-gray-700"
            />
            {form.avatar ? (
              <div className="mt-3 flex items-center gap-3">
                <img src={form.avatar} alt="Room" className="w-10 h-10 rounded-xl object-cover" />
                <button
                  type="button"
                  className="btn-ghost text-xs px-3 py-2"
                  onClick={() => setForm((f) => ({ ...f, avatar: '' }))}
                >
                  Remove
                </button>
              </div>
            ) : null}
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Type</label>
            <select
              className="input-field"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="public">Public — anyone can join</option>
              <option value="private">Private — invite only</option>
            </select>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="flex-1 btn-ghost text-sm py-2.5">
              Cancel
            </button>
            <button type="submit" className="flex-1 btn-primary text-sm" disabled={loading}>
              {loading ? 'Creating...' : 'Create room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
