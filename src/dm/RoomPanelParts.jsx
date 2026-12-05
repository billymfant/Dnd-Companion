import { useState } from 'react'
import CompanionSheetPages from '../components/CompanionSheetPages.jsx'
import QrCode from './QrCode.jsx'
import { field } from './PartyPanel.jsx'
import { inviteExpired, inviteLink, manageRoomHero, manageTableRoom, UNREADABLE_SHEET } from './rooms.js'

// The invite link, its QR code and the confirm step before replacing it. An expired link is not shown.
export function RoomInvite({ room, busy, run, onNotice }) {
  const [confirm, setConfirm] = useState(false)
  const url = inviteLink(room.invite?.token, window.location.origin)
  const until = new Date(room.invite?.expiresAt ?? '')
  const replace = () => run('invite', () => manageTableRoom(room.id, 'new_invite'))

  if (inviteExpired(room.invite)) return <section className="grid gap-2" aria-label="Invite players">
    <h4 className="text-base text-gold">Invite players</h4>
    <p role="status">This link has expired.</p>
    <button type="button" className="dm-control justify-self-start" disabled={busy} onClick={replace}>Make a new link</button>
  </section>

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      onNotice('Invite link copied.')
    } catch { onNotice('Select the link and copy it.') }
  }
  async function share() {
    try { await navigator.share({ title: room.name, url }) } catch { /* Closing the share sheet is not an error. */ }
  }

  return <section className="grid gap-2" aria-label="Invite players">
    <h4 className="text-base text-gold">Invite players</h4>
    <label className="grid gap-1 text-sm">Invite link
      <input className={field} readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
    </label>
    {!Number.isNaN(until.getTime()) && <p className="text-sm text-muted">This link works until {until.toLocaleDateString()}.</p>}
    <div className="flex flex-wrap gap-2">
      <button type="button" className="dm-control" onClick={copy}>Copy link</button>
      {typeof navigator !== 'undefined' && navigator.share &&
        <button type="button" className="dm-control" onClick={share}>Share</button>}
      {!confirm && <button type="button" className="dm-control" disabled={busy}
        onClick={() => setConfirm(true)}>Replace link</button>}
    </div>
    {confirm && <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Replace the invite link?">
      <p>The old link stops working. Players already at the table stay.</p>
      <button type="button" className="dm-control" disabled={busy} onClick={async () => {
        if (await replace()) setConfirm(false)
      }}>Replace link</button>
      <button type="button" className="dm-control" disabled={busy} onClick={() => setConfirm(false)}>Keep this link</button>
    </div>}
    <QrCode value={url} label={`QR code to join ${room.name}`} />
  </section>
}

// Who has joined, which hero each holds, and the DM's assign / free / remove controls.
export function RoomMembers({ room, busy, run }) {
  const [removing, setRemoving] = useState(null)
  const heroes = room.heroes ?? []
  const free = heroes.filter((hero) => hero.status === 'accepted' && hero.holder == null)
  const members = room.members ?? []
  const readyCount = members.filter((member) => heroes.some((hero) => hero.id === member.heroId && !hero.unreadable)).length

  return <section className="grid gap-2" aria-label="Players at the table">
    <h4 className="text-base text-gold">Players</h4>
    <p className="text-sm text-muted" role="status">{members.length ? `${members.length} joined · ${readyCount} ready with a hero` : 'No players have joined yet.'}</p>
    <ul className="grid gap-2">
      {members.map((member) => {
        const held = heroes.find((hero) => hero.id === member.heroId)
        return <li key={member.userId} className="grid gap-2 rounded border border-panel-2 p-2">
          <p><strong>{member.name}</strong> <span className="text-sm text-muted">· {held?.name ?? 'Choose a hero'}</span></p>
          <div className="flex flex-wrap items-end gap-2">
            {!held && free.length > 0 && <label className="grid gap-1 text-sm">Assign a hero
              <select className={field} aria-label={`Assign a hero to ${member.name}`} value="" disabled={busy}
                onChange={(event) => event.target.value &&
                  run('assign', () => manageRoomHero(event.target.value, 'assign', member.userId))}>
                <option value="">Choose a hero</option>
                {free.map((hero) => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
              </select>
            </label>}
            {held && <button type="button" className="dm-control" disabled={busy}
              aria-label={`Free hero ${held.name} from ${member.name}`}
              onClick={() => run('free', () => manageRoomHero(held.id, 'free'))}>Free hero</button>}
            {removing !== member.userId && <button type="button" className="dm-control" disabled={busy}
              aria-label={`Remove ${member.name}`} onClick={() => setRemoving(member.userId)}>Remove</button>}
          </div>
          {removing === member.userId &&
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Remove ${member.name}?`}>
              <p>{`Remove ${member.name} from this table? Their hero stays here, and the invite link is replaced so they cannot rejoin with the old one.`}</p>
              <button type="button" className="dm-control" disabled={busy} onClick={async () => {
                if (await run('remove', () => manageTableRoom(room.id, 'remove_member', member.userId))) setRemoving(null)
              }}>Remove</button>
              <button type="button" className="dm-control" disabled={busy} onClick={() => setRemoving(null)}>Keep</button>
            </div>}
        </li>
      })}
    </ul>
  </section>
}

// Heroes players have offered, waiting for the DM to accept or decline.
export function RoomOffers({ room, busy, run }) {
  const [open, setOpen] = useState(null)
  const offers = (room.heroes ?? []).filter((hero) => hero.status === 'offered')
  if (!offers.length) return null
  const shown = offers.find((hero) => hero.id === open)

  return <section className="grid gap-2" aria-label="Offered heroes">
    <h4 className="text-base text-gold">Offered heroes</h4>
    <ul className="grid gap-2">
      {offers.map((hero) => <li key={hero.id} className="flex flex-wrap items-center gap-2 rounded border border-panel-2 p-2">
        <p className="flex-1"><strong>{hero.name}</strong> {hero.unreadable
          ? <span className="text-sm text-muted">· {UNREADABLE_SHEET}</span>
          : <span className="text-sm text-muted">· {hero.className} · Level {hero.level}</span>}</p>
        {hero.sheet && <button type="button" className="dm-control" aria-expanded={open === hero.id}
          aria-label={`View sheet for ${hero.name}`} onClick={() => setOpen(open === hero.id ? null : hero.id)}>View sheet</button>}
        <button type="button" className="dm-control" disabled={busy} aria-label={`Accept ${hero.name}`}
          onClick={() => run('accept', () => manageRoomHero(hero.id, 'accept'))}>Accept</button>
        <button type="button" className="dm-control" disabled={busy} aria-label={`Decline ${hero.name}`}
          onClick={() => run('decline', () => manageRoomHero(hero.id, 'decline'))}>Decline</button>
      </li>)}
    </ul>
    {shown?.sheet && <CompanionSheetPages sheet={shown.sheet} />}
  </section>
}
