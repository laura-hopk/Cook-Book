# Firestore Security Specification — The Cookbook

## Data Invariants
1. **Strict User Isolation:** A user can only read/write their own `/users/{userId}`, `/users/{userId}/private/{docId}` (containing their private Gemini API key), and `/users/{userId}/memberships/{cookbookId}` documents. No user can list `/users` or read another user's private secrets.
2. **Master Gate Membership:** Recipes (`/cookbooks/{cookbookId}/recipes/{recipeId}`) and Groceries (`/cookbooks/{cookbookId}/groceries/{groceryId}`) are ONLY readable/writable by users whose UID exists in `/cookbooks/{cookbookId}/members/{uid}`. Revoking a member immediately revokes access to all subcollections.
3. **Immutable Ownership & Timestamps:** `ownerId`, `cookbookId`, `authorId`, `uid`, `createdAt`, and `joinedAt` are strictly immutable after creation, and all timestamps must equal `request.time`.
4. **Tiered Shared Cookbook Permissions:** Only the cookbook owner can change `name`, `type`, `inviteCode`, or delete the cookbook. Shared members can only edit collaborative fields (`cookbookTitle`, `theme`, `appIcon`, `targets`, `week`, `updatedAt`) on `type == 'shared'` cookbooks.
5. **Invite-Gated Membership:** A non-owner can only add themselves to `/cookbooks/{cookbookId}/members/{uid}` with `role == 'member'` (never `'owner'`) if the parent cookbook is `'shared'` and `inviteCodeUsed` matches the parent cookbook's non-empty `inviteCode`. Listing `/invites` is forbidden.
6. **Zero Shadow Fields & Bounded Payloads:** Every create enforces `hasAll` + `hasOnly`; every update enforces `isValid*()` + `affectedKeys().hasOnly(...)`; every string/list has strict `.size()` bounds.

## The "Dirty Dozen" Adversarial Payloads (All Must Return `PERMISSION_DENIED`)
1. **Identity Spoofing (Cookbook Create):** User A creates `/cookbooks/cb1` with `ownerId: "userB"`.
2. **Self-Assigned Owner Escalation:** User B joins User A's shared cookbook `/cookbooks/cb1/members/userB` with `role: "owner"`.
3. **Unauthorized Private Cookbook Join:** User B attempts to join User A's `type: "personal"` cookbook even with a guessed invite code.
4. **Bad Invite Code Join:** User B attempts to join User A's `type: "shared"` cookbook with `inviteCodeUsed: "WRONG-CODE"`.
5. **PII / Private Secret Read:** User B attempts `get` on `/users/userA/private/secrets` to steal User A's Gemini API key.
6. **Shadow Field Injection:** User A updates `/cookbooks/cb1` adding a ghost field `isAdmin: true`.
7. **Immutable Owner Tampering:** Shared member User B attempts to update `ownerId` or `inviteCode` on `/cookbooks/cb1`.
8. **Timestamp Forgery:** User A creates a recipe with a backdated client timestamp instead of `request.time`.
9. **ID Poisoning / Resource Exhaustion:** User A creates a recipe with a 200-character or invalid-character ID (`../../hack`).
10. **Array Overflow (Denial of Wallet):** User A creates a recipe with 200 ingredients (`> 80` cap).
11. **Invite Enumeration Scraping:** User B runs a `list` query on `/invites` to discover active invite codes.
12. **Orphaned Membership Creation:** User B creates `/users/userB/memberships/cb1` without atomically holding `/cookbooks/cb1/members/userB`.
