import { useState } from 'react';
import { Image } from 'react-native';

import CupCharacter from '../../assets/images/collection/CupCharacter';

function CharacterArtwork({
  imageUrl,
  sizeClassName,
}: {
  imageUrl: string | null;
  sizeClassName: string;
}) {
  const [hasImageError, setHasImageError] = useState(false);

  if (imageUrl && !hasImageError) {
    return (
      <Image
        className={sizeClassName}
        resizeMode="contain"
        source={{ uri: imageUrl }}
        onError={() => setHasImageError(true)}
      />
    );
  }

  return <CupCharacter />;
}

export default CharacterArtwork;
