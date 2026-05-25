import { Account, Client, Databases } from 'appwrite'

const endpoint = import.meta.env.VITE_APPWRITE_ENDPOINT
const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID
const databaseId = import.meta.env.VITE_APPWRITE_DATABASE_ID
const collectionId = import.meta.env.VITE_APPWRITE_COLLECTION_ID

const configReady = Boolean(endpoint && projectId && databaseId && collectionId)

const client = new Client()

if (configReady) {
  client.setEndpoint(endpoint).setProject(projectId)
}

const account = new Account(client)
const databases = new Databases(client)

export { account, client, databases }
export { configReady, databaseId, collectionId, projectId }