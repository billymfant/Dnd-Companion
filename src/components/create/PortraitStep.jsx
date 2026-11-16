import { StepHeading } from './RaceStep.jsx'
import CharacterAppearance from '../../realm/CharacterAppearance.jsx'

// Creation step — choose a preset portrait or upload a custom one (optional).
export default function PortraitStep({ choices, update, onImageBusy }) {
  return (
    <div>
      <StepHeading title="Your character images" subtitle="Upload a portrait and banner for your character sheet. Both are optional." />
      <div className="mt-8"><CharacterAppearance name={choices.identity?.name} value={{...choices.customization,avatarUrl:choices.avatarUrl||choices.customization?.avatarUrl||''}} onChange={(customization)=>update({customization,avatarUrl:customization.avatarUrl||''})} onBusyChange={onImageBusy}/></div>
    </div>
  )
}
