# Security Summary

**Reviewed Files**: 9
**Issues Resolved**: 2

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Dynamic URL Validation | `src/components/GuestExperiences.tsx` | 26 | Navigation links (`wazeUrl`, `mapsUrl`, WhatsApp/Instagram URLs) were bound directly to `href` attributes without protocol validation. | Medium | Fixed | Added `safeExternalUrl()` enforcing `https:` / `http:` protocols only, sanitized phone/WhatsApp digits, and URI-encoded Instagram handles. |
| Sensitive Form State & Route Isolation | `src/components/BookingStudio.tsx`, `src/App.tsx` | 218 | Payment card input state remained in React memory after confirmation, and guest navigation/footer exposed owner portal entry buttons. | Low | Fixed | Cleared all card fields immediately after submission and isolated the Owner Portal exclusively to `#admin` / `/admin` without guest-facing links or icons. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Firestore PII Isolation | `firestore.rules` | Guest bookings containing names, phones, emails, and notes are unreadable (`get`, `list`, `update`, `delete` denied) to anyone except verified admin accounts (`isAdmin()`). |
| Public Availability Separation | `firestore.rules` | Public calendar availability (`/availability/{dateId}`) stores only non-PII date strings, statuses, and prices, writable only by verified admins. |
| Strict Schema & Timestamp Integrity | `firestore.rules` | Every document creation and update enforces exact allowed/required key allowlists, string length limits, enum checks, and server-side `request.time` validation. |
| Admin Authentication & Email Verification | `firestore.rules`, `src/App.tsx` | Owner Portal access requires Google Sign-In with `email_verified == true` and explicit authorization via the owner email or `/admins/{uid}` document. |
| Safe Rendering (No Raw HTML) | `src/components/*` | All user-provided booking notes, reviews, and CMS text use React JSX text bindings without `dangerouslySetInnerHTML` or `innerHTML`. |
| Dependency Audit (`bun audit`) | `package.json` | Audited via `bun audit`. The client bundle uses `firebase@^13.4.0` (latest major); the transitive `@grpc/grpc-js` advisory applies only to Node server-side gRPC transport and is not bundled into the Vite browser app. |

## PoC Verification

### 1. Unsafe Protocol Injection in Dynamic Navigation Links

#### Summary
| Field | Value |
|---|---|
| Issue Type | Untrusted URL Scheme Handling |
| Impact | Medium |
| Affected File | `src/components/GuestExperiences.tsx:26` |
| Test Scenario | `wazeUrl` or `mapsUrl` set to `javascript:alert(document.domain)` |

#### How It Was Fixed
Added `safeExternalUrl()` in `src/components/GuestExperiences.tsx` to parse every URL via the `URL` constructor and allow only `https:` or `http:` schemes, returning `#` for anything else.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `siteContent.wazeUrl` is passed into `<a href={safeExternalUrl(siteContent.wazeUrl)}>` | Enters `safeExternalUrl()` |
| 2 | `new URL('javascript:alert(document.domain)')` yields `parsed.protocol === 'javascript:'` | Protocol check (`https:` or `http:`) fails |
| 3 | Function returns `'#'` instead of the script URI | **Handled Safely** |

#### Conclusion
**Fix Verified** - Only valid HTTP/HTTPS navigation links can be rendered in guest navigation buttons.

### 2. Sensitive Card Input Retention & Guest-Side Owner Entry Removal

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client State Hygiene & Route Separation |
| Impact | Low |
| Affected File | `src/components/BookingStudio.tsx:218`, `src/components/Navbar.tsx`, `src/components/GuestExperiences.tsx` |
| Test Scenario | Inspecting guest DOM for owner login controls and checking card input state after booking submission |

#### How It Was Fixed
Removed all owner portal buttons and links from `Navbar.tsx` and `GuestExperiences.tsx` while restricting owner access to `#admin` / `/admin`, and cleared all card input fields right after `createGuestBooking` resolves.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Guest loads `/` | `isOwnerRoute()` returns `false`; guest UI renders with zero owner buttons/icons |
| 2 | Guest submits booking in `BookingStudio.tsx` | Only `cardLast4` is sent to Firestore; lines 218–223 reset `cardNumber`, `cardCvv`, `cardHolderId`, `cardExpMonth`, `cardExpYear`, `cardHolderName` to `''` |
| 3 | Owner opens `/#admin` | `isOwnerRoute()` returns `true`; Google Sign-In + Firestore `isAdmin()` gate loads |

#### Conclusion
**Fix Verified** - Guests cannot see any owner login UI, and sensitive card fields never persist in Firestore or post-submit client state.
