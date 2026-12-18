import { create } from 'zustand';
import { AGE_PROFILES, type AgeBracket, type Profile } from '../types/profile';

const PROFILE_LS_KEY = 'fp_active_bracket';
const PICKER_SEEN_KEY = 'fp_profile_picker_seen';

interface ProfileState {
  activeBracket: AgeBracket;
  showProfilePicker: boolean;
  setActiveBracket: (bracket: AgeBracket) => void;
  setShowProfilePicker: (show: boolean) => void;
  getActiveProfile: () => Profile;
}

const initialBracket = (localStorage.getItem(PROFILE_LS_KEY) as AgeBracket) || 'adult';

export const useProfileStore = create<ProfileState>((set, get) => ({
  activeBracket: AGE_PROFILES.some((p) => p.bracket === initialBracket) ? initialBracket : 'adult',
  showProfilePicker: !localStorage.getItem(PICKER_SEEN_KEY),

  setActiveBracket: (bracket) => {
    localStorage.setItem(PROFILE_LS_KEY, bracket);
    localStorage.setItem(PICKER_SEEN_KEY, '1');
    set({ activeBracket: bracket, showProfilePicker: false });
  },

  setShowProfilePicker: (show) => set({ showProfilePicker: show }),

  getActiveProfile: () => {
    const b = get().activeBracket;
    return AGE_PROFILES.find((p) => p.bracket === b) || AGE_PROFILES[3];
  },
}));
