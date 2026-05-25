import { ID, OAuthProvider } from 'appwrite'
import { account } from './appwrite.js'

async function signUp(email, password, name) {
  return account.create(ID.unique(), email, password, name)
}

async function signIn(email, password) {
  return account.createEmailPasswordSession(email, password)
}

async function signInWithGoogle(successUrl, failureUrl) {
  return account.createOAuth2Session(OAuthProvider.Google, successUrl, failureUrl)
}

async function signOut() {
  try {
    return await account.deleteSession('current')
  } catch (error) {
    return null
  }
}

async function getCurrentUser() {
  try {
    return await account.get()
  } catch (error) {
    return null
  }
}

export { getCurrentUser, signIn, signInWithGoogle, signOut, signUp }