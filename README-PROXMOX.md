# Material Pass Proxmox Docker Package

See [PROXMOX-DEPLOYMENT.md](PROXMOX-DEPLOYMENT.md) for build, configuration, deployment, backup, and PKI instructions.

## Admin account deletion

Administrators can delete other user accounts from User Management. The currently signed-in administrator cannot delete their own account, and the last administrator account is protected. When an account is deleted, historical audit/login/approval records are retained; optional user-ID references are cleared and that account's active sessions are invalidated.

## Multiple approver signing certificates

The backend scans `PKI_CERT_DIR` (default `/app/certs`) for public X.509 certificates with `.cer`, `.crt`, `.pem` or `.der` extensions. During signature verification it tries each currently valid certificate and accepts the signature only when one certificate's public key verifies it. The matched certificate's SHA-256 fingerprint is stored with the transaction.

1. Copy each approver's public certificate into the host project's `certs/` folder. Example: `approver-guru.cer`, `approver-vishu.cer`, `approver-3.cer`, `approver-4.cer`.
2. Keep only public certificates in this folder. Never put private keys, token PINs, PFX/P12 files or USB-token exports containing private keys in the application or Git repository.
3. Set `PKI_CERT_DIR=/app/certs` in `.env`. Leave `PKI_CERT_SHA256` blank when multiple approvers are allowed; a single fingerprint pin restricts verification to that one certificate.
4. `docker-compose.yml` mounts `./certs:/app/certs:ro`, so adding/removing approved public certificates on the Proxmox host does not require rebuilding the Docker image. Restart the service after changing the certificate files: `docker compose restart material-pass`.
5. Leave `PKI_KEY_ID` blank unless the client confirms that all approver tokens use the same key ID. If configured, it is enforced for every signer.

The included `certs/test.cer` is a test certificate only. Replace/remove it for production and add the approved public certificates supplied for each approver. Test the workflow with each approver's own USB token and signer application before production use.
