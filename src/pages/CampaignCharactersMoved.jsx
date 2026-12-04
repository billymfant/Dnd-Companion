import { Link } from 'react-router-dom'
import { RealmHeader } from '../realm/components.jsx'

// The old shared-character pages point here now. Kept apart so this route does not load the room screens.
export default function CampaignCharactersMoved() {
  return <div className="sr-app">
    <RealmHeader back="/menu" />
    <main className="sr-main space-y-3">
      <p>Shared characters now live in your table. Ask your DM for the table link.</p>
      <Link className="sr-button" to="/tables">My tables</Link>
    </main>
  </div>
}
