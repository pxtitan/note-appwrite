import { ID, Permission, Query, Role } from 'appwrite'
import { collectionId, databaseId, databases } from './appwrite.js'

function assertConfig() {
  if (!databaseId || !collectionId) {
    throw new Error('Missing Appwrite database configuration.')
  }
}

async function createNote(userId, title, description, priority, isPinned, colorCode) {
  assertConfig()

  const trimmedTitle = title.trim()
  const trimmedDescription = description.trim()

  if (!trimmedTitle || !trimmedDescription) {
    throw new Error('Title and description are required.')
  }

  return databases.createDocument(databaseId, collectionId, ID.unique(), {
    authorId: userId,
    title: trimmedTitle,
    description: trimmedDescription,
    priority,
    isPinned,
    colorCode,
  }, [
    Permission.read(Role.user(userId)),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId)),
  ])
}

async function getNotes(userId) {
  assertConfig()

  const response = await databases.listDocuments(databaseId, collectionId, [
    Query.equal('authorId', userId),
    Query.orderDesc('$createdAt'),
    Query.limit(100),
  ])

  return response.documents
}

async function deleteNote(noteId) {
  assertConfig()

  return databases.deleteDocument(databaseId, collectionId, noteId)
}

export { createNote, deleteNote, getNotes }