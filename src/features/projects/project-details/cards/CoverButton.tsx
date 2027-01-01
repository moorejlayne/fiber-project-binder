import { Button } from '../../../../components/button/Button'
import { PictureIcon } from '../../../../components/icon/PictureIcon'
import type { useCoverChoice } from '../../api/coverChoice'

/** Makes a card's picture the project's cover, and shows whether it is. */
export const CoverButton = ({
  isCover,
  chooseCover,
}: Pick<ReturnType<typeof useCoverChoice>, 'isCover' | 'chooseCover'>) => (
  <Button
    changesData
    icon={<PictureIcon isFilled={isCover} />}
    aria-pressed={isCover}
    onClick={chooseCover}
  >
    Use as cover image
  </Button>
)
