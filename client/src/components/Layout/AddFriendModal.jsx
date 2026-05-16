import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../context/authStore';

function Avatar({ user }) {
  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.username}
        className="w-9 h-9 rounded-full object-cover"
      />
    );
  }
  const initials = (user?.username || '').slice(0, 2).toUpperCase();
  return (
    <div className="w-9 h-9 rounded-full bg-gray-800 text-gray-200 flex items-center justify-center text-xs font-semibold">
      {initials || '??'}
    </div>
  );
}

export default function AddFriendModal({ onClose }) {
  const { searchUsers, addFriend, friends } = useAuthStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const friendIds = useMemo(
    () => new Set((friends || []).map((f) => f._id)),
    [friends]
  );

  const handleSearch = async (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      toast.error('Type a username or phone number');
      return;
    }
    setLoading(true);
    try {
      const users = await searchUsers(q);
      setResults(users);
      if (!users.length) toast('No users found');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (userId) => {
    try {
      await addFriend(userId);
      toast.success('Friend added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add friend');
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-white">Add a friend</h3>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg text-gray-400">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 mb-4">
          <input
            type="text"
            className="input-field flex-1"
            placeholder="Search by username or phone"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn-primary px-4" disabled={loading}>
            {loading ? '...' : 'Search'}
          </button>
        </form>

        <div className="space-y-2 max-h-72 overflow-y-auto">
          {results.map((u) => (
            <div
              key={u._id}
              className="flex items-center gap-3 p-3 rounded-xl border border-gray-800 bg-gray-950/40"
            >
              <Avatar user={u} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-100 truncate">{u.username}</p>
                <p className="text-xs text-gray-500 truncate">{u.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => handleAdd(u._id)}
                disabled={friendIds.has(u._id)}
                className="btn-ghost text-sm px-3 py-1.5 disabled:opacity-50"
              >
                {friendIds.has(u._id) ? 'Added' : 'Add'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

