import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from './AuthProvider.jsx'
import { useRealm } from './useRealm.js'
import { saveHero } from './api.js'
import { Busy, Notice, RealmHeader } from './components.jsx'
import WorldQuestions from './WorldQuestions.jsx'
import StarterBuilder from './GuidedBuilder.jsx'
import Adventure from './AdventurePlay.jsx'
import CreateCharacter from '../pages/CreateCharacter.jsx'

function RealmScreen({ id }) {
  const { user, displayName } = useAuth()
  const { data, error, loading, refresh, unseen, markRead } = useRealm(id, user.id)
  const navigate = useNavigate()
  async function finish(sheet) { await saveHero(id, sheet); await refresh() }
  return <div className="sr-app"><RealmHeader subtitle={data?.realm.name} />{loading ? <main className="sr-main"><Busy>Opening the realm…</Busy></main> : !data ? <main className="sr-main"><Notice error>{error || 'This realm is not available to your account.'}</Notice><button className="sr-secondary" onClick={refresh}>Try again</button><button className="sr-text-button" onClick={() => navigate('/realms')}>Back to your realms</button></main> : <>{error && <Notice error>{error}</Notice>}{data.realm.phase === 'draft' ? <main className="sr-main"><WorldQuestions realm={data.realm} members={data.members} isOwner={data.realm.owner_id === user.id} refresh={refresh}/></main> : !data.heroes.some(h => h.user_id === user.id) ? data.realm.ruleset === '5e-2014' ? <CreateCharacter initialName={displayName} realmId={id} onComplete={finish} onCancel={() => navigate('/realms')} draftKey={`spirit-2014-${id}-${user.id}`}/> : <StarterBuilder realm={data.realm} name={displayName} userId={user.id} onComplete={finish}/> : <Adventure data={data} userId={user.id} refresh={refresh} unseen={unseen} markRead={markRead}/>}</>}</div>
}
export default function RealmPage() { const { id } = useParams(); return <RealmScreen key={id} id={id}/> }
