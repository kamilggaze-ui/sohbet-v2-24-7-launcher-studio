# Sohbet v3 Security Specification

## Data Invariants
1. Public user profiles (`/users/{userId}`) contain no PII (`email` is isolated in `/users/{userId}/private/info` readable only by the owner).
2. All writes require verified authentication (`request.auth != null && request.auth.token.email_verified == true`).
3. Channel reads, channel creation, and channel message writes require active membership in `/servers/{serverId}/members/{request.auth.uid}`.
4. Message authors can only edit `text` and `editedAt` on their own messages (`authorId == request.auth.uid`), and `createdAt` is strictly validated against `request.time`.
5. Direct message threads (`/dmThreads/{threadId}`) strictly bind `participantIds` to a 2-element list of strings containing `request.auth.uid`.
6. All document IDs (`userId`, `serverId`, `channelId`, `messageId`, `threadId`) are validated with `isValidId()`.

## Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read or write to `/users/u1` or `/servers/s1`.
2. Reading `/users/otherUid/private/info` as a non-owner signed-in user.
3. Creating `/users/u1` with a shadow field `isAdmin: true`.
4. Creating `/users/otherUid` while signed in as `u1`.
5. Creating `/servers/s1` with `ownerId` set to someone else's UID.
6. Joining `/servers/s1/members/u1` with `role: "owner"` when `s1.ownerId != u1`.
7. Reading or listing `/servers/s1/channels/c1/messages` when the user is NOT a member of `s1`.
8. Posting a channel message with `authorId` spoofed to another user's UID.
9. Posting a channel message with `text` exceeding 2000 characters or empty string.
10. Updating a channel message to alter `authorId` or `createdAt` (immortal field tampering).
11. Creating a `/dmThreads/t1` document with 3 participants or omitting `request.auth.uid` from `participantIds`.
12. Listing `/dmThreads` without restricting to `request.auth.uid in resource.data.participantIds`.
