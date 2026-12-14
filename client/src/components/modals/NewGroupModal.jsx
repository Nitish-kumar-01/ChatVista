import React, { useState, useEffect } from 'react';
import chatService from '../../services/chatService';
import { useChat } from '../../context/ChatContext';
import Avatar from '../common/Avatar';
import { Search, X, Users, Check, Loader2 } from 'lucide-react';

/**
 * NewGroupModal Component
 * Allows users to name a new group and select multiple contacts
 */
const NewGroupModal = ({ isOpen, onClose }) => {
  const { createGroup } = useChat();

  const [groupName, setGroupName] = useState('');
  const [search, setSearch] = useState('');
  const [availableUsers, setAvailableUsers] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const loadUsers = async () => {
      setLoadingUsers(true);
      try {
        const users = await chatService.getUsers(search);
        if (!cancelled) setAvailableUsers(users);
      } catch (err) {
        console.error('Failed to load users for group modal:', err.message);
      } finally {
        if (!cancelled) setLoadingUsers(false);
      }
    };

    const timer = setTimeout(() => {
      loadUsers();
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, search]);

  if (!isOpen) return null;

  const handleClose = () => {
    setGroupName('');
    setSearch('');
    setSelectedUsers([]);
    setError('');
    onClose();
  };

  const toggleUserSelection = (targetUser) => {
    setSelectedUsers((prev) => {
      const exists = prev.some((u) => u._id === targetUser._id);
      if (exists) {
        return prev.filter((u) => u._id !== targetUser._id);
      }
      return [...prev, targetUser];
    });
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setError('');

    if (!groupName.trim()) {
      return setError('Please enter a group name');
    }

    if (selectedUsers.length < 1) {
      return setError('Please select at least 1 member for the group');
    }

    setCreating(true);
    try {
      await createGroup(
        groupName.trim(),
        selectedUsers.map((u) => u._id)
      );
      handleClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to create group');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-xs animate-fadeIn">
      <div className="w-full max-w-md bg-sand-light border border-ink-border rounded-2xl p-6 shadow-xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-ink-border">
          <div className="flex items-center gap-2 text-ink font-semibold text-base">
            <Users className="w-5 h-5 text-terracotta" />
            <span>Create New Group</span>
          </div>
          <button
            onClick={handleClose}
            className="p-1 text-ink-muted hover:text-ink rounded-lg hover:bg-sand transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error notice */}
        {error && (
          <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
            {error}
          </div>
        )}

        {/* Group Name Input */}
        <div className="mt-4">
          <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="groupName">
            Group Name
          </label>
          <input
            id="groupName"
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="e.g. Project Launch Team"
            className="w-full bg-cream border border-ink-border text-ink text-sm rounded-xl px-4 py-2.5 placeholder-ink-faint focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta transition-colors"
          />
        </div>

        {/* Selected Members Badges */}
        {selectedUsers.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 max-h-20 overflow-y-auto p-1">
            {selectedUsers.map((u) => (
              <span
                key={u._id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-sand border border-ink-border text-ink rounded-lg text-xs"
              >
                <span>{u.name || 'User'}</span>
                <button
                  type="button"
                  onClick={() => toggleUserSelection(u)}
                  className="hover:text-rose-600 text-ink-muted cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Contact Search */}
        <div className="mt-4 mb-2 relative">
          <Search className="w-4 h-4 text-ink-faint absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search contacts by username..."
            className="w-full bg-cream border border-ink-border text-ink text-sm rounded-xl pl-10 pr-4 py-2.5 placeholder-ink-faint focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta transition-colors"
          />
        </div>

        {/* Member checklist */}
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-[180px]">
          {loadingUsers ? (
            <div className="flex flex-col items-center justify-center h-32 text-ink-muted gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-terracotta" />
              <span className="text-xs">Loading contacts...</span>
            </div>
          ) : availableUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-ink-muted text-xs">
              No contacts found
            </div>
          ) : (
            availableUsers.map((u) => {
              const isSelected = selectedUsers.some((sel) => sel._id === u._id);
              return (
                <div
                  key={u._id}
                  onClick={() => toggleUserSelection(u)}
                  className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${isSelected
                      ? 'bg-sand-dark border-terracotta text-ink'
                      : 'bg-sand hover:bg-sand-dark border-ink-border/50 text-ink'
                    }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar src={u.avatarUrl} name={u.name} size="sm" />
                    <div className="min-w-0">
                      <h4 className="text-xs font-medium text-ink truncate">{u.name}</h4>
                      <p className="text-[10px] text-ink-muted truncate">@{u.username || 'user'}</p>
                    </div>
                  </div>

                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${isSelected
                        ? 'bg-sage border-sage text-white'
                        : 'border-ink-border bg-cream text-transparent'
                      }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-4 pt-4 border-t border-ink-border flex justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-medium text-ink-muted hover:text-ink rounded-xl hover:bg-sand transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCreateGroup}
            disabled={creating || !groupName.trim() || selectedUsers.length === 0}
            className="px-4 py-2 bg-terracotta hover:bg-terracotta-hover disabled:bg-sand disabled:text-ink-faint text-white text-xs font-medium rounded-xl flex items-center gap-2 transition-all shadow-sm cursor-pointer disabled:cursor-not-allowed"
          >
            {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Create Group ({selectedUsers.length})</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NewGroupModal;
