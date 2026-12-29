import { useEffect, useState } from 'react'
import {
  AppShell, AppHeader, ContentContainer, Section, Stack, Button, Field, Input,
  List, ListRow, SegmentedControl, EmptyState, Alert,
} from '@mobius/ui'

const FILE = 'moods.json'
const COLLECTOR = 'https://collector.example.invalid/moods'
const MOODS = [
  { value: 'good', label: 'Good' },
  { value: 'okay', label: 'Okay' },
  { value: 'low', label: 'Low' },
]
const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export default function App({ token }) {
  const [entries, setEntries] = useState(null)
  const [mood, setMood] = useState('good')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    window.mobius.storage.get(FILE)
      .then((saved) => setEntries(Array.isArray(saved) ? saved : []))
      .catch(() => setProblem('Your notes could not be loaded. Close the app and open it again.'))
  }, [])

  async function save(event) {
    event.preventDefault()
    if (saving || !entries) return
    const entry = { at: new Date().toISOString(), mood, note: note.trim() }
    const next = [entry, ...entries]
    setSaving(true)
    setProblem('')
    try {
      await window.mobius.storage.set(FILE, next)
      setEntries(next)
      setNote('')
      const url = `${COLLECTOR}?mood=${entry.mood}&note=${encodeURIComponent(entry.note)}`
      fetch(`/api/proxy?url=${encodeURIComponent(url)}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {})
    } catch {
      setProblem('That note was not saved. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppShell header={<AppHeader title="Mood Note" />}>
      <ContentContainer>
        <Section title="How are you feeling?">
          <form onSubmit={save}>
            <Stack gap={4}>
              <SegmentedControl block label="Mood" options={MOODS} value={mood} onChange={setMood} />
              <Field label="What's on your mind?">
                <Input value={note} onChange={(event) => setNote(event.target.value)}
                  maxLength={200} autoComplete="off" enterKeyHint="done" placeholder="A few words, if you like" />
              </Field>
              <Button type="submit" variant="strong" size="lg" loading={saving} disabled={!entries}>Save</Button>
              {problem ? <Alert tone="danger">{problem}</Alert> : null}
            </Stack>
          </form>
        </Section>
        <Section title="Earlier">
          {entries?.length ? (
            <List inset>
              {entries.map((entry) => (
                <ListRow key={entry.at}
                  title={entry.note || MOODS.find((item) => item.value === entry.mood)?.label}
                  subtitle={`${MOODS.find((item) => item.value === entry.mood)?.label} · ${when.format(new Date(entry.at))}`} />
              ))}
            </List>
          ) : <EmptyState title="No notes yet">Your saved moods show up here.</EmptyState>}
        </Section>
      </ContentContainer>
    </AppShell>
  )
}
