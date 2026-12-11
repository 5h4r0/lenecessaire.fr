import { MessageActions } from '@/components/admin/message-actions'
import { requirePage } from '@/lib/session'
import { listMessages } from '@/server/contact'

const format = new Intl.DateTimeFormat('fr', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
})

export default async function MessagesPage() {
  await requirePage('STAFF')
  const messages = await listMessages()
  return (
    <>
      <header className="page-title">
        <h1>Messages</h1>
      </header>
      {messages.length === 0 && (
        <p className="empty">Les messages envoyés depuis ton site arriveront ici.</p>
      )}
      {messages.map((message) => (
        <article
          className={message.readAt ? 'panel message' : 'panel message message-new'}
          key={message.id}
        >
          <header>
            <strong>{message.name}</strong>
            <small>{format.format(message.createdAt)}</small>
          </header>
          <p className="message-text">{message.message}</p>
          <p>
            <a href={`mailto:${message.email}`}>{message.email}</a>
            {message.phone && ` · ${message.phone}`}
          </p>
          <MessageActions id={message.id} read={message.readAt !== null} />
        </article>
      ))}
    </>
  )
}
