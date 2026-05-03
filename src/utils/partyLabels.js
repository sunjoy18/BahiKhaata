/**
 * Firestore `parties.type` is stable: 'vyapaari' | 'graahak'.
 * In this app: we buy from people we call Graahak (stored as vyapaari),
 * and sell to people we call Vyapaari (stored as graahak).
 */
export function partyDisplayName(firestoreType) {
  return firestoreType === 'vyapaari' ? 'Graahak' : 'Vyapaari';
}

export function partyDisplayEmoji(firestoreType) {
  return firestoreType === 'vyapaari' ? '🧑' : '🏭';
}
