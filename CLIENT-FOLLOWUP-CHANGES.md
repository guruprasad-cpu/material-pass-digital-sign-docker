# Client follow-up fixes

## 1. Admin account deletion
- Fixed account deletion to preserve audit/login/approval history while clearing nullable user references.
- Invalidates active sessions for the deleted account.
- Prevents an administrator from deleting their own currently logged-in account.
- Prevents deletion of the last administrator account.
- The UI now displays the success/error message returned by the server.

## 2. Multiple approver certificates
- Backend scans `PKI_CERT_DIR` for `.cer`, `.crt`, `.pem` and `.der` certificates.
- Signature verification tries the currently valid certificates and accepts only a cryptographic match.
- The matching certificate SHA-256 fingerprint is stored on the signed transaction.
- The previous `PKI_CERT_PATH` setting remains supported as an additional certificate path.
- `PKI_KEY_ID` is optional; if set, it is enforced. Leave blank if different tokens return different key IDs.
- `PKI_CERT_SHA256` is optional; leave blank for multiple approvers because a single fingerprint pin restricts verification to one certificate.
- Docker Compose mounts the host `certs/` folder read-only, allowing certificate changes without rebuilding the image.

## Deployment notes
- Back up the SQLite `data/` folder before updating.
- Copy the approved public certificates into the host `certs/` folder. Do not copy private keys, PFX/P12 files or PINs.
- Rebuild and restart the container after deploying the code update.
- After adding/removing certificates, restart the service to ensure the container sees the updated folder.
- Test deletion with a non-last admin/user account and test signatures using every approver's actual token before production rollout.
