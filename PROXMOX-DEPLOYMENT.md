# Material Pass Module — Docker deployment on Proxmox Linux

This is a Docker build package made from the supplied Windows project ZIP. Build the image on your Proxmox Linux VM/LXC (or another Linux Docker host). It is a build-context ZIP, not a prebuilt image archive.

## Requirements
- Proxmox VE host with a Debian/Ubuntu VM or LXC guest.
- Docker Engine and Docker Compose plugin installed inside that guest.
- For Docker inside LXC, enable Nesting and keyctl in the LXC options; a dedicated VM is generally simpler.
- At least 2 GB free RAM recommended for building; internet access is needed to download the Node 24 base image and npm packages.

## 1. Copy and extract
Copy this ZIP to the Linux guest, then:

```bash
unzip MaterialPass-Proxmox-Docker.zip
cd MaterialPass-Proxmox-Docker
```

## 2. Configure environment
```bash
cp .env.example .env
openssl rand -hex 32
nano .env
```
Paste the generated random value as `SESSION_SECRET`. Set `APP_BASE_URL` to the guest IP and port 3000. Keep `.env` private.

## 3. Build and start
```bash
mkdir -p data
chmod 755 data
docker compose build --no-cache
docker compose up -d
docker compose ps
docker compose logs -f material-pass
```

Open `http://YOUR-PROXMOX-GUEST-IP:3000` from an office computer that can reach the guest.

## 4. Database and upgrades
SQLite data is stored on the host in `./data` and mounted into the container at `/app/data`. Before replacing an existing installation, stop the old container and take a full backup of its `data` directory. Do not overwrite a live database with an empty one. Test upgrades against a copy of the production database first.

Example backup:
```bash
docker compose stop material-pass
mkdir -p backups
cp -a data "backups/data-$(date +%F-%H%M%S)"
docker compose start material-pass
```

## Digital-signature / PKI notes
- The project includes `src/lib/jsonsigner.js` and the backend certificate-verification code.
- The browser-side signer is expected to run on each approver's Windows PC at `http://127.0.0.1:5050`; install/configure the client-provided signer application separately on those PCs. The Docker container does not run the USB-token signer.
- The included `certs/test.cer` is a TEST certificate only. It is copied into the image for the current test configuration. It is not a production DSC and must not be used as production trust material.
- Before production, obtain the approved public certificate from the client/issuing authority, place it under `certs/`, and update `PKI_CERT_PATH`, `PKI_KEY_ID`, and (if required) `PKI_CERT_SHA256` in `.env`. Rebuild the image after changing certificate files. Never copy a private key or token PIN to the server/container.
- Test the complete signing flow on a staging deployment using the actual client signer and approved certificate before office rollout.

## Network/security
Keep port 3000 restricted to the office LAN/VPN. Do not expose it directly to the public internet. Configure firewall rules and backups appropriate to the site.

## Troubleshooting
```bash
docker compose ps
docker compose logs --tail=200 material-pass
docker image ls | grep material-pass
```
