import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProfiles } from '../../api/profile/getProfiles';
import { useSelectedProfileStore } from '../../store/useSelectedProfileStore';

export function useSelectedProfile() {
  const selectedProfileId = useSelectedProfileStore(
    (state) => state.selectedProfileId,
  );
  const setSelectedProfileId = useSelectedProfileStore(
    (state) => state.setSelectedProfileId,
  );

  const profilesQuery = useQuery({
    queryKey: ['profiles'],
    queryFn: getProfiles,
    staleTime: 1000 * 60 * 5,
  });

  const selectedProfile = useMemo(() => {
    const profiles = profilesQuery.data ?? [];

    if (selectedProfileId) {
      const storedProfile = profiles.find(
        (profile) => profile.profileId === selectedProfileId,
      );

      if (storedProfile) {
        return storedProfile;
      }
    }

    const lastSelectedProfile = [...profiles]
      .filter((profile) => profile.lastSelectedAt)
      .sort((a, b) =>
        String(b.lastSelectedAt).localeCompare(String(a.lastSelectedAt)),
      )[0];

    return lastSelectedProfile ?? profiles[0] ?? null;
  }, [profilesQuery.data, selectedProfileId]);

  useEffect(() => {
    if (!selectedProfileId && selectedProfile?.profileId) {
      setSelectedProfileId(selectedProfile.profileId);
    }
  }, [selectedProfile, selectedProfileId, setSelectedProfileId]);

  return {
    ...profilesQuery,
    selectedProfile,
    selectedProfileId: selectedProfileId ?? selectedProfile?.profileId ?? null,
  };
}
