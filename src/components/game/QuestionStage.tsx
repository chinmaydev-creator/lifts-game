import { ANSWER_LENGTH } from '../../online/room'
import { Button } from '../Button'
import { TextField } from '../TextField'
import type { StageProps } from './TurnPanel'

type QuestionStageProps = StageProps & {
  draft: string
  onDraft: (draft: string) => void
}

export function QuestionStage({ draft, onDraft, disabled, onSend }: QuestionStageProps) {
  return (
    <form
      className="turn-panel__choices turn-panel__answer"
      onSubmit={(event) => {
        event.preventDefault()
        const answer = draft.trim()
        if (answer && !disabled) onSend('submitAnswer', answer)
      }}
    >
      <TextField
        label="Your answer"
        maxLength={ANSWER_LENGTH}
        enterKeyHint="send"
        value={draft}
        onChange={(event) => onDraft(event.target.value)}
      />
      <Button type="submit" variant="primary" disabled={disabled || !draft.trim()}>
        Submit
      </Button>
    </form>
  )
}
